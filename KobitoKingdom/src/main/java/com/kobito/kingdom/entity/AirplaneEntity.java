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
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.Vec3;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;

/**
 * 飛行機。パイロットが操縦して、空港から空港へ（貿易）、または敵の首都の上へ（爆撃）飛ぶ。
 * プレイヤーも右クリックで後ろの席に乗れる。
 */
public class AirplaneEntity extends Entity {
    public enum Mission { TRADE, BOMB, RETURN }
    public enum Phase { TAKEOFF, CRUISE, LANDING, WAITING }

    /** 飛行機の種類 */
    public enum Kind {
        AIRLINER("ジェット旅客機", 15, 0.7, false),
        BOMBER("爆撃機", 15, 0.7, false),
        B52("B-52（大型爆撃機）", 30, 0.7, false),
        F16("F-16 戦闘機", 8, 1.1, true),
        F22("F-22 ステルス戦闘機", 10, 1.25, true),
        F35("F-35 ステルス戦闘機", 10, 1.15, true);

        public final String label;
        /** 爆撃で首都HPがへる量 */
        public final int bombDamage;
        /** 飛ぶ速さ */
        public final double speed;
        /** 戦闘機（敵の飛行機をミサイルでうち落とす） */
        public final boolean fighter;

        Kind(String label, int bombDamage, double speed, boolean fighter) {
            this.label = label;
            this.bombDamage = bombDamage;
            this.speed = speed;
            this.fighter = fighter;
        }
    }

    private static final EntityDataAccessor<Integer> KIND =
            SynchedEntityData.defineId(AirplaneEntity.class, EntityDataSerializers.INT);
    private static final EntityDataAccessor<Integer> COLOR =
            SynchedEntityData.defineId(AirplaneEntity.class, EntityDataSerializers.INT);


    private int homeNation = -1;
    private int destNation = -1;
    private BlockPos home = BlockPos.ZERO;
    private BlockPos dest = BlockPos.ZERO;
    private Mission mission = Mission.TRADE;
    private Phase phase = Phase.TAKEOFF;
    private double cruiseY = 100;
    private double departY = 64;
    private int phaseTicks;
    private int life;

    // クライアント側のなめらかな移動
    /** 展示用（動かない） */
    private boolean showcase;

    private int lerpSteps;
    private double lerpX, lerpY, lerpZ;
    private float lerpYRot, lerpXRot;

    public AirplaneEntity(EntityType<? extends AirplaneEntity> type, Level level) {
        super(type, level);
        this.noPhysics = true;
        this.setNoGravity(true);
    }

    public void setup(int homeNation, BlockPos home, BlockPos dest, int destNation, Mission mission) {
        this.homeNation = homeNation;
        this.home = home.immutable();
        this.dest = dest.immutable();
        this.destNation = destNation;
        this.mission = mission;
        startLeg(Phase.TAKEOFF);
    }

    private void startLeg(Phase first) {
        this.phase = first;
        this.phaseTicks = 0;
        this.departY = getY();
        double top = Math.max(Math.max(home.getY(), dest.getY()), getY()) + 28;
        this.cruiseY = Math.min(top, level().getMaxBuildHeight() - 6);
    }

    @Override
    protected void defineSynchedData() {
        this.entityData.define(KIND, 0);
        this.entityData.define(COLOR, 0xFFFFFF);
    }

    public Kind getKind() {
        Kind[] v = Kind.values();
        return v[Mth.clamp(this.entityData.get(KIND), 0, v.length - 1)];
    }

    public void setKind(Kind kind) {
        this.entityData.set(KIND, kind.ordinal());
    }

    /** 国の色（尾翼などにぬる） */
    public int getColor() {
        return this.entityData.get(COLOR);
    }

    public void setColor(int color) {
        this.entityData.set(COLOR, color);
    }

    // ---------------------------------------------------------------- tick

