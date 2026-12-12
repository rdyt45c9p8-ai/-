package com.kobito.kingdom.nation;

import com.kobito.kingdom.block.MiniBuildingBlock;
import com.kobito.kingdom.block.MiniKind;
import com.kobito.kingdom.registry.ModBlocks;

import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.item.DyeColor;
import net.minecraft.world.level.block.Block;
import net.minecraft.tags.BlockTags;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.DoorBlock;
import net.minecraft.world.level.block.LadderBlock;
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
 * 大工が建てる建物（家・市場・見張り塔・学校・病院・お城）の設計図と、建てる場所えらび。
 */
public final class HouseBuilder {
    /** 1つの国が建てられる家の数 */
    public static final int MAX_HOUSES = 12;
    /** 家の真ん中を置ける、首都からの距離 */
    public static final int MIN_DIST = 7, MAX_DIST = 26;

    private HouseBuilder() {
    }

    /** 設計図の1ブロック分 */
    public record Placement(BlockPos pos, BlockState state, boolean onlyIfEmpty) {
    }

    // ---------------------------------------------------------------- 次に何を建てるか

    /** 国の様子を見て、次に建てる建物を決める（もう建てるものがなければnull） */
    @Nullable
    public static BuildingType chooseNext(Nation n) {
        List<BuildingType> c = candidates(n);
        return c.isEmpty() ? null : c.get(0);
    }

    /** まだ建てられる建物を、建てたい順に並べたもの */
    public static List<BuildingType> candidates(Nation n) {
        List<BuildingType> list = new java.util.ArrayList<>();
        BuildingType first = chooseByPlan(n);
        if (first != null) list.add(first);
        for (BuildingType t : PLAN_ORDER) {
            if (!list.contains(t) && n.count(t) < t.max() && (t != BuildingType.STATION || n.rank >= 2)) list.add(t);
        }
        return list;
    }

    private static final BuildingType[] PLAN_ORDER = {
            BuildingType.HOUSE, BuildingType.MARKET, BuildingType.TOWER, BuildingType.SCHOOL,
            BuildingType.HOSPITAL, BuildingType.CASTLE, BuildingType.PARK, BuildingType.FACTORY, BuildingType.STATION
    };

    @Nullable
    private static BuildingType chooseByPlan(Nation n) {
        int houses = n.count(BuildingType.HOUSE);
        if (houses < 2) return BuildingType.HOUSE;
        if (!n.has(BuildingType.MARKET)) return BuildingType.MARKET;
        if (!n.has(BuildingType.TOWER)) return BuildingType.TOWER;
        if (houses < 4) return BuildingType.HOUSE;
        if (!n.has(BuildingType.SCHOOL)) return BuildingType.SCHOOL;
        if (!n.has(BuildingType.HOSPITAL)) return BuildingType.HOSPITAL;
        if (!n.has(BuildingType.PARK)) return BuildingType.PARK;
        if (!n.has(BuildingType.CASTLE)) return BuildingType.CASTLE;
        if (!n.has(BuildingType.FACTORY)) return BuildingType.FACTORY;
        if (n.rank >= 2 && !n.has(BuildingType.STATION)) return BuildingType.STATION;
        if (houses < 6) return BuildingType.HOUSE;
        if (n.count(BuildingType.MARKET) < 2) return BuildingType.MARKET;
        if (n.count(BuildingType.TOWER) < 3) return BuildingType.TOWER;
        if (houses < MAX_HOUSES) return BuildingType.HOUSE;
        return null;
    }

    // ---------------------------------------------------------------- 設計図

    /** 設計図を組み立てるための道具。家の中の座標（lz=0が玄関側）をワールドの座標にする */
    private static final class Plan {
        final List<Placement> list = new ArrayList<>();
        final BlockPos origin;
        final Direction facing;
        final int size;

        Plan(BlockPos origin, Direction facing, int size) {
            this.origin = origin;
            this.facing = facing;
            this.size = size;
        }

        BlockPos at(int lx, int y, int lz) {
            return localToWorld(origin, facing, size, lx, y, lz);
        }

        void set(int lx, int y, int lz, BlockState s) {
            list.add(new Placement(at(lx, y, lz), s, false));
        }

        boolean edge(int lx, int lz) {
            return lx == 0 || lz == 0 || lx == size - 1 || lz == size - 1;
        }

        boolean corner(int lx, int lz) {
            return (lx == 0 || lx == size - 1) && (lz == 0 || lz == size - 1);
        }

