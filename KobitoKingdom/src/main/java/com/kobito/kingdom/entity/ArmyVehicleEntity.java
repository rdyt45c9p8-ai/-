package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundAddEntityPacket;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.monster.Creeper;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;

import javax.annotation.Nullable;

/**
 * 陸軍の乗り物：エイブラムス戦車・ハンビー・装甲車。軍事基地にいて、戦争になると敵の首都へ進む。
 * 敵の兵士や乗り物を撃ち、戦車は首都を砲撃する。ワールドには保存しない（軍事基地がまた出す）。
 */
public class ArmyVehicleEntity extends Entity {
    public enum Kind {
        ABRAMS("エイブラムス戦車", "abrams", 120, 0.06, 60, 7.0f, 14),
        HUMVEE("ハンビー", "humvee", 40, 0.14, 8, 2.5f, 12),
        APC("装甲車", "apc", 70, 0.10, 12, 3.0f, 12);

        public final String label;
        public final String model;
        public final int maxHp;
        public final double speed;
        /** 撃つ間かく（tick） */
        public final int fireInterval;
        public final float damage;
        public final double range;

        Kind(String label, String model, int maxHp, double speed, int fireInterval, float damage, double range) {
            this.label = label;
            this.model = model;
            this.maxHp = maxHp;
            this.speed = speed;
            this.fireInterval = fireInterval;
            this.damage = damage;
            this.range = range;
        }
    }

    private static final EntityDataAccessor<Integer> KIND =
            SynchedEntityData.defineId(ArmyVehicleEntity.class, EntityDataSerializers.INT);
    private static final EntityDataAccessor<Integer> COLOR =
            SynchedEntityData.defineId(ArmyVehicleEntity.class, EntityDataSerializers.INT);

    private int nationId = -1;
    private BlockPos base = BlockPos.ZERO;
    private float hp;
    private int fireCooldown;
    private int stuck;
    private Vec3 lastPos = Vec3.ZERO;
    @Nullable
    private Vec3 patrol;

    /** 展示用（動かない。/summon で {Kind:0,Color:...,Showcase:1b} をつけて出す） */
    private boolean showcase;

    private int lerpSteps;
    private double lerpX, lerpY, lerpZ;
    private float lerpYRot;

    public ArmyVehicleEntity(EntityType<? extends ArmyVehicleEntity> type, Level level) {
        super(type, level);
        this.noPhysics = true;
        this.setNoGravity(true);
    }

    @Override
    protected void defineSynchedData() {
        entityData.define(KIND, 0);
        entityData.define(COLOR, 0xFFFFFF);
    }

    public Kind getKind() {
        return Kind.values()[Mth.clamp(entityData.get(KIND), 0, Kind.values().length - 1)];
    }

    public int getColor() {
        return entityData.get(COLOR);
    }

    public int getNationId() {
        return nationId;
    }

    public BlockPos getBase() {
        return base;
    }

    public void setup(Nation n, BlockPos base, Kind kind) {
        this.nationId = n.id;
        this.base = base.immutable();
        entityData.set(KIND, kind.ordinal());
        entityData.set(COLOR, n.color);
        this.hp = kind.maxHp;
    }