    @Override
    public void tick() {
        super.tick();
        if (level().isClientSide) {
            tickLerp();
            return;
        }
        if (showcase) return;
        ServerLevel sl = (ServerLevel) level();
        life++;
        if (!(getFirstPassenger() instanceof PilotEntity)) {
            crash(sl);
            return;
        }
        if (life > 12000) {
            finish();
            return;
        }

        switch (phase) {
            case WAITING -> {
                if (++phaseTicks > 60) startLeg(Phase.TAKEOFF);
            }
            case TAKEOFF -> {
                Vec3 dir = horizontalDir();
                moveBy(dir.x * 0.35, 0.25, dir.z * 0.35, -18.0f);
                if (getY() >= departY + 8 || getY() >= cruiseY) phase = Phase.CRUISE;
            }
            case CRUISE -> tickCruise(sl);
            case LANDING -> {
                double targetY = dest.getY() + 1.0;
                double diff = getY() - targetY;
                if (diff <= 0.3) {
                    setPos(dest.getX() + 0.5, targetY, dest.getZ() + 0.5);
                    landed(sl);
                } else {
                    moveBy(0, -Math.min(0.3, diff), 0, 8.0f);
                }
            }
        }
    }

    private void tickCruise(ServerLevel sl) {
        double dx = dest.getX() + 0.5 - getX();
        double dz = dest.getZ() + 0.5 - getZ();
        double dist = Math.sqrt(dx * dx + dz * dz);
        double speed = getKind().speed;
        if (dist <= speed) {
            setPos(dest.getX() + 0.5, getY(), dest.getZ() + 0.5);
            arrivedOverhead(sl);
            return;
        }
        double ux = dx / dist;
        double uz = dz / dist;

        // 先の土地が読み込まれていない（遠すぎる）ときは、見えないところで任務を終えたことにする
        if (dist > 24 && !hasPlayerPassenger()) {
            BlockPos ahead = BlockPos.containing(getX() + ux * 24, getY(), getZ() + uz * 24);
            if (!sl.isPositionEntityTicking(ahead)) {
                offscreen(sl);
                return;
            }
        }

        double desiredY = cruiseY;
        if (mission != Mission.BOMB) desiredY = Math.min(cruiseY, dest.getY() + 1.0 + dist / 2.5);
        double vy = Mth.clamp(desiredY - getY(), -0.35, 0.25);
        float pitch = vy < -0.05 ? 10.0f : (vy > 0.05 ? -15.0f : 0.0f);
        moveBy(ux * speed, vy, uz * speed, pitch);
        if (getKind().fighter && mission == Mission.BOMB && tickCount % 20 == 0) intercept(sl);

        if (tickCount % 4 == 0) {
            Vec3 back = new Vec3(-ux, 0, -uz).scale(1.4);
            sl.sendParticles(ParticleTypes.CLOUD, getX() + back.x, getY() + 0.4, getZ() + back.z, 1, 0, 0, 0, 0);
        }
    }

    /** 戦闘機：近くを飛んでいる敵の飛行機を、ミサイルでうち落とす */
    private void intercept(ServerLevel sl) {
        NationManager mgr = NationManager.get(sl);
        Nation h = mgr.getNation(homeNation);
        if (h == null) return;
        for (AirplaneEntity other : sl.getEntitiesOfClass(AirplaneEntity.class, getBoundingBox().inflate(40), a -> a != this && a.isAlive())) {
            if (!h.isAtWarWith(other.homeNation) || other.hasPlayerPassenger()) continue;
            if (random.nextInt(3) != 0) continue; // よけられることもある
            Vec3 from = position();
            Vec3 to = other.position();
            for (int i = 1; i <= 12; i++) {
                Vec3 p = from.lerp(to, i / 12.0);
                sl.sendParticles(ParticleTypes.SMOKE, p.x, p.y + 0.3, p.z, 1, 0, 0, 0, 0);
            }
            Nation o = mgr.getNation(other.homeNation);
            other.shotDown(sl);
            NationManager.broadcast(sl.getServer(), Component.literal("🚀 ").withStyle(ChatFormatting.RED)
                    .append(h.displayName())
                    .append(Component.literal(" の" + getKind().label + "が、").withStyle(ChatFormatting.RED))
                    .append(o != null ? o.displayName() : Component.literal("敵"))
                    .append(Component.literal(" の" + other.getKind().label + "をミサイルでうち落としました！ パイロットはパラシュートで脱出！")
                            .withStyle(ChatFormatting.RED)));
            return;
        }
    }

