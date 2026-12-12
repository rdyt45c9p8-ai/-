package com.kobito.kingdom.nation;

import com.kobito.kingdom.registry.ModBlocks;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.BlockTags;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.Heightmap;

import javax.annotation.Nullable;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * 道路の計画。国が【都市】以上になると、大工がなめらかな石の道路をつくる。
 * 道路は、首都のまわりの広場（首都から2ブロックの四角い輪）と、そこから各建物の玄関までの道でできている。
 */
public final class RoadPlanner {
    /** 道路をつくりはじめるランク（2=都市） */
    public static final int ROAD_RANK = 2;

    private RoadPlanner() {
    }

    /** 首都のまわりの広場（首都から2ブロックの輪）。時計まわりの順 */
    public static List<BlockPos> plaza(Nation n) {
        List<BlockPos> ring = new ArrayList<>();
        int kx = n.corePos.getX(), kz = n.corePos.getZ();
        for (int x = -2; x <= 2; x++) ring.add(new BlockPos(kx + x, 0, kz - 2));
        for (int z = -1; z <= 2; z++) ring.add(new BlockPos(kx + 2, 0, kz + z));
        for (int x = 1; x >= -2; x--) ring.add(new BlockPos(kx + x, 0, kz + 2));
        for (int z = 1; z >= -1; z--) ring.add(new BlockPos(kx - 2, 0, kz + z));
        return ring;
    }

    /** 建物の玄関の前から、広場までの道（y は 0。高さは置くときに決める） */
    public static List<BlockPos> route(Nation n, Nation.Building b) {
        List<BlockPos> path = new ArrayList<>();
        int size = b.size();
        BlockPos start = HouseBuilder.localToWorld(b.origin(), b.facing(), size, size / 2, 0, -1);
        int x = start.getX(), z = start.getZ();
        int kx = n.corePos.getX(), kz = n.corePos.getZ();
        for (int i = 0; i < 200; i++) {
            path.add(new BlockPos(x, 0, z));
            if (Math.max(Math.abs(x - kx), Math.abs(z - kz)) <= 2) break;
            // まず首都のほうへ横に進み、それから縦に進む
            if (Math.abs(x - kx) > 2) x += Integer.signum(kx - x);
            else z += Integer.signum(kz - z);
        }
        return path;
    }

    /** 道路を置く予定のマス（重なりなし） */
    public static Set<BlockPos> allTiles(Nation n) {
        Set<BlockPos> tiles = new LinkedHashSet<>(plaza(n));
        for (Nation.Building b : n.buildings) tiles.addAll(route(n, b));
        tiles.removeIf(p -> blocked(n, p));
        return tiles;
    }

    /** 建物の土地・畑・首都・施設の上には道路をつくらない */
    public static boolean blocked(Nation n, BlockPos p) {
        int kx = n.corePos.getX(), kz = n.corePos.getZ();
        if (p.getX() >= kx + 3 && p.getX() <= kx + 8 && p.getZ() >= kz - 3 && p.getZ() <= kz + 3) return true; // 畑
        if (p.getX() == kx && p.getZ() == kz) return true;
        for (Nation.Building b : n.buildings) {
            int s = b.size();
            if (p.getX() >= b.origin().getX() && p.getX() < b.origin().getX() + s
                    && p.getZ() >= b.origin().getZ() && p.getZ() < b.origin().getZ() + s) return true;
        }
        if (n.buildSite != null) {
            int s = n.buildSize();
            if (p.getX() >= n.buildSite.getX() - 1 && p.getX() <= n.buildSite.getX() + s
                    && p.getZ() >= n.buildSite.getZ() - 1 && p.getZ() <= n.buildSite.getZ() + s) return true;
        }
        List<BlockPos> facilities = new ArrayList<>(n.airports);
        facilities.addAll(n.bases);
        facilities.addAll(n.harbors);
        for (BlockPos f : facilities) if (f.getX() == p.getX() && f.getZ() == p.getZ()) return true;
        return false;
    }

