package com.kobito.kingdom.nation;

import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.item.DyeColor;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.DoorBlock;
import net.minecraft.world.level.block.LanternBlock;
import net.minecraft.world.level.block.RotatedPillarBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraftforge.registries.ForgeRegistries;

import javax.annotation.Nullable;
import java.util.ArrayList;
import java.util.List;

/**
 * 小人の家の設計図と、建てる場所えらび。
 * 家は5×5ブロック。木の壁、ガラスの窓、ドア、国の色の羊毛の屋根、中にランタンと作業台。
 */
public final class HouseBuilder {
    public static final int SIZE = 5;
    /** 家を1軒建てるのにかかるお金 */
    public static final int HOUSE_COST = 30;
    /** 1つの国が建てられる家の数 */
    public static final int MAX_HOUSES = 8;

    private HouseBuilder() {
    }

    /** 設計図の1ブロック分 */
    public record Placement(BlockPos pos, BlockState state, boolean onlyIfEmpty) {
    }

    /**
     * 設計図をつくる。origin は家の北西の角の床。
     * 置く順番：土台 → 床 → 中の掃除 → 壁（下から） → ドア・窓 → 屋根 → 家具。
     */
    public static List<Placement> blueprint(BlockPos origin, Direction facing, int nationColor) {
        List<Placement> list = new ArrayList<>();
        BlockState wool = woolFor(nationColor);
        BlockState planks = Blocks.OAK_PLANKS.defaultBlockState();
        BlockState log = Blocks.OAK_LOG.defaultBlockState().setValue(RotatedPillarBlock.AXIS, Direction.Axis.Y);
        BlockState floor = Blocks.SPRUCE_PLANKS.defaultBlockState();
        BlockState air = Blocks.AIR.defaultBlockState();

        // 土台（地面がへこんでいるところだけ）
        for (int lx = 0; lx < SIZE; lx++)
            for (int lz = 0; lz < SIZE; lz++)
                list.add(new Placement(at(origin, facing, lx, -1, lz), Blocks.COBBLESTONE.defaultBlockState(), true));
        // 床
        for (int lx = 0; lx < SIZE; lx++)
            for (int lz = 0; lz < SIZE; lz++)
                list.add(new Placement(at(origin, facing, lx, 0, lz), edge(lx, lz) ? Blocks.COBBLESTONE.defaultBlockState() : floor, false));
        // 家の中と屋根の上をきれいにする
        for (int y = 1; y <= 6; y++)
            for (int lx = 0; lx < SIZE; lx++)
                for (int lz = 0; lz < SIZE; lz++)
                    if (y <= 3 && !edge(lx, lz)) list.add(new Placement(at(origin, facing, lx, y, lz), air, false));
        // 壁（玄関は lz=0 の真ん中）
        Direction doorFacing = facing.getOpposite();
        for (int y = 1; y <= 3; y++) {
            for (int lx = 0; lx < SIZE; lx++) {
                for (int lz = 0; lz < SIZE; lz++) {
                    if (!edge(lx, lz)) continue;
                    BlockPos p = at(origin, facing, lx, y, lz);
                    boolean corner = (lx == 0 || lx == SIZE - 1) && (lz == 0 || lz == SIZE - 1);
                    if (corner) {
                        list.add(new Placement(p, log, false));
                    } else if (lx == 2 && lz == 0 && y <= 2) {
                        // ドアはあとで置く
                        list.add(new Placement(p, air, false));
                    } else if (y == 2 && ((lz == 2 && (lx == 0 || lx == SIZE - 1)) || (lx == 2 && lz == SIZE - 1))) {
                        list.add(new Placement(p, Blocks.GLASS.defaultBlockState(), false));
                    } else {
                        list.add(new Placement(p, planks, false));
                    }
                }
            }
        }
        // ドア
        BlockState door = Blocks.OAK_DOOR.defaultBlockState().setValue(DoorBlock.FACING, doorFacing);
        list.add(new Placement(at(origin, facing, 2, 1, 0), door.setValue(DoorBlock.HALF, DoubleBlockHalf.LOWER), false));
        list.add(new Placement(at(origin, facing, 2, 2, 0), door.setValue(DoorBlock.HALF, DoubleBlockHalf.UPPER), false));
        // 屋根（国の色のピラミッド）
        for (int lx = 0; lx < SIZE; lx++)
            for (int lz = 0; lz < SIZE; lz++)
                list.add(new Placement(at(origin, facing, lx, 4, lz), wool, false));
        for (int lx = 1; lx < SIZE - 1; lx++)
            for (int lz = 1; lz < SIZE - 1; lz++)
                list.add(new Placement(at(origin, facing, lx, 5, lz), wool, false));
        list.add(new Placement(at(origin, facing, 2, 6, 2), wool, false));
        // 家具
        list.add(new Placement(at(origin, facing, 2, 3, 2), Blocks.LANTERN.defaultBlockState().setValue(LanternBlock.HANGING, true), false));
        list.add(new Placement(at(origin, facing, 3, 1, 3), Blocks.CRAFTING_TABLE.defaultBlockState(), false));
        return list;
    }