    @Override
    public void tick() {
        super.tick();
        if (level().isClientSide) {
            tickLerp();
            return;
        }
        if (showcase) return;
        ServerLevel sl = (ServerLevel) level();
        NationManager mgr = NationManager.get(sl);
        Nation n = mgr.getNation(nationId);
        if (n == null || !n.bases.contains(base)) {
            discard();
            return;
        }
        Kind kind = getKind();

        // 近くの敵の兵士は、小銃で乗り物を撃ってくる
        if (tickCount % 20 == 0) {
            int shooters = sl.getEntitiesOfClass(SoldierEntity.class, getBoundingBox().inflate(8),
                    s -> s.isAlive() && n.isAtWarWith(s.getNationId())).size();
            if (shooters > 0) damage(sl, n, shooters * 1.0f);
            if (isRemoved()) return;
        }

        // 撃つ
        if (fireCooldown > 0) fireCooldown--;
        Entity target = findTarget(sl, n, kind.range);

        // 進む：戦争中は敵の首都へ、平和なときは基地のまわりを見まわる
        Vec3 dest;
        Nation enemy = nearestEnemy(mgr, n);
        if (enemy != null) {
            dest = Vec3.atBottomCenterOf(enemy.corePos);
            double d = horizontalDistance(dest);
            if (d < 16) {
                // 首都のそばまで来たら、戦車は首都を砲撃する（敵がいるときは、敵と首都をこうごに撃つ）
                if (kind == Kind.ABRAMS && fireCooldown == 0 && (target == null || random.nextBoolean())) {
                    shellCapital(sl, mgr, n, enemy);
                    fireCooldown = kind.fireInterval;
                    target = null;
                }
                if (d < 7) dest = null; // 首都の目の前で止まる
            }
        } else {
            if (patrol == null || horizontalDistance(patrol) < 1.0 || random.nextInt(400) == 0) {
                patrol = Vec3.atBottomCenterOf(base).add(random.nextInt(13) - 6, 0, random.nextInt(13) - 6);
            }
            dest = patrol;
        }
        if (target != null && fireCooldown == 0) {
            fire(sl, n, target, kind);
            fireCooldown = kind.fireInterval;
        }
        if (dest != null && target == null || dest != null && kind != Kind.ABRAMS) drive(sl, dest, kind.speed);

        // 進めなくなったら、基地へもどる
        if (tickCount % 100 == 0) {
            if (position().distanceToSqr(lastPos) < 0.25 && dest != null) {
                if (++stuck >= 3) {
                    BlockPos g = sl.getHeightmapPos(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, base.offset(2, 0, 2));
                    setPos(g.getX() + 0.5, g.getY(), g.getZ() + 0.5);
                    patrol = null;
                    stuck = 0;
                }
            } else {
                stuck = 0;
            }
            lastPos = position();
        }
    }

    private double horizontalDistance(Vec3 p) {
        double dx = p.x - getX(), dz = p.z - getZ();
        return Math.sqrt(dx * dx + dz * dz);
    }