    /** うち落とされた：空で爆発して、パイロットはパラシュート（ゆっくり落ちる）で脱出する */
    public void shotDown(ServerLevel sl) {
        sl.sendParticles(ParticleTypes.EXPLOSION_EMITTER, getX(), getY(), getZ(), 1, 0, 0, 0, 0);
        sl.sendParticles(ParticleTypes.LARGE_SMOKE, getX(), getY(), getZ(), 20, 0.8, 0.5, 0.8, 0.02);
        sl.playSound(null, getX(), getY(), getZ(), net.minecraft.sounds.SoundEvents.GENERIC_EXPLODE,
                net.minecraft.sounds.SoundSource.HOSTILE, 3.0f, 1.0f);
        for (Entity p : getPassengers()) {
            if (p instanceof LivingEntity le) {
                le.addEffect(new net.minecraft.world.effect.MobEffectInstance(net.minecraft.world.effect.MobEffects.SLOW_FALLING, 1200));
            }
            if (p instanceof PilotEntity pilot) pilot.setFlightCooldown(2400 + random.nextInt(1200));
        }
        ejectPassengers();
        discard();
    }

    private void arrivedOverhead(ServerLevel sl) {
        if (mission == Mission.BOMB) {
            bombCapital(sl, true);
            goHome();
        } else {
            phase = Phase.LANDING;
        }
    }

    private void landed(ServerLevel sl) {
        if (mission == Mission.TRADE) {
            doTrade(sl);
            mission = Mission.RETURN;
            dest = home;
            destNation = homeNation;
            startLeg(Phase.WAITING);
        } else {
            finish();
        }
    }

    private void goHome() {
        mission = Mission.RETURN;
        dest = home;
        destNation = homeNation;
        startLeg(Phase.CRUISE);
    }

    private void offscreen(ServerLevel sl) {
        if (mission == Mission.TRADE) {
            doTrade(sl);
            goHome();
        } else if (mission == Mission.BOMB) {
            bombCapital(sl, false);
            goHome();
        } else {
            // 帰り道も読み込まれていない：パイロットを空港へ戻して終了
            for (Entity p : getPassengers()) {
                if (p instanceof PilotEntity pilot) {
                    pilot.stopRiding();
                    pilot.teleportTo(home.getX() + 0.5, home.getY() + 1.0, home.getZ() + 0.5);
                    pilot.setFlightCooldown(1800 + random.nextInt(1200));
                }
            }
            ejectPassengers();
            discard();
        }
    }

    // ---------------------------------------------------------------- 任務

    private void doTrade(ServerLevel sl) {
        NationManager mgr = NationManager.get(sl);
        Nation h = mgr.getNation(homeNation);
        Nation d = mgr.getNation(destNation);
        if (h == null || d == null) return;
        h.money += 15;
        h.food += 5;
        d.money += 10;
        h.addTension(d.id, -20);
        d.addTension(h.id, -20);
        mgr.setDirty();
        Component msg = Component.literal("✈ ").append(h.displayName())
                .append(Component.literal(" の飛行機が ").withStyle(ChatFormatting.AQUA))
                .append(d.displayName())
                .append(Component.literal(" に到着！ 貿易成功で両国がもうかり、仲がよくなりました。").withStyle(ChatFormatting.AQUA));
        NationManager.tellNearby(sl, position(), 80, msg);
        for (Entity p : getPassengers()) if (p instanceof Player player) player.sendSystemMessage(msg);
    }