        /** 土台と床と、中の掃除 */
        void base(BlockState floor, BlockState rim, int clearTo) {
            // 低いところは土台をうめる（2段まで）
            for (int y = -2; y <= -1; y++)
                for (int lx = 0; lx < size; lx++)
                    for (int lz = 0; lz < size; lz++)
                        list.add(new Placement(at(lx, y, lz), Blocks.COBBLESTONE.defaultBlockState(), true));
            for (int lx = 0; lx < size; lx++)
                for (int lz = 0; lz < size; lz++)
                    set(lx, 0, lz, edge(lx, lz) ? rim : floor);
            // 建物の中と外まわりの木・土・草などを片づける（壁はあとで置く）
            for (int y = 1; y <= clearTo; y++)
                for (int lx = 0; lx < size; lx++)
                    for (int lz = 0; lz < size; lz++)
                        set(lx, y, lz, Blocks.AIR.defaultBlockState());
        }

        /** 玄関のドア（lz=0の真ん中） */
        void door(BlockState doorBlock) {
            int mid = size / 2;
            BlockState d = doorBlock.setValue(DoorBlock.FACING, facing.getOpposite());
            set(mid, 1, 0, d.setValue(DoorBlock.HALF, DoubleBlockHalf.LOWER));
            set(mid, 2, 0, d.setValue(DoorBlock.HALF, DoubleBlockHalf.UPPER));
        }

        /** 壁（ドアのところはあける。window がtrueのところはガラス） */
        void walls(int fromY, int toY, BlockState wall, BlockState cornerBlock, WindowRule window) {
            int mid = size / 2;
            for (int y = fromY; y <= toY; y++) {
                for (int lx = 0; lx < size; lx++) {
                    for (int lz = 0; lz < size; lz++) {
                        if (!edge(lx, lz)) continue;
                        if (corner(lx, lz)) set(lx, y, lz, cornerBlock);
                        else if (lx == mid && lz == 0 && y <= 2) set(lx, y, lz, Blocks.AIR.defaultBlockState());
                        else if (window.isWindow(lx, y, lz)) set(lx, y, lz, Blocks.GLASS.defaultBlockState());
                        else set(lx, y, lz, wall);
                    }
                }
            }
        }

        /** ピラミッドの屋根 */
        void pyramidRoof(int y, BlockState roof) {
            for (int ring = 0; ring <= size / 2; ring++) {
                for (int lx = ring; lx < size - ring; lx++)
                    for (int lz = ring; lz < size - ring; lz++)
                        set(lx, y + ring, lz, roof);
            }
        }
    }

    /** 建物の中の座標（lz=0が玄関側）を、ワールドの座標にする */
    public static BlockPos localToWorld(BlockPos origin, Direction facing, int size, int lx, int y, int lz) {
        int m = size - 1;
        int x, z;
        switch (facing) {
            case SOUTH -> { x = m - lx; z = m - lz; }
            case WEST -> { x = lz; z = m - lx; }
            case EAST -> { x = m - lz; z = lx; }
            default -> { x = lx; z = lz; } // NORTH
        }
        return origin.offset(x, y, z);
    }

    interface WindowRule {
        boolean isWindow(int lx, int y, int lz);
    }

    /** 設計図をつくる。origin は建物の北西の角の床 */
    public static List<Placement> blueprint(BuildingType type, int variant, BlockPos origin, Direction facing, int nationColor) {
        Plan p = new Plan(origin, facing, Nation.sizeOf(type, variant));
        BlockState wool = woolFor(nationColor);
        if (variant >= 0) {
            miniHouse(p, MiniKind.byId(variant), dyeFor(nationColor));
            return p.list;
        }
        switch (type) {
            case MARKET -> market(p, wool);
            case TOWER -> tower(p, wool);
            case SCHOOL -> school(p, wool);
            case HOSPITAL -> hospital(p);
            case CASTLE -> castle(p, wool);
            default -> house(p, wool);
        }
        return p.list;
    }

