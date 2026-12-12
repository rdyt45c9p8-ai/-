package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.Mth;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.vehicle.Boat;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.Vec3;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;

/**
 * 船。船乗りが港から海へこぎ出して、貿易・漁・海の封鎖をして港へ帰る。
 * プレイヤーも右クリックで後ろに乗れる。
 */
public class ShipEntity extends Boat {
    public enum Mission { TRADE, FISH, BLOCKADE }
    public enum Phase { OUT, WAIT, BACK }

    private static final double SPEED = 0.3;

    /** 見た目：0=貨物船 1=漁船 2=軍艦 */
    private static final EntityDataAccessor<Integer> LOOK =
            SynchedEntityData.defineId(ShipEntity.class, EntityDataSerializers.INT);
    private static final EntityDataAccessor<Integer> COLOR =
            SynchedEntityData.defineId(ShipEntity.class, EntityDataSerializers.INT);

    private int homeNation = -1;
    private int targetNation = -1;
    private BlockPos harbor = BlockPos.ZERO;
    private BlockPos start = BlockPos.ZERO;
    private BlockPos turn = BlockPos.ZERO;
    private Mission mission = Mission.FISH;
    private Phase phase = Phase.OUT;
    private int phaseTicks;
    private int life;

    public ShipEntity(EntityType<? extends Boat> type, Level level) {
        super(type, level);
    }

    @Override
    protected void defineSynchedData() {
        super.defineSynchedData();
        this.entityData.define(LOOK, 1);
        this.entityData.define(COLOR, 0xFFFFFF);
    }

    /** 見た目の名前（モデルの名前） */
    /** 展示用（動かない） */
    private boolean showcase;

    public String lookName() {
        return switch (this.entityData.get(LOOK)) {
            case 0 -> "cargo_ship";
            case 2 -> "warship";
            case 3 -> "carrier";
            default -> "fishing_boat";
        };
    }

    public int getColor() {
        return this.entityData.get(COLOR);
    }

    public void setColor(int color) {
        this.entityData.set(COLOR, color);
    }

    public void setup(int homeNation, BlockPos harbor, BlockPos start, BlockPos turn, Mission mission, int targetNation) {
        this.homeNation = homeNation;
        this.harbor = harbor.immutable();
        this.start = start.immutable();
        this.turn = turn.immutable();
        this.mission = mission;
        this.targetNation = targetNation;
        this.entityData.set(LOOK, switch (mission) {
            case TRADE -> 0;
            case BLOCKADE -> 2;
            default -> 1;
        });
        Type[] types = {Type.SPRUCE, Type.OAK, Type.DARK_OAK, Type.BIRCH, Type.ACACIA, Type.JUNGLE, Type.CHERRY, Type.MANGROVE};
        setVariant(types[Math.floorMod(homeNation, types.length)]);
    }

    /** 空母にする（大きな国の海上封鎖） */
    public void makeCarrier() {
        this.entityData.set(LOOK, 3);
    }

    public boolean isCarrier() {
        return this.entityData.get(LOOK) == 3;
    }

    public Mission getMission() {
        return mission;
    }

    // ---------------------------------------------------------------- tick

    @Override
    public void tick() {
        if (level().isClientSide) {
            super.tick(); // なめらかな動きとオールのアニメーション
            return;
        }
        baseTick();
        if (showcase) return;
        ServerLevel sl = (ServerLevel) level();
        life++;
        if (!(getFirstPassenger() instanceof SailorEntity)) {
            sink(sl);
            return;
        }
        if (life > 6000) {
            finish(sl);
            return;
        }
        switch (phase) {
            case OUT -> {
                if (sailTo(sl, turn)) {
                    phase = Phase.WAIT;
                    phaseTicks = 0;
                    setPaddleState(false, false);
                }
            }
            case WAIT -> {
                phaseTicks++;
                if (mission == Mission.FISH && phaseTicks % 10 == 0) {
                    sl.sendParticles(ParticleTypes.FISHING, getX() + random.nextGaussian(), getY() + 0.3,
                            getZ() + random.nextGaussian(), 3, 0.2, 0, 0.2, 0.02);
                }
                if (phaseTicks >= 60) {
                    doMission(sl);
                    phase = Phase.BACK;
                }
            }
            case BACK -> {
                if (sailTo(sl, start)) finish(sl);
            }
        }
    }

    /** 目的地へ少し進む。着いたらtrue */
    private boolean sailTo(ServerLevel sl, BlockPos dest) {
        double dx = dest.getX() + 0.5 - getX();
        double dz = dest.getZ() + 0.5 - getZ();
        double dist = Math.sqrt(dx * dx + dz * dz);
        if (dist <= SPEED) {
            setPos(dest.getX() + 0.5, getY(), dest.getZ() + 0.5);
            return true;
        }
        double ux = dx / dist, uz = dz / dist;
        // 先が読み込まれていない（遠い）ときは、見えないところで航海を終えたことにする
        if (!hasPlayerPassenger() && !sl.isPositionEntityTicking(BlockPos.containing(getX() + ux * 8, getY(), getZ() + uz * 8))) {
            if (phase == Phase.OUT) doMission(sl);
            finish(sl);
            return false;
        }
        setPos(getX() + ux * SPEED, start.getY() + 0.9, getZ() + uz * SPEED);
        setYRot((float) (Mth.atan2(uz, ux) * Mth.RAD_TO_DEG) - 90.0f);
        setPaddleState(true, true);
        if (tickCount % 6 == 0) {
            sl.sendParticles(ParticleTypes.SPLASH, getX() - ux * 1.2, getY() + 0.2, getZ() - uz * 1.2, 4, 0.3, 0.05, 0.3, 0.0);
        }
        return false;
    }