    private static boolean edge(int lx, int lz) {
        return lx == 0 || lz == 0 || lx == SIZE - 1 || lz == SIZE - 1;
    }

    /** 家の中の座標（lz=0が玄関側）を、玄関の向きに合わせてワールドの座標にする */
    private static BlockPos at(BlockPos origin, Direction facing, int lx, int y, int lz) {
        int m = SIZE - 1;
        int x, z;
        switch (facing) {
            case SOUTH -> { x = m - lx; z = m - lz; }
            case WEST -> { x = lz; z = m - lx; }
            case EAST -> { x = m - lz; z = lx; }
            default -> { x = lx; z = lz; } // NORTH
        }
        return origin.offset(x, y, z);
    }

    /** 国の色にいちばん近い色の羊毛 */
    private static BlockState woolFor(int color) {
        int r = (color >> 16) & 0xFF, g = (color >> 8) & 0xFF, b = color & 0xFF;
        DyeColor best = DyeColor.WHITE;
        long bestDist = Long.MAX_VALUE;
        for (DyeColor dye : DyeColor.values()) {
            float[] f = dye.getTextureDiffuseColors();
            long dr = (long) (f[0] * 255) - r, dg = (long) (f[1] * 255) - g, db = (long) (f[2] * 255) - b;
            long d = dr * dr + dg * dg + db * db;
            if (d < bestDist) {
                bestDist = d;
                best = dye;
            }
        }
        Block block = ForgeRegistries.BLOCKS.getValue(new ResourceLocation("minecraft", best.getName() + "_wool"));
        return (block == null ? Blocks.WHITE_WOOL : block).defaultBlockState();
    }

    // ---------------------------------------------------------------- 場所えらび

    /** 家の真ん中を置ける、首都からの距離 */
    public static final int MIN_DIST = 7, MAX_DIST = 24;

    /** 首都のまわりで、家を建てられる平らな場所をさがす（近いところから順に全部しらべる） */
    @Nullable
    public static BlockPos findSite(ServerLevel level, Nation n, NationManager mgr) {
        RandomSource r = level.getRandom();
        List<int[]> candidates = new ArrayList<>();
        for (int dx = -MAX_DIST; dx <= MAX_DIST; dx++) {
            for (int dz = -MAX_DIST; dz <= MAX_DIST; dz++) {
                double d = Math.sqrt(dx * dx + dz * dz);
                if (d < MIN_DIST || d > MAX_DIST) continue;
                // 近い順。同じくらいの距離なら、ばらばらの向きに建つようにする
                candidates.add(new int[]{dx, dz, (int) (d / 3) * 1000 + r.nextInt(1000)});
            }
        }
        candidates.sort((a, b) -> Integer.compare(a[2], b[2]));
        // 建てられる場所を近い順に少し集めて、首都と高さが近い（歩いて行きやすい）場所をえらぶ
        BlockPos best = null;
        double bestScore = Double.MAX_VALUE;
        int found = 0;
        for (int[] c : candidates) {
            BlockPos origin = checkSite(level, n, mgr, n.corePos.getX() + c[0], n.corePos.getZ() + c[1]);
            if (origin == null) continue;
            double score = Math.abs(origin.getY() - n.corePos.getY()) * 3 + Math.sqrt(c[0] * c[0] + c[1] * c[1]);
            if (score < bestScore) {
                bestScore = score;
                best = origin;
            }
            if (++found >= 40) break;
        }
        return best;
    }