    /** ミニチュアの家：3×3の土地（芝生と小道）の真ん中に、1〜4ブロックの建物を積む */
    private static void miniHouse(Plan p, MiniKind kind, DyeColor dye) {
        for (int y = -2; y <= -1; y++)
            for (int lx = 0; lx < 3; lx++)
                for (int lz = 0; lz < 3; lz++)
                    p.list.add(new Placement(p.at(lx, y, lz), Blocks.DIRT.defaultBlockState(), true));
        boolean city = kind == MiniKind.OFFICE || kind == MiniKind.TOWER_MANSION;
        boolean civic = !kind.isHome();
        for (int lx = 0; lx < 3; lx++)
            for (int lz = 0; lz < 3; lz++) {
                BlockState ground = city ? Blocks.SMOOTH_STONE.defaultBlockState() : Blocks.GRASS_BLOCK.defaultBlockState();
                if (lx == 1 && lz == 0) ground = city ? Blocks.POLISHED_ANDESITE.defaultBlockState() : Blocks.DIRT_PATH.defaultBlockState();
                if (civic) ground = (lx == 1 || lz == 0) ? Blocks.POLISHED_ANDESITE.defaultBlockState() : Blocks.GRASS_BLOCK.defaultBlockState();
                p.set(lx, 0, lz, ground);
            }
        for (int y = 1; y <= kind.height + 1; y++)
            for (int lx = 0; lx < 3; lx++)
                for (int lz = 0; lz < 3; lz++)
                    p.set(lx, y, lz, Blocks.AIR.defaultBlockState());
        for (int i = 0; i < kind.height; i++) {
            p.set(1, 1 + i, 1, ModBlocks.MINI_BUILDING.get().defaultBlockState()
                    .setValue(MiniBuildingBlock.FACING, p.facing)
                    .setValue(MiniBuildingBlock.KIND, kind)
                    .setValue(MiniBuildingBlock.PART, i)
                    .setValue(MiniBuildingBlock.COLOR, dye.getId()));
        }
        // ジオラマの飾り：ミニチュアの木、街灯、花だん、ベンチ
        int seed = Math.floorMod(p.origin.hashCode(), 4);
        Direction f = p.facing;
        java.util.function.Function<com.kobito.kingdom.block.DecorKind, BlockState> d =
                k -> com.kobito.kingdom.block.MiniDecorBlock.of(k, f);
        com.kobito.kingdom.block.DecorKind[] trees = {com.kobito.kingdom.block.DecorKind.TREE,
                com.kobito.kingdom.block.DecorKind.SAKURA, com.kobito.kingdom.block.DecorKind.PINE, com.kobito.kingdom.block.DecorKind.TREE};
        if (civic) {
            p.set(0, 1, 0, d.apply(com.kobito.kingdom.block.DecorKind.STREET_LAMP));
            p.set(2, 1, 0, d.apply(com.kobito.kingdom.block.DecorKind.STREET_LAMP));
            p.set(0, 1, 2, d.apply(trees[seed]));
            p.set(2, 1, 2, d.apply(kind == MiniKind.PARK ? com.kobito.kingdom.block.DecorKind.FOUNTAIN
                    : com.kobito.kingdom.block.DecorKind.FLOWERBED));
            if (kind == MiniKind.PARK) {
                p.set(0, 1, 1, d.apply(com.kobito.kingdom.block.DecorKind.SAKURA));
                p.set(2, 1, 1, d.apply(com.kobito.kingdom.block.DecorKind.BENCH));
            }
        } else if (city) {
            p.set(seed % 2 == 0 ? 0 : 2, 1, 0, d.apply(com.kobito.kingdom.block.DecorKind.STREET_LAMP));
            p.set(seed % 2 == 0 ? 2 : 0, 1, 2, d.apply(com.kobito.kingdom.block.DecorKind.HEDGE));
            p.set(seed % 2 == 0 ? 0 : 2, 1, 2, d.apply(trees[seed]));
        } else {
            p.set(seed % 2 == 0 ? 0 : 2, 1, 2, d.apply(trees[seed]));
            p.set(seed % 2 == 0 ? 2 : 0, 1, 0, d.apply(seed % 3 == 0 ? com.kobito.kingdom.block.DecorKind.BENCH
                    : com.kobito.kingdom.block.DecorKind.FLOWERBED));
            p.set(seed % 2 == 0 ? 2 : 0, 1, 2, d.apply(com.kobito.kingdom.block.DecorKind.HEDGE));
        }
    }

    /** 国の色にいちばん近い染料の色 */
    public static DyeColor dyeFor(int color) {
        DyeColor best = DyeColor.WHITE;
        double bestD = Double.MAX_VALUE;
        int r = (color >> 16) & 255, g = (color >> 8) & 255, b = color & 255;
        for (DyeColor d : DyeColor.values()) {
            float[] c = d.getTextureDiffuseColors();
            double dr = c[0] * 255 - r, dg = c[1] * 255 - g, db = c[2] * 255 - b;
            double dist = dr * dr + dg * dg + db * db;
            if (dist < bestD) {
                bestD = dist;
                best = d;
            }
        }
        return best;
    }

    // ---------------------------------------------------------------- ミニチュアの家の種類とお金

    private static final MiniKind[] FIRST_HOMES = {
            MiniKind.SMALL_HOUSE, MiniKind.TWO_STORY, MiniKind.APARTMENT, MiniKind.OFFICE, MiniKind.TOWER_MANSION
    };

    /** 次に建てる家の種類。最初の5軒は 一軒家→戸建て→マンション→ビル→タワマン、そのあとは国のランクに合わせて選ぶ */
    public static MiniKind nextHomeKind(Nation n) {
        int homes = 0;
        for (Nation.Building b : n.buildings) if (b.miniKind() != null) homes++;
        if (homes < FIRST_HOMES.length) return FIRST_HOMES[homes];
        int[] w = {3, 3, 2 + n.rank, 1 + n.rank, n.rank};
        int total = 0;
        for (int v : w) total += v;
        int pick = new java.util.Random(n.id * 7919L + homes * 31L).nextInt(total);
        for (int i = 0; i < w.length; i++) {
            pick -= w[i];
            if (pick < 0) return MiniKind.byId(i);
        }
        return MiniKind.SMALL_HOUSE;
    }