    // ---------------------------------------------------------------- 任務

    private void doMission(ServerLevel sl) {
        NationManager mgr = NationManager.get(sl);
        Nation h = mgr.getNation(homeNation);
        if (h == null) return;
        Nation t = mgr.getNation(targetNation);
        Component msg;
        switch (mission) {
            case TRADE -> {
                if (t == null || h.isAtWarWith(t.id)) return;
                h.money += 20;
                h.food += 5;
                t.money += 10;
                h.addTension(t.id, -15);
                t.addTension(h.id, -15);
                msg = Component.literal("⚓ ").append(h.displayName())
                        .append(Component.literal(" の船が海の向こうの ").withStyle(ChatFormatting.BLUE))
                        .append(t.displayName())
                        .append(Component.literal(" と貿易しました！ 両国がもうかり、仲がよくなりました。").withStyle(ChatFormatting.BLUE));
            }
            case BLOCKADE -> {
                if (t == null || !h.isAtWarWith(t.id)) return;
                int k = isCarrier() ? 2 : 1;   // 空母は2倍の効き目
                t.money = Math.max(0, t.money - 10 * k);
                t.food = Math.max(0, t.food - 6 * k);
                if (isCarrier()) t.capitalHp -= 5;   // 空母の艦載機が首都を攻撃
                msg = Component.literal("🚢 ").withStyle(ChatFormatting.RED).append(h.displayName())
                        .append(Component.literal(isCarrier() ? " の空母が艦載機を飛ばし、 " : " の船が ").withStyle(ChatFormatting.RED))
                        .append(t.displayName())
                        .append(Component.literal(" の海をふさぎました！（お金と食料がへった）").withStyle(ChatFormatting.RED));
                NationManager.broadcast(sl.getServer(), msg);
                mgr.setDirty();
                if (t.capitalHp <= 0) mgr.surrender(sl.getServer(), t, h);
                return;
            }
            default -> {
                h.food += 10;
                msg = Component.literal("🐟 ").append(h.displayName())
                        .append(Component.literal(" の船が漁から帰ります。大漁で食料が10ふえました！").withStyle(ChatFormatting.BLUE));
            }
        }
        mgr.setDirty();
        NationManager.tellNearby(sl, position(), 80, msg);
        for (Entity p : getPassengers()) if (p instanceof Player player) player.sendSystemMessage(msg);
    }

    /** 港に着いた（または航海を終えた） */
    private void finish(ServerLevel sl) {
        for (Entity p : getPassengers()) {
            if (p instanceof SailorEntity sailor) {
                sailor.stopRiding();
                sailor.teleportTo(harbor.getX() + 0.5, harbor.getY() + 1.0, harbor.getZ() + 0.5);
                sailor.setSailCooldown(1800 + random.nextInt(1200));
            }
        }
        ejectPassengers();
        discard();
    }

    /** 船乗りがいなくなった船はしずむ */
    private void sink(ServerLevel sl) {
        sl.sendParticles(ParticleTypes.BUBBLE_COLUMN_UP, getX(), getY(), getZ(), 20, 0.6, 0.2, 0.6, 0.05);
        ejectPassengers();
        discard();
    }

    private boolean hasPlayerPassenger() {
        for (Entity p : getPassengers()) if (p instanceof Player) return true;
        return false;
    }

    // ---------------------------------------------------------------- 乗り物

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

    @Override
    public boolean isPushable() {
        return false;
    }

    @Override
    public void push(Entity entity) {
    }

    // ---------------------------------------------------------------- 保存

    @Override
    protected void addAdditionalSaveData(CompoundTag t) {
        super.addAdditionalSaveData(t);
        t.putInt("HomeNation", homeNation);
        t.putInt("TargetNation", targetNation);
        t.putLong("Harbor", harbor.asLong());
        t.putLong("Start", start.asLong());
        t.putLong("Turn", turn.asLong());
        t.putInt("Mission", mission.ordinal());
        t.putInt("Phase", phase.ordinal());
        t.putInt("PhaseTicks", phaseTicks);
        t.putInt("Life", life);
        t.putInt("Look", this.entityData.get(LOOK));
        t.putInt("Color", getColor());
    }

    @Override
    protected void readAdditionalSaveData(CompoundTag t) {
        super.readAdditionalSaveData(t);
        homeNation = t.getInt("HomeNation");
        targetNation = t.getInt("TargetNation");
        harbor = BlockPos.of(t.getLong("Harbor"));
        start = BlockPos.of(t.getLong("Start"));
        turn = BlockPos.of(t.getLong("Turn"));
        mission = Mission.values()[Mth.clamp(t.getInt("Mission"), 0, Mission.values().length - 1)];
        phase = Phase.values()[Mth.clamp(t.getInt("Phase"), 0, Phase.values().length - 1)];
        phaseTicks = t.getInt("PhaseTicks");
        life = t.getInt("Life");
        if (t.contains("Look")) this.entityData.set(LOOK, t.getInt("Look"));
        if (t.contains("Color")) setColor(t.getInt("Color"));
        showcase = t.getBoolean("Showcase");
    }
}