    private void bombCapital(ServerLevel sl, boolean visible) {
        NationManager mgr = NationManager.get(sl);
        Nation h = mgr.getNation(homeNation);
        Nation e = mgr.getNation(destNation);
        if (h == null || e == null || !h.isAtWarWith(e.id)) return;
        boolean big = getKind() == Kind.B52;
        if (visible) {
            for (int i = 0; i < (big ? 7 : getKind().fighter ? 2 : 3); i++) {
                int spread = big ? 17 : 11;   // B-52 はじゅうたん爆撃で広く落とす
                int x = e.corePos.getX() + random.nextInt(spread) - spread / 2;
                int z = e.corePos.getZ() + random.nextInt(spread) - spread / 2;
                if (!sl.isLoaded(new BlockPos(x, e.corePos.getY(), z))) continue;
                int y = sl.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, x, z);
                for (double yy = y; yy < getY(); yy += 2.0) {
                    sl.sendParticles(ParticleTypes.SMOKE, x + 0.5, yy, z + 0.5, 1, 0.1, 0.1, 0.1, 0.0);
                }
                // ブロックはこわさない爆発
                sl.explode(this, x + 0.5, y, z + 0.5, 2.0f, Level.ExplosionInteraction.NONE);
            }
        }
        e.capitalHp -= getKind().bombDamage;
        mgr.setDirty();
        NationManager.broadcast(sl.getServer(), Component.literal("💣 ").withStyle(ChatFormatting.RED)
                .append(h.displayName())
                .append(Component.literal(" の" + getKind().label + "が ").withStyle(ChatFormatting.RED))
                .append(e.displayName())
                .append(Component.literal((getKind().fighter ? " の首都をミサイルで攻撃！（首都HP " : " の首都を爆撃！（首都HP ") + Math.max(0, e.capitalHp) + "/" + e.maxCapitalHp() + "）")
                        .withStyle(ChatFormatting.RED)));
        if (e.capitalHp <= 0) mgr.surrender(sl.getServer(), e, h);
    }

    private void finish() {
        for (Entity p : getPassengers()) {
            if (p instanceof PilotEntity pilot) pilot.setFlightCooldown(1800 + random.nextInt(1200));
        }
        ejectPassengers();
        discard();
    }

    private void crash(ServerLevel sl) {
        sl.sendParticles(ParticleTypes.LARGE_SMOKE, getX(), getY() + 0.5, getZ(), 20, 1.0, 0.5, 1.0, 0.02);
        ejectPassengers();
        discard();
    }

    // ---------------------------------------------------------------- 移動

    private Vec3 horizontalDir() {
        double dx = dest.getX() + 0.5 - getX();
        double dz = dest.getZ() + 0.5 - getZ();
        double len = Math.sqrt(dx * dx + dz * dz);
        if (len < 0.01) return new Vec3(0, 0, 1);
        return new Vec3(dx / len, 0, dz / len);
    }

    private void moveBy(double dx, double dy, double dz, float pitch) {
        setPos(getX() + dx, getY() + dy, getZ() + dz);
        if (dx * dx + dz * dz > 1.0E-4) {
            setYRot((float) (Mth.atan2(dz, dx) * Mth.RAD_TO_DEG) - 90.0f);
        }
        setXRot(pitch);
    }

    private boolean hasPlayerPassenger() {
        for (Entity p : getPassengers()) if (p instanceof Player) return true;
        return false;
    }

    @Override
    public void lerpTo(double x, double y, double z, float yRot, float xRot, int steps, boolean teleport) {
        this.lerpX = x;
        this.lerpY = y;
        this.lerpZ = z;
        this.lerpYRot = yRot;
        this.lerpXRot = xRot;
        this.lerpSteps = steps + 2;
    }

    private void tickLerp() {
        if (lerpSteps > 0) {
            double nx = getX() + (lerpX - getX()) / lerpSteps;
            double ny = getY() + (lerpY - getY()) / lerpSteps;
            double nz = getZ() + (lerpZ - getZ()) / lerpSteps;
            float yr = getYRot() + Mth.wrapDegrees(lerpYRot - getYRot()) / lerpSteps;
            float xr = getXRot() + (lerpXRot - getXRot()) / lerpSteps;
            lerpSteps--;
            setPos(nx, ny, nz);
            setRot(yr, xr);
        }
    }

    // ---------------------------------------------------------------- 乗り物

    @Override
    protected boolean canAddPassenger(Entity passenger) {
        return getPassengers().size() < 2;
    }

    @Override
    public double getPassengersRidingOffset() {
        return 0.35;
    }

    @Override
    protected void positionRider(Entity passenger, Entity.MoveFunction callback) {
        if (!hasPassenger(passenger)) return;
        int index = getPassengers().indexOf(passenger);
        double forward = index == 0 ? 0.15 : -0.85;
        Vec3 off = new Vec3(0, 0, forward).yRot(-getYRot() * Mth.DEG_TO_RAD);
        double y = getY() + getPassengersRidingOffset() + passenger.getMyRidingOffset();
        callback.accept(passenger, getX() + off.x, y, getZ() + off.z);
        if (passenger instanceof LivingEntity living && !(passenger instanceof Player)) {
            living.setYRot(getYRot());
            living.setYBodyRot(getYRot());
            living.setYHeadRot(getYRot());
        }
    }

    @Override
    public InteractionResult interact(Player player, InteractionHand hand) {
        if (player.isSecondaryUseActive()) return InteractionResult.PASS;
        if (!level().isClientSide) {
            return player.startRiding(this) ? InteractionResult.CONSUME : InteractionResult.PASS;
        }
        return InteractionResult.SUCCESS;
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
    public boolean hurt(DamageSource source, float amount) {
        if (isInvulnerableTo(source)) return false;
        if (!level().isClientSide && source.getEntity() instanceof Player p && p.isCreative()) {
            ejectPassengers();
            discard();
            return true;
        }
        return false;
    }

    // ---------------------------------------------------------------- 保存

    @Override
    protected void readAdditionalSaveData(CompoundTag t) {
        homeNation = t.getInt("HomeNation");
        destNation = t.getInt("DestNation");
        home = BlockPos.of(t.getLong("Home"));
        dest = BlockPos.of(t.getLong("Dest"));
        mission = Mission.values()[Mth.clamp(t.getInt("Mission"), 0, Mission.values().length - 1)];
        phase = Phase.values()[Mth.clamp(t.getInt("Phase"), 0, Phase.values().length - 1)];
        cruiseY = t.getDouble("CruiseY");
        departY = t.getDouble("DepartY");
        life = t.getInt("Life");
        if (t.contains("Kind")) setKind(Kind.values()[Mth.clamp(t.getInt("Kind"), 0, Kind.values().length - 1)]);
        if (t.contains("Color")) setColor(t.getInt("Color"));
        showcase = t.getBoolean("Showcase");
    }

    @Override
    protected void addAdditionalSaveData(CompoundTag t) {
        t.putInt("HomeNation", homeNation);
        t.putInt("DestNation", destNation);
        t.putLong("Home", home.asLong());
        t.putLong("Dest", dest.asLong());
        t.putInt("Mission", mission.ordinal());
        t.putInt("Phase", phase.ordinal());
        t.putDouble("CruiseY", cruiseY);
        t.putDouble("DepartY", departY);
        t.putInt("Life", life);
        t.putInt("Kind", getKind().ordinal());
        t.putInt("Color", getColor());
    }

    @Override
    public Packet<ClientGamePacketListener> getAddEntityPacket() {
        return new ClientboundAddEntityPacket(this);
    }
}