    @Nullable
    private static BlockPos checkSite(ServerLevel level, Nation n, NationManager mgr, int cx, int cz) {
        int x0 = cx - 2, z0 = cz - 2;
        if (!level.isLoaded(new BlockPos(x0, 0, z0)) || !level.isLoaded(new BlockPos(x0 + 4, 0, z0 + 4))) return null;

        // 首都と畑（首都の東側 x+3〜+7, z-2〜+2）にかぶらない
        int kx = n.corePos.getX(), kz = n.corePos.getZ();
        if (overlaps(x0, z0, kx - 2, kz - 2, kx + 8, kz + 3)) return null;
        // ほかの家や空港、ほかの国の首都から離れている
        for (Nation o : mgr.all()) {
            if (!o.dimension.equals(n.dimension)) continue;
            if (o.id != n.id && Math.abs(o.corePos.getX() - cx) < 14 && Math.abs(o.corePos.getZ() - cz) < 14) return null;
            for (BlockPos h : o.houses) if (overlaps(x0, z0, h.getX() - 2, h.getZ() - 2, h.getX() + SIZE + 1, h.getZ() + SIZE + 1)) return null;
            BlockPos s = o.buildSite;
            if (s != null && overlaps(x0, z0, s.getX() - 2, s.getZ() - 2, s.getX() + SIZE + 1, s.getZ() + SIZE + 1)) return null;
            for (BlockPos a : o.airports) if (overlaps(x0, z0, a.getX() - 3, a.getZ() - 3, a.getX() + 3, a.getZ() + 3)) return null;
        }

        // 地面がだいたい平らで、水や溶岩がない
        int groundY = level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, cx, cz) - 1;
        for (int dx = 0; dx < SIZE; dx++) {
            for (int dz = 0; dz < SIZE; dz++) {
                int x = x0 + dx, z = z0 + dz;
                int y = level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, x, z) - 1;
                if (Math.abs(y - groundY) > 1) return null;
                BlockPos ground = new BlockPos(x, y, z);
                if (!level.getFluidState(ground).isEmpty()) return null;
                // 上に木やブロックがない（1ブロック高い地面は、大工がならすのでOK）
                for (int up = Math.max(1, y - groundY + 1); up <= 7; up++) {
                    BlockPos p = new BlockPos(x, groundY + up, z);
                    BlockState s = level.getBlockState(p);
                    if (!s.isAir() && !s.canBeReplaced()) return null;
                }
            }
        }
        return new BlockPos(x0, groundY, z0);
    }

    /** 家（x0,z0から5×5）が、四角形 [ax..bx]×[az..bz] にかぶるか */
    private static boolean overlaps(int x0, int z0, int ax, int az, int bx, int bz) {
        return x0 <= bx && x0 + SIZE - 1 >= ax && z0 <= bz && z0 + SIZE - 1 >= az;
    }

    /** 玄関が首都のほうを向くようにする */
    public static Direction facingToward(BlockPos origin, BlockPos core) {
        int dx = core.getX() - (origin.getX() + 2);
        int dz = core.getZ() - (origin.getZ() + 2);
        if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? Direction.EAST : Direction.WEST;
        return dz > 0 ? Direction.SOUTH : Direction.NORTH;
    }

    // ---------------------------------------------------------------- 建築の始まりと完成

    /** 新しい家の建築を始める。場所が見つからなければfalse */
    public static boolean startProject(ServerLevel level, Nation n, NationManager mgr, boolean pay) {
        if (n.buildSite != null) return false;
        BlockPos site = findSite(level, n, mgr);
        if (site == null) return false;
        if (pay) n.money -= HOUSE_COST;
        n.buildSite = site;
        n.buildFacing = facingToward(site, n.corePos);
        n.buildProgress = 0;
        mgr.setDirty();
        NationManager.broadcast(level.getServer(), Component.literal("🔨 ").withStyle(ChatFormatting.GOLD)
                .append(n.displayName())
                .append(Component.literal(" で新しい家の建築が始まりました！（"
                        + (site.getX() + 2) + ", " + site.getY() + ", " + (site.getZ() + 2) + "）")
                        .withStyle(ChatFormatting.GOLD)));
        return true;
    }

    /** 家が完成したとき */
    public static void finishProject(ServerLevel level, Nation n, NationManager mgr) {
        if (n.buildSite == null) return;
        n.houses.add(n.buildSite);
        n.buildSite = null;
        n.buildProgress = 0;
        mgr.setDirty();
        NationManager.broadcast(level.getServer(), Component.literal("🏠 ").withStyle(ChatFormatting.GREEN)
                .append(n.displayName())
                .append(Component.literal(" に新しい家が完成しました！ 家は " + n.houses.size()
                        + "軒、住める国民は " + n.maxPopulation() + "人になりました。")
                        .withStyle(ChatFormatting.GREEN)));
    }
}
