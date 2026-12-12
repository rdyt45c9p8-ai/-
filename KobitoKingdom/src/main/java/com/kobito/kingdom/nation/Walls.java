package com.kobito.kingdom.nation;

import com.kobito.kingdom.block.MiniWallBlock;
import com.kobito.kingdom.block.WallPart;
import com.kobito.kingdom.registry.ModBlocks;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.BlockTags;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

import javax.annotation.Nullable;
import java.util.ArrayList;
import java.util.List;

/**
 * 城壁：【町】以上の国の大工が、領地のふちにミニチュアの城壁を建てる。
 * 角には塔、東西南北のまん中と道路が通るところには門をつくる。
 */
public final class Walls {
    private Walls() {
    }

    /** 城壁をつくる国のランク（町） */
    public static final int WALL_RANK = 1;
    /** 城壁4マスごとにかかるお金 */
    public static final int COST_PER_4 = 1;

    public static boolean wanted(Nation n) {
        return n.rank >= WALL_RANK && !n.wallsDone;
    }

    /** 領地のふちのマス（北の辺 → 東の辺 → 南の辺 → 西の辺） */
    public static List<BlockPos> perimeter(Nation n) {
        List<BlockPos> out = new ArrayList<>();
        int x0 = n.tMinX(), x1 = n.tMaxX(), z0 = n.tMinZ(), z1 = n.tMaxZ();
        for (int x = x0; x <= x1; x++) out.add(new BlockPos(x, 0, z0));
        for (int z = z0 + 1; z <= z1; z++) out.add(new BlockPos(x1, 0, z));
        for (int x = x1 - 1; x >= x0; x--) out.add(new BlockPos(x, 0, z1));
        for (int z = z1 - 1; z > z0; z--) out.add(new BlockPos(x0, 0, z));
        return out;
    }

    /** そのマスに置く城壁のパーツ */
    public static WallPart partAt(Nation n, int x, int z, boolean road) {
        int x0 = n.tMinX(), x1 = n.tMaxX(), z0 = n.tMinZ(), z1 = n.tMaxZ();
        boolean ns = z == z0 || z == z1;   // 北か南の辺（東西にのびる）
        boolean ew = x == x0 || x == x1;
        if (ns && ew) return WallPart.TOWER;
        int cx = n.corePos.getX(), cz = n.corePos.getZ();
        if (ns) {
            if (road || x == Math.max(x0 + 2, Math.min(x1 - 2, cx))) return WallPart.GATE_X;
            if (Math.floorMod(x - x0, 16) == 0) return WallPart.TOWER;
            return WallPart.WALL_X;
        }
        if (road || z == Math.max(z0 + 2, Math.min(z1 - 2, cz))) return WallPart.GATE_Z;
        if (Math.floorMod(z - z0, 16) == 0) return WallPart.TOWER;
        return WallPart.WALL_Z;
    }

    /** 城壁を置く場所（地面の1つ上）。置けない・もう置いてあるなら null */
    @Nullable
    public static BlockPos spot(ServerLevel level, BlockPos col) {
        BlockPos g = RoadPlanner.ground(level, col);
        if (g == null) return null;
        BlockState ground = level.getBlockState(g);
        if (!ground.getFluidState().isEmpty() || ground.is(ModBlocks.MINI_WALL.get()) || ground.is(ModBlocks.MINI_BUILDING.get())
                || level.getBlockEntity(g) != null) return null;
        BlockPos p = g.above();
        BlockState s = level.getBlockState(p);
        if (s.is(ModBlocks.MINI_WALL.get())) return null;
        if (!(s.isAir() || s.canBeReplaced() || s.is(BlockTags.FLOWERS) || s.is(ModBlocks.MINI_DECOR.get()))) return null;
        return p;
    }

    /** 次に城壁を置くマス（なければ null）。調べたマスは todo から消していく */
    @Nullable
    public static BlockPos next(ServerLevel level, Nation n) {
        if (n.wallTodo == null) n.wallTodo = new ArrayList<>(perimeter(n));
        while (!n.wallTodo.isEmpty()) {
            BlockPos col = n.wallTodo.get(0);
            if (!level.isLoaded(col)) {
                // 読みこまれていないところは、うしろへ回してあとで
                n.wallTodo.remove(0);
                if (n.wallTodo.size() > 0 && level.getRandom().nextInt(50) != 0) n.wallTodo.add(col);
                return null;
            }
            BlockPos p = spot(level, col);
            if (p != null) return p;
            n.wallTodo.remove(0);
        }
        return null;
    }

    /** 城壁を1マス置く */
    public static void place(ServerLevel level, Nation n, BlockPos p) {
        boolean road = level.getBlockState(p.below()).is(Blocks.SMOOTH_STONE);
        WallPart part = partAt(n, p.getX(), p.getZ(), road);
        level.setBlock(p, ModBlocks.MINI_WALL.get().defaultBlockState().setValue(MiniWallBlock.PART, part), 3);
        if (n.wallTodo != null && !n.wallTodo.isEmpty()) n.wallTodo.remove(0);
    }

    /** 城壁がぜんぶできたとき */
    public static void finish(ServerLevel level, Nation n) {
        n.wallsDone = true;
        n.wallTodo = null;
        n.log(level, "国のまわりの城壁が完成しました");
        NationManager.get(level).setDirty();
        NationManager.broadcast(level.getServer(), Component.literal("🏰 ").append(n.displayName())
                .append(Component.literal(" の城壁が完成しました！ 敵は門からしか入れません。").withStyle(ChatFormatting.GOLD)));
    }

    /** 領地が変わったら、城壁を建てなおす */
    public static void reset(Nation n) {
        n.wallsDone = false;
        n.wallTodo = null;
    }
}
