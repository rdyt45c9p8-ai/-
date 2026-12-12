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

    /** もう道路になっているか */
    public static boolean isRoad(ServerLevel level, BlockPos col) {
        BlockPos g = ground(level, col);
        return g == null || level.getBlockState(g).is(Blocks.SMOOTH_STONE);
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

    /** 道がぜんぶできている建物の道（車が走れる道）。なければ空 */
    public static List<List<BlockPos>> drivableRoutes(ServerLevel level, Nation n) {
        List<List<BlockPos>> out = new ArrayList<>();
        for (Nation.Building b : n.buildings) {
            List<BlockPos> r = route(n, b);
            boolean ok = r.size() >= 3;
            for (BlockPos p : r) {
                if (blocked(n, p)) continue;
                if (!isRoad(level, p)) {
                    ok = false;
                    break;
                }
            }
            if (ok) out.add(r);
        }
        return out;
    }

    /** 広場の上で、a から b までまわって行く道 */
    public static List<BlockPos> aroundPlaza(Nation n, BlockPos a, BlockPos b) {
        List<BlockPos> ring = plaza(n);
        int ia = nearestIndex(ring, a), ib = nearestIndex(ring, b);
        List<BlockPos> cw = new ArrayList<>(), ccw = new ArrayList<>();
        for (int i = ia; ; i = (i + 1) % ring.size()) {
            cw.add(ring.get(i));
            if (i == ib) break;
        }
        for (int i = ia; ; i = (i - 1 + ring.size()) % ring.size()) {
            ccw.add(ring.get(i));
            if (i == ib) break;
        }
        return cw.size() <= ccw.size() ? cw : ccw;
    }

    private static int nearestIndex(List<BlockPos> ring, BlockPos p) {
        int best = 0;
        long bd = Long.MAX_VALUE;
        for (int i = 0; i < ring.size(); i++) {
            long dx = ring.get(i).getX() - p.getX(), dz = ring.get(i).getZ() - p.getZ();
            long d = dx * dx + dz * dz;
            if (d < bd) {
                bd = d;
                best = i;
            }
        }
        return best;
    }
}