    private void drive(ServerLevel sl, Vec3 dest, double speed) {
        double dx = dest.x - getX(), dz = dest.z - getZ();
        double dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 0.05) return;
        double step = Math.min(speed, dist);
        double ux = dx / dist, uz = dz / dist;
        // まっすぐ進めないとき（水やがけ）は、ななめや横によけて進む
        double[] turns = {0, 45, -45, 90, -90};
        for (double t : turns) {
            double a = Math.toRadians(t);
            double vx = ux * Math.cos(a) - uz * Math.sin(a), vz = ux * Math.sin(a) + uz * Math.cos(a);
            double nx = getX() + vx * step, nz = getZ() + vz * step;
            BlockPos col = BlockPos.containing(nx, getY(), nz);
            if (!sl.isLoaded(col)) return;
            int gy = sl.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, col.getX(), col.getZ());
            if (!sl.getFluidState(new BlockPos(col.getX(), gy - 1, col.getZ())).isEmpty()) continue;
            if (gy - getY() > 2.1) continue;
            double ny = getY() + Mth.clamp(gy - getY(), -0.4, 0.25);
            setPos(nx, ny, nz);
            dx = vx;
            dz = vz;
            break;
        }
        float yaw = (float) (Mth.atan2(dz, dx) * (180.0 / Math.PI)) - 90.0f;
        setYRot(Mth.approachDegrees(getYRot(), yaw, getKind() == Kind.ABRAMS ? 4.0f : 8.0f));
        if (tickCount % 6 == 0) {
            sl.sendParticles(ParticleTypes.SMOKE, getX(), getY() + 0.3, getZ(), 1, 0.05, 0.02, 0.05, 0.0);
        }
    }

    @Nullable
    private Nation nearestEnemy(NationManager mgr, Nation n) {
        Nation best = null;
        double bd = Double.MAX_VALUE;
        for (int id : n.enemies) {
            Nation e = mgr.getNation(id);
            if (e == null || !e.dimension.equals(n.dimension)) continue;
            double d = e.corePos.distSqr(BlockPos.containing(position()));
            if (d < bd && d < 260 * 260) {
                bd = d;
                best = e;
            }
        }
        return best;
    }

    @Nullable
    private Entity findTarget(ServerLevel sl, Nation n, double range) {
        Vec3 eye = position().add(0, 0.4, 0);
        Entity target = null;
        double best = range * range;
        for (Entity e : sl.getEntities(this, getBoundingBox().inflate(range), Entity::isAlive)) {
            boolean enemy = (e instanceof SoldierEntity s && n.isAtWarWith(s.getNationId()))
                    || (e instanceof ArmyVehicleEntity v && n.isAtWarWith(v.nationId))
                    || (e instanceof Monster && !(e instanceof Creeper) && !(e instanceof KobitoEntity));
            if (!enemy) continue;
            double d = e.distanceToSqr(eye);
            if (d >= best) continue;
            Vec3 to = e.position().add(0, e.getBbHeight() * 0.5, 0);
            if (sl.clip(new ClipContext(eye, to, ClipContext.Block.COLLIDER, ClipContext.Fluid.NONE, null)).getType() != HitResult.Type.MISS) continue;
            best = d;
            target = e;
        }
        return target;
    }

    private void fire(ServerLevel sl, Nation n, Entity target, Kind kind) {
        Vec3 from = position().add(0, kind == Kind.ABRAMS ? 0.45 : 0.4, 0);
        Vec3 to = target.position().add(0, target.getBbHeight() * 0.5, 0);
        float yaw = (float) (Mth.atan2(to.z - from.z, to.x - from.x) * (180.0 / Math.PI)) - 90.0f;
        if (kind == Kind.ABRAMS) {
            // 主砲：ブロックはこわさない爆発
            setYRot(Mth.approachDegrees(getYRot(), yaw, 30.0f));
            for (int i = 1; i <= 8; i++) {
                Vec3 p = from.lerp(to, i / 8.0);
                sl.sendParticles(ParticleTypes.SMOKE, p.x, p.y, p.z, 1, 0, 0, 0, 0);
            }
            sl.sendParticles(ParticleTypes.EXPLOSION, from.x, from.y, from.z, 1, 0, 0, 0, 0);
            sl.explode(this, to.x, to.y, to.z, 1.5f, Level.ExplosionInteraction.NONE);
            if (target instanceof ArmyVehicleEntity v) v.damage(sl, NationManager.get(sl).getNation(v.nationId), kind.damage * 3);
            else target.hurt(damageSources().explosion(this, this), kind.damage);
        } else {
            // 機関銃
            for (int i = 0; i < 2; i++) {
                BulletEntity bullet = new BulletEntity(sl, from.x, from.y, from.z, n.id, kind.damage);
                bullet.shoot(to.x - from.x, to.y - from.y, to.z - from.z, 2.8f, 3.0f);
                sl.addFreshEntity(bullet);
            }
            sl.playSound(null, getX(), getY(), getZ(), SoundEvents.FIREWORK_ROCKET_BLAST, SoundSource.HOSTILE, 0.6f, 1.9f);
        }
    }

    private void shellCapital(ServerLevel sl, NationManager mgr, Nation n, Nation enemy) {
        BlockPos c = enemy.corePos;
        sl.sendParticles(ParticleTypes.EXPLOSION, getX(), getY() + 0.45, getZ(), 1, 0, 0, 0, 0);
        sl.explode(this, c.getX() + 0.5 + random.nextInt(5) - 2, c.getY() + 1, c.getZ() + 0.5 + random.nextInt(5) - 2,
                2.0f, Level.ExplosionInteraction.NONE);
        enemy.capitalHp -= 5;
        mgr.setDirty();
        if (random.nextInt(3) == 0 || enemy.capitalHp <= 0) {
            NationManager.broadcast(sl.getServer(), Component.literal("💥 ").withStyle(ChatFormatting.RED)
                    .append(n.displayName())
                    .append(Component.literal(" のエイブラムス戦車が ").withStyle(ChatFormatting.RED))
                    .append(enemy.displayName())
                    .append(Component.literal(" の首都を砲撃！（首都HP " + Math.max(0, enemy.capitalHp) + "/" + enemy.maxCapitalHp() + "）")
                            .withStyle(ChatFormatting.RED)));
        }
        if (enemy.capitalHp <= 0) mgr.surrender(sl.getServer(), enemy, n);
    }

    @Override
    public boolean hurt(DamageSource source, float amount) {
        if (isInvulnerableTo(source) || level().isClientSide) return false;
        if (source.getEntity() instanceof Player p && p.isCreative() && !(source.getDirectEntity() instanceof BulletEntity)) {
            discard();
            return true;
        }
        ServerLevel sl = (ServerLevel) level();
        damage(sl, NationManager.get(sl).getNation(nationId), source.is(net.minecraft.tags.DamageTypeTags.IS_EXPLOSION) ? amount * 2 : amount);
        return true;
    }

    private void damage(ServerLevel sl, @Nullable Nation n, float amount) {
        hp -= amount;
        sl.sendParticles(ParticleTypes.CRIT, getX(), getY() + 0.4, getZ(), 3, 0.2, 0.1, 0.2, 0.1);
        if (hp > 0) return;
        sl.sendParticles(ParticleTypes.EXPLOSION_EMITTER, getX(), getY() + 0.3, getZ(), 1, 0, 0, 0, 0);
        sl.sendParticles(ParticleTypes.LARGE_SMOKE, getX(), getY() + 0.3, getZ(), 15, 0.4, 0.3, 0.4, 0.02);
        sl.playSound(null, getX(), getY(), getZ(), SoundEvents.GENERIC_EXPLODE, SoundSource.HOSTILE, 1.5f, 1.0f);
        if (n != null) {
            NationManager.tellNearby(sl, position(), 96, Component.literal("🔥 ").append(n.displayName())
                    .append(Component.literal(" の" + getKind().label + "がこわされました！").withStyle(ChatFormatting.GRAY)));
            n.vehicleCooldown = 2400; // 2分たつと、基地が新しい乗り物を出す
        }
        discard();
    }

    @Override
    public void lerpTo(double x, double y, double z, float yRot, float xRot, int steps, boolean teleport) {
        this.lerpX = x;
        this.lerpY = y;
        this.lerpZ = z;
        this.lerpYRot = yRot;
        this.lerpSteps = steps + 2;
    }

    private void tickLerp() {
        if (lerpSteps > 0) {
            double nx = getX() + (lerpX - getX()) / lerpSteps;
            double ny = getY() + (lerpY - getY()) / lerpSteps;
            double nz = getZ() + (lerpZ - getZ()) / lerpSteps;
            float yr = getYRot() + Mth.wrapDegrees(lerpYRot - getYRot()) / lerpSteps;
            lerpSteps--;
            setPos(nx, ny, nz);
            setRot(yr, 0);
        }
    }

    @Override
    public boolean shouldBeSaved() {
        return false;
    }

    @Override
    public boolean isPickable() {
        return !isRemoved();
    }

    @Override
    public boolean isPushable() {
        return false;
    }

    @Override
    protected void readAdditionalSaveData(CompoundTag tag) {
        if (tag.contains("Kind")) entityData.set(KIND, tag.getInt("Kind"));
        if (tag.contains("Color")) entityData.set(COLOR, tag.getInt("Color"));
        showcase = tag.getBoolean("Showcase");
    }

    @Override
    protected void addAdditionalSaveData(CompoundTag tag) {
    }

    @Override
    public Packet<ClientGamePacketListener> getAddEntityPacket() {
        return new ClientboundAddEntityPacket(this);
    }
}