    /** その建物を建てるのにかかるお金（家は種類で変わる） */
    public static int costOf(Nation n, BuildingType type) {
        return type == BuildingType.HOUSE ? nextHomeKind(n).cost : type.cost;
    }

    /** その建物の名前（家なら一軒家・タワマンなど） */
    public static String labelOf(Nation n, BuildingType type) {
        return type == BuildingType.HOUSE ? nextHomeKind(n).label : type.label;
    }

    private static BlockState log(Block b) {
        return b.defaultBlockState().setValue(RotatedPillarBlock.AXIS, Direction.Axis.Y);
    }

    /** 家：木の壁、ガラスの窓、ドア、国の色のピラミッド屋根 */
    private static void house(Plan p, BlockState wool) {
        p.base(Blocks.SPRUCE_PLANKS.defaultBlockState(), Blocks.COBBLESTONE.defaultBlockState(), 3);
        p.walls(1, 3, Blocks.OAK_PLANKS.defaultBlockState(), log(Blocks.OAK_LOG),
                (lx, y, lz) -> y == 2 && ((lz == 2 && (lx == 0 || lx == 4)) || (lx == 2 && lz == 4)));
        p.door(Blocks.OAK_DOOR.defaultBlockState());
        p.pyramidRoof(4, wool);
        p.set(2, 3, 2, Blocks.LANTERN.defaultBlockState().setValue(LanternBlock.HANGING, true));
        p.set(3, 1, 3, Blocks.CRAFTING_TABLE.defaultBlockState());
        p.set(1, 1, 3, Blocks.CHEST.defaultBlockState());
    }

    /** 市場：柱と、しま模様の屋根と、品物のならんだ台 */
    private static void market(Plan p, BlockState wool) {
        p.base(Blocks.SPRUCE_PLANKS.defaultBlockState(), Blocks.SMOOTH_STONE.defaultBlockState(), 3);
        for (int y = 1; y <= 3; y++) {
            for (int lx = 0; lx < 5; lx++) {
                for (int lz = 0; lz < 5; lz++) {
                    if (!p.edge(lx, lz)) continue;
                    p.set(lx, y, lz, p.corner(lx, lz) ? log(Blocks.SPRUCE_LOG) : Blocks.AIR.defaultBlockState());
                }
            }
        }
        for (int lx = 0; lx < 5; lx++)
            for (int lz = 0; lz < 5; lz++)
                p.set(lx, 4, lz, lx % 2 == 0 ? wool : Blocks.WHITE_WOOL.defaultBlockState());
        for (int lx = 1; lx <= 3; lx++) p.set(lx, 1, 3, Blocks.BARREL.defaultBlockState());
        p.set(1, 2, 3, Blocks.MELON.defaultBlockState());
        p.set(2, 2, 3, Blocks.HAY_BLOCK.defaultBlockState());
        p.set(3, 2, 3, Blocks.PUMPKIN.defaultBlockState());
        p.set(2, 3, 2, Blocks.LANTERN.defaultBlockState().setValue(LanternBlock.HANGING, true));
    }

    /** 見張り塔：石の塔。中にはしご、てっぺんに見張り台と国旗 */
    private static void tower(Plan p, BlockState wool) {
        p.base(Blocks.STONE_BRICKS.defaultBlockState(), Blocks.STONE_BRICKS.defaultBlockState(), 9);
        BlockState bricks = Blocks.STONE_BRICKS.defaultBlockState();
        for (int y = 1; y <= 8; y++) {
            for (int lx = 0; lx < 3; lx++) {
                for (int lz = 0; lz < 3; lz++) {
                    if (!p.edge(lx, lz)) continue;
                    boolean doorway = lx == 1 && lz == 0 && y <= 2;
                    boolean slit = !p.corner(lx, lz) && (y == 4 || y == 7) && !(lx == 1 && lz == 2);
                    p.set(lx, y, lz, doorway || slit ? Blocks.AIR.defaultBlockState() : bricks);
                }
            }
        }
        p.door(Blocks.SPRUCE_DOOR.defaultBlockState());
        for (int y = 1; y <= 9; y++) {
            p.set(1, y, 1, Blocks.LADDER.defaultBlockState().setValue(LadderBlock.FACING, p.facing));
        }
        for (int lx = 0; lx < 3; lx++)
            for (int lz = 0; lz < 3; lz++)
                if (!(lx == 1 && lz == 1)) p.set(lx, 9, lz, bricks);
        p.set(0, 10, 0, Blocks.STONE_BRICK_WALL.defaultBlockState());
        p.set(2, 10, 0, Blocks.STONE_BRICK_WALL.defaultBlockState());
        p.set(0, 10, 2, Blocks.STONE_BRICK_WALL.defaultBlockState());
        p.set(2, 10, 2, Blocks.OAK_FENCE.defaultBlockState());
        p.set(2, 11, 2, wool);
        p.set(0, 11, 0, Blocks.LANTERN.defaultBlockState());
    }

