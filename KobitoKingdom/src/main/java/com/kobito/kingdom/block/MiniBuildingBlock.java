package com.kobito.kingdom.block;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.HorizontalDirectionalBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.EnumProperty;
import net.minecraft.world.level.block.state.properties.IntegerProperty;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;

/**
 * ミニチュアの建物の1ブロック分。
 * KIND（種類）と PART（下から何段目か）で見た目が決まり、COLOR（国の色）で屋根や飾りの色が変わる。
 */
public class MiniBuildingBlock extends HorizontalDirectionalBlock {
    public static final EnumProperty<MiniKind> KIND = EnumProperty.create("kind", MiniKind.class);
    public static final IntegerProperty PART = IntegerProperty.create("part", 0, 3);
    public static final IntegerProperty COLOR = IntegerProperty.create("color", 0, 15);
    /** 夜になって窓に明かりがついているか */
    public static final net.minecraft.world.level.block.state.properties.BooleanProperty LIT =
            net.minecraft.world.level.block.state.properties.BlockStateProperties.LIT;

    private static final VoxelShape HOUSE = Block.box(2, 0, 2, 14, 14, 14);
    private static final VoxelShape WIDE_FULL = Block.box(1, 0, 1, 15, 16, 15);
    private static final VoxelShape HOUSE2_LOW = Block.box(1, 0, 1, 15, 16, 15);
    private static final VoxelShape HOUSE2_TOP = Block.box(1, 0, 1, 15, 13, 15);
    private static final VoxelShape APT_TOP = Block.box(1, 0, 1, 15, 15, 15);
    private static final VoxelShape OFFICE_TOP = Block.box(1, 0, 1, 15, 16, 15);
    private static final VoxelShape TOWER_BASE = Shapes.or(Block.box(1, 0, 1, 15, 5, 15), Block.box(3, 5, 3, 13, 16, 13));
    private static final VoxelShape TOWER_MID = Block.box(3, 0, 3, 13, 16, 13);
    private static final VoxelShape TOWER_TOP = Block.box(2.5, 0, 2.5, 13.5, 14.5, 13.5);
    private static final VoxelShape MARKET = Block.box(0.5, 0, 0.5, 15.5, 8, 15.5);
    private static final VoxelShape WATCH_LOW = Block.box(4, 0, 4, 12, 16, 12);
    private static final VoxelShape WATCH_TOP = Block.box(3, 0, 3, 13, 9, 13);
    private static final VoxelShape SCHOOL_LOW = Block.box(1, 0, 3, 15, 16, 13);
    private static final VoxelShape SCHOOL_TOP = Block.box(1, 0, 3, 15, 15, 13);
    private static final VoxelShape HOSPITAL_LOW = Block.box(1, 0, 2, 15, 16, 14);
    private static final VoxelShape HOSPITAL_TOP = Block.box(0.6, 0, 1.6, 15.4, 13, 14.4);
    private static final VoxelShape CASTLE_LOW = Block.box(0, 0, 0, 16, 16, 16);
    private static final VoxelShape CASTLE_MID = Block.box(2.5, 0, 2.5, 13.5, 16, 13.5);
    private static final VoxelShape CASTLE_TOP = Block.box(3.5, 0, 3.5, 12.5, 10, 12.5);
    private static final VoxelShape FLAT = Block.box(0, 0, 0, 16, 4, 16);
    private static final VoxelShape STATION = Block.box(0, 0, 0, 16, 10, 16);
    private static final VoxelShape FACTORY_LOW = Block.box(0, 0, 0, 16, 16, 16);
    private static final VoxelShape FACTORY_TOP = Block.box(1, 0, 0, 15, 11, 10);

    public MiniBuildingBlock(Properties props) {
        super(props);
        registerDefaultState(stateDefinition.any().setValue(FACING, Direction.NORTH)
                .setValue(KIND, MiniKind.SMALL_HOUSE).setValue(PART, 0).setValue(COLOR, 14).setValue(LIT, false));
    }

