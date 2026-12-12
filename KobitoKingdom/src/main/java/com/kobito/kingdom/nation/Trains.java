package com.kobito.kingdom.nation;

import com.kobito.kingdom.entity.TrainEntity;
import com.kobito.kingdom.registry.ModEntities;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.block.BaseRailBlock;
import net.minecraft.world.level.entity.EntityTypeTest;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** 線路（レール）と電車。国に駅があって、首都のまわりにレールがつながっていると、電車が走る */
public final class Trains {
    private Trains() {
    }

    /** 首都のまわりのレールのマス（x,z → レールの高さ）。1分に1回だけ調べなおす */
    public static Map<Long, Integer> network(ServerLevel level, Nation n) {
        long now = level.getGameTime();
        if (n.railNet != null && now - n.railNetTime < 1200) return n.railNet;
        Map<Long, Integer> net = new java.util.HashMap<>();
        int kx = n.corePos.getX(), kz = n.corePos.getZ(), r = RoadPlanner.NETWORK_RADIUS;
        for (int x = kx - r; x <= kx + r; x++) {
            for (int z = kz - r; z <= kz + r; z++) {
                BlockPos g = RoadPlanner.ground(level, new BlockPos(x, 0, z));
                // レールは地面の1つ上にある（ground() はレールをとばして地面を返す）
                if (g != null && level.getBlockState(g.above()).getBlock() instanceof BaseRailBlock) net.put(RoadPlanner.key(x, z), g.getY() + 1);
            }
        }
        n.railNet = net;
        n.railNetTime = now;
        return net;
    }

    public static void invalidate(Nation n) {
        n.railNet = null;
    }

    /** 駅があってレールが8マス以上つながっていれば、電車を出す（40マスごとに1本、2本まで） */
    public static void spawn(ServerLevel level, Nation n, RandomSource r) {
        if (!n.has(BuildingType.STATION)) return;
        Map<Long, Integer> net = network(level, n);
        if (net.size() < 8) return;
        int want = Math.min(2, 1 + net.size() / 40);
        int have = level.getEntities(EntityTypeTest.forClass(TrainEntity.class), t -> t.isAlive() && t.getNationId() == n.id).size();
        if (have >= want) return;
        List<Long> keys = new ArrayList<>(net.keySet());
        for (int tries = 0; tries < 10; tries++) {
            long k = keys.get(r.nextInt(keys.size()));
            if (RoadPlanner.randomTrip(net, k, r).isEmpty()) continue;
            TrainEntity train = ModEntities.TRAIN.get().create(level);
            if (train == null) return;
            train.setup(n);
            train.moveTo(RoadPlanner.keyX(k) + 0.5, net.get(k) + TrainEntity.RAIL_Y, RoadPlanner.keyZ(k) + 0.5, r.nextFloat() * 360f, 0f);
            level.addFreshEntity(train);
            return;
        }
    }
}