    /** 学校：白いかべ、本棚、黒板のかわりの書見台、屋根の上の鐘 */
    private static void school(Plan p, BlockState wool) {
        p.base(Blocks.OAK_PLANKS.defaultBlockState(), Blocks.STONE_BRICKS.defaultBlockState(), 4);
        p.walls(1, 4, Blocks.WHITE_CONCRETE.defaultBlockState(), log(Blocks.BIRCH_LOG),
                (lx, y, lz) -> (y == 2 || y == 3) && (((lx == 0 || lx == 6) && (lz == 2 || lz == 4))
                        || (lz == 6 && (lx == 2 || lx == 4)) || (lz == 0 && (lx == 1 || lx == 5))));
        p.door(Blocks.BIRCH_DOOR.defaultBlockState());
        p.pyramidRoof(5, wool);
        p.set(3, 9, 3, Blocks.BELL.defaultBlockState());
        for (int lx = 1; lx <= 5; lx++) {
            p.set(lx, 1, 5, Blocks.BOOKSHELF.defaultBlockState());
            p.set(lx, 2, 5, Blocks.BOOKSHELF.defaultBlockState());
        }
        p.set(3, 1, 4, Blocks.LECTERN.defaultBlockState());
        for (int lx = 1; lx <= 5; lx += 2) p.set(lx, 1, 2, Blocks.OAK_SLAB.defaultBlockState());
        p.set(3, 4, 3, Blocks.LANTERN.defaultBlockState().setValue(LanternBlock.HANGING, true));
    }

    /** 病院：白い建物。屋根と玄関の上に赤十字 */
    private static void hospital(Plan p) {
        BlockState white = Blocks.WHITE_CONCRETE.defaultBlockState();
        BlockState red = Blocks.RED_CONCRETE.defaultBlockState();
        p.base(Blocks.SMOOTH_QUARTZ.defaultBlockState(), white, 3);
        p.walls(1, 3, white, white,
                (lx, y, lz) -> y == 2 && ((lz == 2 && (lx == 0 || lx == 4)) || (lx == 2 && lz == 4)));
        p.door(Blocks.BIRCH_DOOR.defaultBlockState());
        p.set(2, 3, 0, red);
        for (int lx = 0; lx < 5; lx++)
            for (int lz = 0; lz < 5; lz++)
                p.set(lx, 4, lz, (lx == 2 && lz >= 1 && lz <= 3) || (lz == 2 && lx >= 1 && lx <= 3) ? red : white);
        p.set(1, 1, 3, Blocks.BREWING_STAND.defaultBlockState());
        p.set(3, 1, 3, Blocks.CAULDRON.defaultBlockState());
        p.set(1, 1, 1, Blocks.WHITE_CARPET.defaultBlockState());
        p.set(3, 1, 1, Blocks.WHITE_CARPET.defaultBlockState());
        p.set(2, 3, 2, Blocks.LANTERN.defaultBlockState().setValue(LanternBlock.HANGING, true));
    }

    /** お城：石の城壁、四すみの塔、赤いじゅうたん、金の玉座、国旗 */
    private static void castle(Plan p, BlockState wool) {
        BlockState bricks = Blocks.STONE_BRICKS.defaultBlockState();
        p.base(Blocks.POLISHED_ANDESITE.defaultBlockState(), bricks, 6);
        p.walls(1, 5, bricks, bricks,
                (lx, y, lz) -> y == 3 && ((lz == 3 && (lx == 0 || lx == 6)) || (lx == 3 && lz == 6)));
        p.door(Blocks.DARK_OAK_DOOR.defaultBlockState());
        p.set(3, 3, 0, Blocks.CHISELED_STONE_BRICKS.defaultBlockState());
        for (int lx = 0; lx < 7; lx++) {
            for (int lz = 0; lz < 7; lz++) {
                if (!p.edge(lx, lz)) continue;
                if (p.corner(lx, lz)) {
                    p.set(lx, 6, lz, bricks);
                    p.set(lx, 7, lz, bricks);
                    p.set(lx, 8, lz, Blocks.OAK_FENCE.defaultBlockState());
                    p.set(lx, 9, lz, wool);
                } else if ((lx + lz) % 2 == 0) {
                    p.set(lx, 6, lz, bricks);
                }
            }
        }
        for (int lz = 1; lz <= 4; lz++) p.set(3, 1, lz, Blocks.RED_CARPET.defaultBlockState());
        p.set(3, 1, 5, Blocks.GOLD_BLOCK.defaultBlockState());
        p.set(3, 2, 5, Blocks.RED_CARPET.defaultBlockState());
        p.set(1, 1, 1, Blocks.LANTERN.defaultBlockState());
        p.set(5, 1, 1, Blocks.LANTERN.defaultBlockState());
        p.set(1, 1, 5, Blocks.LANTERN.defaultBlockState());
        p.set(5, 1, 5, Blocks.LANTERN.defaultBlockState());
    }

