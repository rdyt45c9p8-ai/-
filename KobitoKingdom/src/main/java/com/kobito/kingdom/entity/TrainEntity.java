package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import com.kobito.kingdom.nation.RoadPlanner;
import com.kobito.kingdom.nation.Trains;
import net.minecraft.nbt.CompoundTag;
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
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.Vec3;

import java.util.ArrayList;
import java.util.List;

/**
 * レールの上を走るミニチュアの電車（先頭車両＋客車2両）。
 * 客車は、先頭車両が通ったあとを追いかけて描く（クライアントで通った道をおぼえておく）。
 */
public class TrainEntity extends Entity {
    /** レールのブロックの下から、電車の車輪までの高さ */
    public static final double RAIL_Y = 0.07;
    private static final double SPEED = 0.16;
    private static final EntityDataAccessor<Integer> COLOR =
            SynchedEntityData.defineId(TrainEntity.class, EntityDataSerializers.INT);

    private int nationId = -1;
    private final List<Vec3> path = new ArrayList<>();
    private int index;
    private int pause;
    private int idle;
    private boolean showcase;

    /** クライアント：先頭車両が通った場所（新しいものが前） */
    public final java.util.ArrayDeque<Vec3> trail = new java.util.ArrayDeque<>();

    private int lerpSteps;
    private double lerpX, lerpY, lerpZ;
    private float lerpYRot;

    public TrainEntity(EntityType<? extends TrainEntity> type, Level level) {
        super(type, level);
        this.noPhysics = true;
        this.setNoGravity(true);
    }

    @Override
    protected void defineSynchedData() {
        entityData.define(COLOR, 0x1E88E5);
    }

    public int getColor() {
        return entityData.get(COLOR);
    }

    public int getNationId() {
        return nationId;
    }

    public void setup(Nation n) {
        this.nationId = n.id;
        entityData.set(COLOR, n.color);
    }

    @Override
    public void tick() {
        super.tick();
        if (level().isClientSide) {
            tickLerp();
            Vec3 p = position();
            if (trail.isEmpty() || trail.peekFirst().distanceToSqr(p) > 0.0025) trail.addFirst(p);
            while (trail.size() > 300) trail.removeLast();
            return;
        }
        if (showcase || !(level() instanceof ServerLevel sl)) return;
        Nation n = NationManager.get(sl).getNation(nationId);
        if (n == null || !n.isIn(sl)) {
            discard();
            return;
        }
        if (pause > 0) {
            pause--;
            return;
        }
        if (index >= path.size()) {
            if (!planTrip(sl, n)) {
                if (++idle > 100) discard();
                pause = 40;
                return;
            }
            idle = 0;
            sl.playSound(null, getX(), getY(), getZ(), SoundEvents.NOTE_BLOCK_BELL.get(), SoundSource.NEUTRAL, 0.4f, 1.6f);
        }
        Vec3 target = path.get(index);
        Vec3 pos = position();
        Vec3 d = target.subtract(pos);
        double flat = Math.sqrt(d.x * d.x + d.z * d.z);
        if (flat < SPEED + 0.01) {
            setPos(target.x, target.y, target.z);
            index++;
            if (index >= path.size()) pause = 60 + random.nextInt(60);   // 駅に停車
            return;
        }
        Vec3 dir = new Vec3(d.x / flat, 0, d.z / flat);
        double ny = pos.y + Mth.clamp(target.y - pos.y, -0.2, 0.2);
        setPos(pos.x + dir.x * SPEED, ny, pos.z + dir.z * SPEED);
        float yaw = (float) (Mth.atan2(dir.z, dir.x) * (180.0 / Math.PI)) - 90.0f;
        setYRot(Mth.approachDegrees(getYRot(), yaw, 25.0f));
    }

    /** レールがなくなっていないか確かめて、レールの上だけを通る行き先を決める */
    private boolean planTrip(ServerLevel sl, Nation n) {
        java.util.Map<Long, Integer> net = Trains.network(sl, n);
        long here = RoadPlanner.key(Mth.floor(getX()), Mth.floor(getZ()));
        if (!net.containsKey(here)) return false;
        List<Long> trip = RoadPlanner.randomTrip(net, here, random);
        if (trip.isEmpty()) return false;
        path.clear();
        index = 0;
        for (long k : trip) {
            Integer y = net.get(k);
            if (y == null) break;
            path.add(new Vec3(RoadPlanner.keyX(k) + 0.5, y + RAIL_Y, RoadPlanner.keyZ(k) + 0.5));
        }
        return !path.isEmpty();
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
        return showcase;
    }

    /** 客車もうしろに描くので、画面に入っているかの判定を大きくする */
    @Override
    public net.minecraft.world.phys.AABB getBoundingBoxForCulling() {
        return getBoundingBox().inflate(2.0, 0.5, 2.0);
    }

    @Override
    public boolean isPickable() {
        return false;
    }

    @Override
    protected void readAdditionalSaveData(CompoundTag tag) {
        if (tag.contains("Color")) entityData.set(COLOR, tag.getInt("Color"));
        showcase = tag.getBoolean("Showcase");
    }

    @Override
    protected void addAdditionalSaveData(CompoundTag tag) {
        tag.putInt("Color", getColor());
        tag.putBoolean("Showcase", showcase);
    }

    @Override
    public Packet<ClientGamePacketListener> getAddEntityPacket() {
        return new ClientboundAddEntityPacket(this);
    }
}