    /** そのマスの地面（道路を置く高さ）。置けないところは null */
    @Nullable
    public static BlockPos ground(ServerLevel level, BlockPos col) {
        if (!level.isLoaded(col)) return null;
        int y = level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, col.getX(), col.getZ()) - 1;
        int min = level.getMinBuildHeight();
        while (y > min) {
            BlockState s = level.getBlockState(new BlockPos(col.getX(), y, col.getZ()));
            if (s.is(BlockTags.LOGS) || s.is(BlockTags.LEAVES) || s.isAir() || (s.canBeReplaced() && s.getFluidState().isEmpty())) y--;
            else break;
        }
        return new BlockPos(col.getX(), y, col.getZ());
    }

    /** 道路にしてもいい地面か（土・草・砂・石・水面など） */
    public static boolean canPave(ServerLevel level, BlockPos g) {
        BlockState s = level.getBlockState(g);
        if (s.is(ModBlocks.MINI_BUILDING.get()) || level.getBlockEntity(g) != null) return false;
        if (!s.getFluidState().isEmpty()) return s.getFluidState().isSource() && level.getBlockState(g.above()).isAir();
        return s.is(BlockTags.DIRT) || s.is(BlockTags.SAND) || s.is(BlockTags.BASE_STONE_OVERWORLD)
                || s.is(Blocks.GRAVEL) || s.is(Blocks.DIRT_PATH) || s.is(Blocks.SNOW_BLOCK) || s.is(Blocks.CLAY)
                || s.is(Blocks.MUD) || s.is(Blocks.MOSS_BLOCK) || s.is(Blocks.COBBLESTONE);
    }

    /** 次に道路にするマス（なければnull） */
    @Nullable
    public static BlockPos nextTile(ServerLevel level, Nation n) {
        for (BlockPos col : allTiles(n)) {
            BlockPos g = ground(level, col);
            if (g == null) continue;
            if (level.getBlockState(g).is(Blocks.SMOOTH_STONE)) continue;
            if (!canPave(level, g)) continue;
            return g;
        }
        return null;
    }

    /** 道路を1マス置く。上の草や花、木の幹や葉っぱも片づける */
    public static void pave(ServerLevel level, BlockPos g) {
        level.setBlock(g, Blocks.SMOOTH_STONE.defaultBlockState(), 3);
        for (int up = 1; up <= 3; up++) {
            BlockPos p = g.above(up);
            BlockState s = level.getBlockState(p);
            if (s.isAir()) continue;
            if (s.canBeReplaced() || s.is(BlockTags.LOGS) || s.is(BlockTags.LEAVES) || s.is(BlockTags.FLOWERS)
                    || s.is(BlockTags.SAPLINGS)) {
                level.setBlock(p, Blocks.AIR.defaultBlockState(), 3);
            } else {
                break;
            }
        }
    }

    // ---------------------------------------------------------------- 車が走れる道（なめらかな石）

    /** 首都から何ブロックまでの道路を、車が走れる道として調べるか */
    public static final int NETWORK_RADIUS = 48;

    /** その柱の地面が道路（なめらかな石）なら、その高さ。ちがえば null */
    @Nullable
    public static Integer roadHeight(ServerLevel level, int x, int z) {
        BlockPos g = ground(level, new BlockPos(x, 0, z));
        if (g == null) return null;
        BlockState s = level.getBlockState(g);
        if (s.is(Blocks.SMOOTH_STONE) || s.is(Blocks.SMOOTH_STONE_SLAB)) return g.getY();
        return null;
    }

    /**
     * 首都のまわりの、なめらかな石のマスをぜんぶ調べる（プレイヤーが置いた石も道路になる）。
     * 答えは「x,z をまとめた数 → 地面の高さ」。1分に1回だけ調べなおす。
     */
    public static java.util.Map<Long, Integer> network(ServerLevel level, Nation n) {
        long now = level.getGameTime();
        if (n.roadNet != null && now - n.roadNetTime < 1200) return n.roadNet;
        java.util.Map<Long, Integer> net = new java.util.HashMap<>();
        int kx = n.corePos.getX(), kz = n.corePos.getZ();
        for (int x = kx - NETWORK_RADIUS; x <= kx + NETWORK_RADIUS; x++) {
            for (int z = kz - NETWORK_RADIUS; z <= kz + NETWORK_RADIUS; z++) {
                if (!level.isLoaded(new BlockPos(x, 0, z))) continue;
                Integer y = roadHeight(level, x, z);
                if (y != null) net.put(key(x, z), y);
            }
        }
        n.roadNet = net;
        n.roadNetTime = now;
        return net;
    }

    /** 道路をつくったときに、次に調べなおすようにする */
    public static void invalidate(Nation n) {
        n.roadNet = null;
    }

    public static long key(int x, int z) {
        return ((long) x << 32) ^ (z & 0xffffffffL);
    }

    public static int keyX(long k) {
        return (int) (k >> 32);
    }

    public static int keyZ(long k) {
        return (int) k;
    }

    /** start から道路の上だけを通って行ける、ランダムな行き先までの道（なければ空） */
    public static List<Long> randomTrip(java.util.Map<Long, Integer> net, long start, net.minecraft.util.RandomSource random) {
        if (!net.containsKey(start)) return List.of();
        java.util.Map<Long, Long> prev = new java.util.HashMap<>();
        java.util.ArrayDeque<Long> queue = new java.util.ArrayDeque<>();
        List<Long> far = new ArrayList<>();
        java.util.Map<Long, Integer> dist = new java.util.HashMap<>();
        queue.add(start);
        dist.put(start, 0);
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!queue.isEmpty()) {
            long cur = queue.poll();
            int d = dist.get(cur);
            if (d >= 6) far.add(cur);
            if (d > 300) continue;
            int x = keyX(cur), z = keyZ(cur), y = net.get(cur);
            for (int[] dir : dirs) {
                long nk = key(x + dir[0], z + dir[1]);
                Integer ny = net.get(nk);
                if (ny == null || dist.containsKey(nk) || Math.abs(ny - y) > 1) continue;
                dist.put(nk, d + 1);
                prev.put(nk, cur);
                queue.add(nk);
            }
        }
        if (far.isEmpty()) {
            if (dist.size() < 3) return List.of();
            far.addAll(dist.keySet());
            far.remove(start);
        }
        long goal = far.get(random.nextInt(far.size()));
        List<Long> path = new ArrayList<>();
        for (Long k = goal; k != null && k != start; k = prev.get(k)) path.add(k);
        java.util.Collections.reverse(path);
        return path;
    }
}