    /** 国の色にいちばん近い色の羊毛 */
    public static BlockState woolFor(int color) {
        Block block = ForgeRegistries.BLOCKS.getValue(new ResourceLocation("minecraft", dyeFor(color).getName() + "_wool"));
        return (block == null ? Blocks.WHITE_WOOL : block).defaultBlockState();
    }


    // ---------------------------------------------------------------- 場所えらび

    /** 首都のまわりで、建物を建てられる場所をさがす（近いところから順に全部しらべる） */
    @Nullable
    public static BlockPos findSite(ServerLevel level, Nation n, NationManager mgr, BuildingType type) {
        MiniKind k = type == BuildingType.HOUSE ? nextHomeKind(n) : MiniKind.of(type);
        return findSite(level, n, mgr, type, k.height + 1);
    }

    @Nullable
    private static BlockPos findSite(ServerLevel level, Nation n, NationManager mgr, BuildingType type, int height) {
        RandomSource r = level.getRandom();
        List<int[]> candidates = new ArrayList<>();
        // 領地を決めた国は、領地の中（首都から80ブロックまで）に建てる
        int reach = n.territorySet ? 80 : MAX_DIST;
        int kx = n.corePos.getX(), kz = n.corePos.getZ();
        for (int dx = -reach; dx <= reach; dx++) {
            for (int dz = -reach; dz <= reach; dz++) {
                double d = Math.sqrt(dx * dx + dz * dz);
                if (d < MIN_DIST || d > reach) continue;
                if (n.territorySet && !(n.inTerritory(kx + dx - 1, kz + dz - 1) && n.inTerritory(kx + dx + 1, kz + dz + 1))) continue;
                // 近い順。同じくらいの距離なら、ばらばらの向きに建つようにする
                candidates.add(new int[]{dx, dz, (int) (d / 3) * 1000 + r.nextInt(1000)});
            }
        }
        candidates.sort((a, b) -> Integer.compare(a[2], b[2]));
        // 建てられる場所を近い順に少し集めて、首都と高さが近い（歩いて行きやすい）場所をえらぶ
        // まず平らな空き地をさがし、なければ木を切ったり、でこぼこ（2段まで）をならしたりして建てる
        for (boolean relaxed : new boolean[]{false, true}) {
            BlockPos best = null;
            double bestScore = Double.MAX_VALUE;
            int found = 0;
            for (int[] c : candidates) {
                BlockPos origin = checkSite(level, n, mgr, 3, height,
                        n.corePos.getX() + c[0], n.corePos.getZ() + c[1], relaxed);
                if (origin == null) continue;
                double score = Math.abs(origin.getY() - n.corePos.getY()) * 3 + Math.sqrt(c[0] * c[0] + c[1] * c[1]);
                if (score < bestScore) {
                    bestScore = score;
                    best = origin;
                }
                if (++found >= 40) break;
            }
            if (best != null) return best;
        }
        return null;
    }

    /** 木・草・土・石など、大工が片づけてもいい自然のブロックか */
    private static boolean natural(BlockState s) {
        return s.isAir() || s.canBeReplaced() || s.is(BlockTags.LOGS) || s.is(BlockTags.LEAVES)
                || s.is(BlockTags.DIRT) || s.is(BlockTags.SAND) || s.is(BlockTags.BASE_STONE_OVERWORLD)
                || s.is(BlockTags.SNOW) || s.is(Blocks.GRAVEL) || s.is(Blocks.CLAY) || s.is(BlockTags.FLOWERS)
                || s.is(BlockTags.SAPLINGS) || s.is(Blocks.SUGAR_CANE) || s.is(Blocks.PUMPKIN) || s.is(Blocks.MELON)
                || s.is(Blocks.BAMBOO) || s.is(Blocks.CACTUS) || s.is(Blocks.MOSS_BLOCK) || s.is(Blocks.MUD);
    }

