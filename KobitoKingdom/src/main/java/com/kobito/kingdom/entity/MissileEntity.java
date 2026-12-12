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
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.Vec3;

/**
 * 軍事基地から敵の首都へ飛んでいくミサイル。山なりに飛んで、首都に当たると首都HPがへる（ブロックはこわさない）。
 */
public class MissileEntity extends Entity {
    public static final int DAMAGE = 12;
    private int fromNation = -1, toNation = -1;
    private Vec3 start = Vec3.ZERO, end = Vec3.ZERO;
    private int age, flight = 100;

    private int lerpSteps;
    private double lerpX, lerpY, lerpZ;
    private float lerpYRot, lerpXRot;

    public MissileEntity(EntityType<? extends MissileEntity> type, Level level) {
        super(type, level);
        this.noPhysics = true;
        this.setNoGravity(true);
    }

    public void setup(Nation from, Nation to, Vec3 start, Vec3 end) {
        this.fromNation = from.id;
        this.toNation = to.id;
        this.start = start;
        this.end = end;
        this.flight = Mth.clamp((int) (start.distanceTo(end) / 1.1), 60, 400);
        setPos(start.x, start.y, start.z);
    }

    @Override
    protected void defineSynchedData() {
    }

    /** t（0〜1）のときの場所：山なり */
    private Vec3 at(double t) {
        double h = Math.min(60, 12 + start.distanceTo(end) / 3);
        return start.lerp(end, t).add(0, 4 * h * t * (1 - t), 0);
    }

    @Override
    public void tick() {
        super.tick();
        if (level().isClientSide) {
            if (lerpSteps > 0) {
                double nx = getX() + (lerpX - getX()) / lerpSteps;
                double ny = getY() + (lerpY - getY()) / lerpSteps;
                double nz = getZ() + (lerpZ - getZ()) / lerpSteps;
                setRot(getYRot() + Mth.wrapDegrees(lerpYRot - getYRot()) / lerpSteps, getXRot() + (lerpXRot - getXRot()) / lerpSteps);
                lerpSteps--;
                setPos(nx, ny, nz);
            }
            level().addParticle(ParticleTypes.FLAME, getX(), getY(), getZ(), 0, 0, 0);
            level().addParticle(ParticleTypes.CLOUD, getX(), getY(), getZ(), 0, 0.01, 0);
            return;
        }
        if (!(level() instanceof ServerLevel sl)) return;
        if (age == 0) sl.playSound(null, getX(), getY(), getZ(), SoundEvents.FIREWORK_ROCKET_LAUNCH, SoundSource.HOSTILE, 3.0f, 0.6f);
        age++;
        double t = Math.min(1.0, age / (double) flight);
        Vec3 p = at(t), next = at(Math.min(1.0, t + 0.01));
        Vec3 d = next.subtract(p);
        setPos(p.x, p.y, p.z);
        double flat = Math.sqrt(d.x * d.x + d.z * d.z);
        setYRot((float) (Mth.atan2(d.z, d.x) * (180.0 / Math.PI)) - 90.0f);
        setXRot((float) (Mth.atan2(d.y, flat) * (180.0 / Math.PI)));
        if (t >= 1.0) hit(sl);
        if (age > 600) discard();
    }

    private void hit(ServerLevel sl) {
        sl.explode(this, getX(), getY(), getZ(), 3.0f, Level.ExplosionInteraction.NONE);
        sl.sendParticles(ParticleTypes.EXPLOSION_EMITTER, getX(), getY() + 1, getZ(), 1, 0, 0, 0, 0);
        NationManager mgr = NationManager.get(sl);
        Nation from = mgr.getNation(fromNation), to = mgr.getNation(toNation);
        if (from != null && to != null && from.isAtWarWith(to.id)) {
            to.capitalHp -= DAMAGE;
            mgr.setDirty();
            NationManager.broadcast(sl.getServer(), Component.literal("🚀 ").withStyle(ChatFormatting.RED)
                    .append(from.displayName())
                    .append(Component.literal(" のミサイルが ").withStyle(ChatFormatting.RED))
                    .append(to.displayName())
                    .append(Component.literal(" の首都に命中！（首都HP " + Math.max(0, to.capitalHp) + "/" + to.maxCapitalHp() + "）")
                            .withStyle(ChatFormatting.RED)));
            if (to.capitalHp <= 0) mgr.surrender(sl.getServer(), to, from);
        }
        discard();
    }

    /** 戦争が長びくと（3分以上）、軍事基地から敵の首都へミサイルを撃つ（2分に1発、1発15コイン） */
    public static void tryLaunch(ServerLevel sl, Nation n, NationManager mgr) {
        if (n.bases.isEmpty() || !n.atWar()) return;
        if (n.missileCooldown > 0) {
            n.missileCooldown -= 100;
            return;
        }
        if (n.money < 15) return;
        Nation target = null;
        for (int id : n.enemies) {
            Nation e = mgr.getNation(id);
            if (e != null && e.isIn(sl) && n.warTicks.getOrDefault(id, 0) >= 3600
                    && (target == null || e.corePos.distSqr(n.corePos) < target.corePos.distSqr(n.corePos))) target = e;
        }
        if (target == null) return;
        BlockPos base = n.bases.get(sl.random.nextInt(n.bases.size()));
        if (!sl.isLoaded(base)) return;
        MissileEntity m = com.kobito.kingdom.registry.ModEntities.MISSILE.get().create(sl);
        if (m == null) return;
        m.setup(n, target, Vec3.atCenterOf(base).add(0, 1, 0), Vec3.atCenterOf(target.corePos).add(0, 0.5, 0));
        sl.addFreshEntity(m);
        n.money -= 15;
        n.missileCooldown = 2400;
        mgr.setDirty();
        NationManager.broadcast(sl.getServer(), Component.literal("🚀 ").withStyle(ChatFormatting.DARK_RED)
                .append(n.displayName())
                .append(Component.literal(" の軍事基地が ").withStyle(ChatFormatting.DARK_RED))
                .append(target.displayName())
                .append(Component.literal(" へミサイルを発射しました！").withStyle(ChatFormatting.DARK_RED)));
    }

    @Override
    public void lerpTo(double x, double y, double z, float yRot, float xRot, int steps, boolean teleport) {
        this.lerpX = x;
        this.lerpY = y;
        this.lerpZ = z;
        this.lerpYRot = yRot;
        this.lerpXRot = xRot;
        this.lerpSteps = steps + 1;
    }

    @Override
    public boolean shouldRenderAtSqrDistance(double d) {
        return d < 256 * 256;
    }

    @Override
    public boolean shouldBeSaved() {
        return false;
    }

    @Override
    protected void readAdditionalSaveData(CompoundTag tag) {
    }

    @Override
    protected void addAdditionalSaveData(CompoundTag tag) {
    }

    @Override
    public Packet<ClientGamePacketListener> getAddEntityPacket() {
        return new ClientboundAddEntityPacket(this);
    }
}
