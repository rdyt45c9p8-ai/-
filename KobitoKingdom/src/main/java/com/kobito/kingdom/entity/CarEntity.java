package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import com.kobito.kingdom.nation.RoadPlanner;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundAddEntityPacket;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.Mth;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.Vec3;

import java.util.ArrayList;
import java.util.List;

/**
 * 道路を走るちっちゃな車。首都の広場から建物の前まで行って、また別の建物へ向かう。
 * 国が【都市】以上で道路ができると、首都が車を出す。ワールドには保存しない（首都がまた出す）。
 */
public class CarEntity extends Entity {
    public enum Kind {
        SEDAN("car_sedan"), BUS("car_bus"), TRUCK("car_truck");

        public final String model;

        Kind(String model) {
            this.model = model;
        }
    }

    private static final EntityDataAccessor<Integer> KIND =
            SynchedEntityData.defineId(CarEntity.class, EntityDataSerializers.INT);
    private static final EntityDataAccessor<Integer> COLOR =
            SynchedEntityData.defineId(CarEntity.class, EntityDataSerializers.INT);
    private static final double SPEED = 0.12;

    private int nationId = -1;
    private final List<Vec3> path = new ArrayList<>();
    private int index;
    private int pause;
    private int idle;

    /** 展示用（動かない） */
    private boolean showcase;

    private int lerpSteps;
    private double lerpX, lerpY, lerpZ;
    private float lerpYRot;

    public CarEntity(EntityType<? extends CarEntity> type, Level level) {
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

    public void setup(Nation n, RandomSource random) {
        this.nationId = n.id;
        int k = random.nextInt(10);
        entityData.set(KIND, k < 6 ? 0 : k < 8 ? 1 : 2);
        // 乗用車はいろいろな色、バスとトラックは国の色
        int[] palette = {0xE53935, 0x1E88E5, 0xFDD835, 0xF5F5F5, 0x43A047, 0x212121, 0xFB8C00, 0x8E24AA};
        entityData.set(COLOR, k < 6 ? palette[random.nextInt(palette.length)] : n.color);
    }

    @Override
    public void tick() {
        super.tick();
        if (level().isClientSide) {
            tickLerp();
            return;
        }
        if (showcase || !(level() instanceof ServerLevel sl)) return;
        Nation n = NationManager.get(sl).getNation(nationId);
        if (n == null || !n.isIn(sl) || n.rank < RoadPlanner.ROAD_RANK) {
            discard();
            return;
        }
        if (pause > 0) {
            pause--;
            return;
        }
        if (index >= path.size()) {
            if (!planTrip(sl, n)) {
                if (++idle > 200) discard();
                pause = 40;
                return;
            }
            idle = 0;
        }
        Vec3 target = path.get(index);
        Vec3 pos = position();
        Vec3 d = target.subtract(pos);
        double flat = Math.sqrt(d.x * d.x + d.z * d.z);
        if (flat < SPEED + 0.01) {
            setPos(target.x, target.y, target.z);
            index++;
            if (index >= path.size()) pause = 40 + random.nextInt(60); // 建物の前でひと休み
            return;
        }
        // 前に小人がいたら止まって待つ
        Vec3 dir = new Vec3(d.x / flat, 0, d.z / flat);
        if (!level().getEntitiesOfClass(KobitoEntity.class, getBoundingBox().move(dir.scale(0.35)).inflate(0.05)).isEmpty()
                && random.nextInt(60) != 0) {
            return;
        }
        double ny = pos.y + Mth.clamp(target.y - pos.y, -0.2, 0.2);
        setPos(pos.x + dir.x * SPEED, ny, pos.z + dir.z * SPEED);
        float yaw = (float) (Mth.atan2(dir.z, dir.x) * (180.0 / Math.PI)) - 90.0f;
        setYRot(Mth.approachDegrees(getYRot(), yaw, 20.0f));
    }

    /** 次の行き先を決める：いまいる広場の場所から、ぐるっとまわって、どこかの建物の前まで */
    private boolean planTrip(ServerLevel sl, Nation n) {
        List<List<BlockPos>> routes = RoadPlanner.drivableRoutes(sl, n);
        if (routes.isEmpty()) return false;
        List<BlockPos> to = routes.get(random.nextInt(routes.size()));
        List<BlockPos> tiles = new ArrayList<>();
        BlockPos here = BlockPos.containing(getX(), 0, getZ());
        boolean atBuilding = Math.max(Math.abs(here.getX() - n.corePos.getX()), Math.abs(here.getZ() - n.corePos.getZ())) > 2;
        if (atBuilding) {
            // いまいる建物の道をもどって、広場に出る
            List<BlockPos> back = null;
            for (List<BlockPos> r : routes) if (r.get(0).getX() == here.getX() && r.get(0).getZ() == here.getZ()) back = r;
            if (back != null) tiles.addAll(back);
        }
        BlockPos plazaFrom = tiles.isEmpty() ? here : tiles.get(tiles.size() - 1);
        BlockPos plazaTo = to.get(to.size() - 1);
        tiles.addAll(RoadPlanner.aroundPlaza(n, plazaFrom, plazaTo));
        for (int i = to.size() - 1; i >= 0; i--) tiles.add(to.get(i));

        path.clear();
        index = 0;
        BlockPos last = null;
        for (BlockPos t : tiles) {
            if (t.equals(last) || RoadPlanner.blocked(n, t)) continue;
            BlockPos g = RoadPlanner.ground(sl, t);
            if (g == null) return false;
            path.add(new Vec3(t.getX() + 0.5, g.getY() + 1.0, t.getZ() + 0.5));
            last = t;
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
        return false;
    }

    @Override
    public boolean isPickable() {
        return false;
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