    /** 木の幹や葉っぱをのぞいた、本当の地面の高さ */
    private static int groundAt(ServerLevel level, int x, int z) {
        int y = level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, x, z) - 1;
        int min = level.getMinBuildHeight();
        while (y > min) {
            BlockState s = level.getBlockState(new BlockPos(x, y, z));
            if (s.is(BlockTags.LOGS) || s.is(BlockTags.LEAVES) || (s.canBeReplaced() && s.getFluidState().isEmpty())
                    || s.isAir() || s.is(Blocks.BAMBOO) || s.is(Blocks.CACTUS) || s.is(Blocks.SUGAR_CANE)) {
                y--;
            } else break;
        }
        return y;
    }

    @Nullable
    private static BlockPos checkSite(ServerLevel level, Nation n, NationManager mgr, int size, int height, int cx, int cz,
                                      boolean relaxed) {
        int x0 = cx - size / 2, z0 = cz - size / 2;
        int x1 = x0 + size - 1, z1 = z0 + size - 1;
        if (!level.isLoaded(new BlockPos(x0, 0, z0)) || !level.isLoaded(new BlockPos(x1, 0, z1))) return null;

        // 首都と畑（首都の東側 x+3〜+7, z-2〜+2）にかぶらない
        int kx = n.corePos.getX(), kz = n.corePos.getZ();
        // ほかの国が決めた領地には建てない
        for (Nation o : mgr.all()) {
            if (o.id != n.id && o.territorySet && o.dimension.equals(n.dimension)
                    && overlaps(x0, z0, x1, z1, o.terrMinX, o.terrMinZ, o.terrMaxX, o.terrMaxZ)) return null;
        }
        if (overlaps(x0, z0, x1, z1, kx - 2, kz - 2, kx + 8, kz + 3)) return null;
        // ほかの建物や空港・基地・港、ほかの国の首都から離れている
        for (Nation o : mgr.all()) {
            if (!o.dimension.equals(n.dimension)) continue;
            if (o.id != n.id && Math.abs(o.corePos.getX() - cx) < 14 && Math.abs(o.corePos.getZ() - cz) < 14) return null;
            for (Nation.Building b : o.buildings) {
                int s = b.size();
                if (overlaps(x0, z0, x1, z1, b.origin().getX() - 2, b.origin().getZ() - 2,
                        b.origin().getX() + s + 1, b.origin().getZ() + s + 1)) return null;
            }
            BlockPos s = o.buildSite;
            int ss = o.buildSize();
            if (s != null && overlaps(x0, z0, x1, z1, s.getX() - 2, s.getZ() - 2, s.getX() + ss + 1, s.getZ() + ss + 1)) return null;
            List<BlockPos> facilities = new ArrayList<>(o.airports);
            facilities.addAll(o.bases);
            facilities.addAll(o.harbors);
            for (BlockPos a : facilities) if (overlaps(x0, z0, x1, z1, a.getX() - 3, a.getZ() - 3, a.getX() + 3, a.getZ() + 3)) return null;
        }

        // 地面がだいたい平らで、水や溶岩がない
        int groundY = relaxed ? groundAt(level, cx, cz) : level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, cx, cz) - 1;
        int step = relaxed ? 2 : 1;
        for (int dx = 0; dx < size; dx++) {
            for (int dz = 0; dz < size; dz++) {
                int x = x0 + dx, z = z0 + dz;
                int y = relaxed ? groundAt(level, x, z) : level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, x, z) - 1;
                if (Math.abs(y - groundY) > step) return null;
                if (!level.getFluidState(new BlockPos(x, y, z)).isEmpty()) return null;
                if (relaxed) {
                    // 木・土・草などは大工が片づける。人がつくったブロックがあるところはさける
                    for (int up = 1; up <= height; up++) {
                        BlockState s = level.getBlockState(new BlockPos(x, groundY + up, z));
                        if (!natural(s) || !s.getFluidState().isEmpty()) return null;
                    }
                    if (y < groundY && !level.getFluidState(new BlockPos(x, groundY, z)).isEmpty()) return null;
                } else {
                    // 上に木やブロックがない（1ブロック高い地面は、大工がならすのでOK）
                    for (int up = Math.max(1, y - groundY + 1); up <= height; up++) {
                        BlockState s = level.getBlockState(new BlockPos(x, groundY + up, z));
                        if (!s.isAir() && !s.canBeReplaced()) return null;
                    }
                }
            }
        }
        return new BlockPos(x0, groundY, z0);
    }

    /** 四角形 [x0..x1]×[z0..z1] が、四角形 [ax..bx]×[az..bz] にかぶるか */
    private static boolean overlaps(int x0, int z0, int x1, int z1, int ax, int az, int bx, int bz) {
        return x0 <= bx && x1 >= ax && z0 <= bz && z1 >= az;
    }

    /** 玄関が首都のほうを向くようにする */
    public static Direction facingToward(BlockPos origin, int size, BlockPos core) {
        int dx = core.getX() - (origin.getX() + size / 2);
        int dz = core.getZ() - (origin.getZ() + size / 2);
        if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? Direction.EAST : Direction.WEST;
        return dz > 0 ? Direction.SOUTH : Direction.NORTH;
    }

    // ---------------------------------------------------------------- 建築の始まりと完成

    /** 新しい建物の建築を始める。場所が見つからなければfalse */
    public static boolean startProject(ServerLevel level, Nation n, NationManager mgr, BuildingType type, boolean pay) {
        return startProject(level, n, mgr, type, null, pay);
    }

    /** kind をきめると、その種類の家を建てる（nullならおまかせ） */
    public static boolean startProject(ServerLevel level, Nation n, NationManager mgr, BuildingType type,
                                       @Nullable MiniKind kind, boolean pay) {
        if (n.buildSite != null) return false;
        if (type == BuildingType.HOUSE && kind == null) kind = nextHomeKind(n);
        if (type != BuildingType.HOUSE) kind = MiniKind.of(type);
        BlockPos site = findSite(level, n, mgr, type, kind.height + 1);
        if (site == null) return false;
        begin(level, n, mgr, type, kind, site, pay);
        return true;
    }

    /**
     * 建築の設計図：(cx, cz) を真ん中にして、kind の建物を建て始める。
     * うまくいったらnull、だめならその理由
     */
    @Nullable
    public static String startProjectAt(ServerLevel level, Nation n, NationManager mgr, MiniKind kind, int cx, int cz, boolean pay) {
        BuildingType type = kind.buildingType();
        if (n.buildSite != null) return "いま" + n.buildLabel() + "を建築中です。できあがってから次を建てられます。";
        if (n.count(type) >= type.max()) return type.label + "はもういっぱいです（" + type.max() + "つまで）。";
        if (pay && n.money < kind.cost) return "お金が足りません（" + kind.label + "は" + kind.cost + "コイン、いま" + n.money + "コイン）。";
        if (!n.inTerritory(cx - 1, cz - 1) || !n.inTerritory(cx + 1, cz + 1)) return "領地の外には建てられません。";
        BlockPos site = checkSite(level, n, mgr, 3, kind.height + 1, cx, cz, true);
        if (site == null) return "ここには建てられません（3×3の土地で、でこぼこが2段まで、水や建物・首都・畑・ほかの国の領地とかさならないこと）。";
        begin(level, n, mgr, type, kind, site, pay);
        return null;
    }

    private static void begin(ServerLevel level, Nation n, NationManager mgr, BuildingType type, MiniKind kind, BlockPos site, boolean pay) {
        if (pay) n.money -= kind.cost;
        n.buildVariant = kind.ordinal();
        n.buildSite = site;
        n.buildType = type;
        n.buildFacing = facingToward(site, 3, n.corePos);
        n.buildProgress = 0;
        mgr.setDirty();
        int c = 1;
        NationManager.broadcast(level.getServer(), Component.literal("🔨 ").withStyle(ChatFormatting.GOLD)
                .append(n.displayName())
                .append(Component.literal(" で" + n.buildLabel() + "の建築が始まりました！（"
                        + (site.getX() + c) + ", " + site.getY() + ", " + (site.getZ() + c) + "）")
                        .withStyle(ChatFormatting.GOLD)));
    }

    /** 建物が完成したとき */
    public static void finishProject(ServerLevel level, Nation n, NationManager mgr) {
        if (n.buildSite == null) return;
        BuildingType type = n.buildType;
        Nation.Building built = new Nation.Building(type, n.buildSite, n.buildFacing, n.buildVariant);
        String label = n.buildLabel();
        n.buildings.add(built);
        n.buildVariant = -1;
        n.buildSite = null;
        n.buildProgress = 0;
        mgr.setDirty();
        String effect = switch (type) {
            case HOUSE -> built.capacity() + "人が住めます。住める国民は " + n.maxPopulation() + "人になりました。";
            case MARKET -> "税金がふえて、商人がやってきます。";
            case TOWER -> "てっぺんから敵やモンスターを見張ります。";
            case SCHOOL -> "国民を集めるのに必要な食料がへりました。";
            case HOSPITAL -> "医者がやってきて、ケガが早く治るようになります。";
            case CASTLE -> "首都HPが" + n.maxCapitalHp() + "になりました！ 大統領はお城でくらします。";
            case PARK -> "国民がのんびりできる公園です。ほかの国と仲よくなりやすくなります。";
            case STATION -> "線路（レール）をつなげると、電車が走ります。";
            case FACTORY -> "資源とお金を作ります。王様は工場を右クリックすると資源を受け取れます。";
        };
        String icon = built.mini() != null ? built.mini().icon : type.icon;
        n.log(level, label + "が完成しました");
        NationManager.broadcast(level.getServer(), Component.literal(icon + " ").withStyle(ChatFormatting.GREEN)
                .append(n.displayName())
                .append(Component.literal(" に" + label + "が完成しました！ " + effect).withStyle(ChatFormatting.GREEN)));
    }
}