    @Override
    protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> builder) {
        builder.add(FACING, KIND, PART, COLOR, LIT);
    }

    @Override
    public BlockState getStateForPlacement(BlockPlaceContext ctx) {
        return defaultBlockState().setValue(FACING, ctx.getHorizontalDirection().getOpposite());
    }

    @Override
    public VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext ctx) {
        int part = state.getValue(PART);
        return switch (state.getValue(KIND)) {
            case SMALL_HOUSE -> HOUSE;
            case TWO_STORY -> part == 0 ? HOUSE2_LOW : HOUSE2_TOP;
            case APARTMENT -> part == 0 ? WIDE_FULL : APT_TOP;
            case OFFICE -> part < 2 ? WIDE_FULL : OFFICE_TOP;
            case TOWER_MANSION -> part == 0 ? TOWER_BASE : part < 3 ? TOWER_MID : TOWER_TOP;
            case MARKET -> MARKET;
            case WATCH_TOWER -> part < 2 ? WATCH_LOW : WATCH_TOP;
            case SCHOOL -> part == 0 ? SCHOOL_LOW : SCHOOL_TOP;
            case HOSPITAL -> part == 0 ? HOSPITAL_LOW : HOSPITAL_TOP;
            case CASTLE -> part == 0 ? CASTLE_LOW : part == 1 ? CASTLE_MID : CASTLE_TOP;
            case PARK -> FLAT;
            case STATION -> STATION;
            case FACTORY -> part == 0 ? FACTORY_LOW : FACTORY_TOP;
        };
    }

    /** タワマンのてっぺんの赤いランプは光る。夜は窓の明かりで光る */
    public static int light(BlockState state) {
        if (state.getValue(LIT)) return 9;
        return state.getValue(KIND) == MiniKind.TOWER_MANSION && state.getValue(PART) == 3 ? 7 : 0;
    }

    /** 夜か（夕方6時半〜朝5時半ごろ） */
    public static boolean isNight(Level level) {
        if (level.dimensionType().hasFixedTime()) return false;
        long t = level.getDayTime() % 24000L;
        return t >= 12600 && t < 23300;
    }

    @Override
    public boolean isRandomlyTicking(BlockState state) {
        return true;
    }

    /** 夜になると、ひとつずつ窓に明かりがつき、朝になると消える */
    @Override
    @SuppressWarnings("deprecation")
    public void randomTick(BlockState state, net.minecraft.server.level.ServerLevel level, BlockPos pos, net.minecraft.util.RandomSource random) {
        boolean night = isNight(level);
        if (state.getValue(LIT) != night) level.setBlock(pos, state.setValue(LIT, night), 2);
    }

    /** 工場のえんとつから煙が出る */
    @Override
    public void animateTick(BlockState state, Level level, BlockPos pos, net.minecraft.util.RandomSource random) {
        if (state.getValue(KIND) != MiniKind.FACTORY || state.getValue(PART) != 1 || random.nextInt(3) != 0) return;
        double[] c = rotate(state.getValue(FACING), 3.0 / 16, 1.6 / 16);
        level.addParticle(net.minecraft.core.particles.ParticleTypes.SMOKE,
                pos.getX() + c[0], pos.getY() + 0.75, pos.getZ() + c[1], 0, 0.03, 0);
    }

    /** 北向きのモデルの中の場所 (x, z) を、向きに合わせて回す */
    public static double[] rotate(Direction facing, double x, double z) {
        return switch (facing) {
            case EAST -> new double[]{1 - z, x};
            case SOUTH -> new double[]{1 - x, 1 - z};
            case WEST -> new double[]{z, 1 - x};
            default -> new double[]{x, z};
        };
    }

    /** 同じ建物のブロック（下から上まで）の場所 */
    private java.util.List<BlockPos> wholeBuilding(net.minecraft.world.level.LevelAccessor level, BlockPos pos, BlockState state) {
        MiniKind kind = state.getValue(KIND);
        BlockPos bottom = pos.below(state.getValue(PART));
        java.util.List<BlockPos> out = new java.util.ArrayList<>();
        for (int i = 0; i < kind.height; i++) {
            BlockPos p = bottom.above(i);
            BlockState s = level.getBlockState(p);
            if (s.is(this) && s.getValue(KIND) == kind && s.getValue(PART) == i) out.add(p);
        }
        return out;
    }

    /** 1ブロックこわしたら、同じ建物の上と下もいっしょにくずれる。サバイバルなら家のアイテムが1つ出る */
    @Override
    public void playerWillDestroy(Level level, BlockPos pos, BlockState state, Player player) {
        if (!level.isClientSide) {
            for (BlockPos p : wholeBuilding(level, pos, state)) {
                if (!p.equals(pos)) level.destroyBlock(p, false);
            }
            if (!player.getAbilities().instabuild) {
                Block.popResource(level, pos, new net.minecraft.world.item.ItemStack(
                        com.kobito.kingdom.registry.ModItems.miniHouse(state.getValue(KIND))));
            }
        }
        super.playerWillDestroy(level, pos, state, player);
    }

    /** ミドルクリック（ブロック選択）で、その家のアイテムを取れる */
    @Override
    public net.minecraft.world.item.ItemStack getCloneItemStack(BlockGetter level, BlockPos pos, BlockState state) {
        return new net.minecraft.world.item.ItemStack(com.kobito.kingdom.registry.ModItems.miniHouse(state.getValue(KIND)));
    }

    /** 染料を持って右クリックすると、建物ぜんぶの屋根の色が変わる */
    @Override
    public net.minecraft.world.InteractionResult use(BlockState state, Level level, BlockPos pos, Player player,
                                                     net.minecraft.world.InteractionHand hand, net.minecraft.world.phys.BlockHitResult hit) {
        net.minecraft.world.item.ItemStack held = player.getItemInHand(hand);
        if (state.getValue(KIND) == MiniKind.FACTORY && !(held.getItem() instanceof net.minecraft.world.item.DyeItem)) {
            if (!level.isClientSide && hand == net.minecraft.world.InteractionHand.MAIN_HAND
                    && level instanceof net.minecraft.server.level.ServerLevel sl) {
                com.kobito.kingdom.nation.Factory.collect(sl, pos, player);
            }
            return net.minecraft.world.InteractionResult.sidedSuccess(level.isClientSide);
        }
        if (!(held.getItem() instanceof net.minecraft.world.item.DyeItem dye)) return net.minecraft.world.InteractionResult.PASS;
        int color = dye.getDyeColor().getId();
        if (state.getValue(COLOR) == color) return net.minecraft.world.InteractionResult.PASS;
        if (!level.isClientSide) {
            for (BlockPos p : wholeBuilding(level, pos, state)) {
                level.setBlock(p, level.getBlockState(p).setValue(COLOR, color), 3);
            }
            level.playSound(null, pos, net.minecraft.sounds.SoundEvents.DYE_USE, net.minecraft.sounds.SoundSource.BLOCKS, 1.0f, 1.0f);
            if (!player.getAbilities().instabuild) held.shrink(1);
        }
        return net.minecraft.world.InteractionResult.sidedSuccess(level.isClientSide);
    }
}
