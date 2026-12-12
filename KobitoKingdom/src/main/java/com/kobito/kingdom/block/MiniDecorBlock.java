package com.kobito.kingdom.block;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.LevelReader;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.HorizontalDirectionalBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.BooleanProperty;
import net.minecraft.world.level.block.state.properties.EnumProperty;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;

/** ジオラマの飾り：ミニチュアの木・街灯・ベンチなど。通りぬけられる。街灯は夜に光る */
public class MiniDecorBlock extends HorizontalDirectionalBlock {
    public static final EnumProperty<DecorKind> DECOR = EnumProperty.create("decor", DecorKind.class);
    public static final BooleanProperty LIT = BlockStateProperties.LIT;

    private static final VoxelShape TALL = Block.box(3, 0, 3, 13, 13, 13);
    private static final VoxelShape LAMP = Block.box(6, 0, 4, 10, 12, 10);
    private static final VoxelShape LOW = Block.box(2, 0, 2, 14, 6, 14);
    private static final VoxelShape HEDGE = Block.box(1, 0, 4, 15, 6, 12);

    public MiniDecorBlock(Properties props) {
        super(props);
        registerDefaultState(stateDefinition.any().setValue(FACING, Direction.NORTH).setValue(DECOR, DecorKind.TREE).setValue(LIT, false));
    }

    @Override
    protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> builder) {
        builder.add(FACING, DECOR, LIT);
    }

    @Override
    public BlockState getStateForPlacement(BlockPlaceContext ctx) {
        return defaultBlockState().setValue(FACING, ctx.getHorizontalDirection().getOpposite());
    }

    @Override
    @SuppressWarnings("deprecation")
    public VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext ctx) {
        return switch (state.getValue(DECOR)) {
            case STREET_LAMP -> LAMP;
            case BENCH, FLOWERBED, FOUNTAIN -> LOW;
            case HEDGE -> HEDGE;
            default -> TALL;
        };
    }

    @Override
    @SuppressWarnings("deprecation")
    public VoxelShape getCollisionShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext ctx) {
        return Shapes.empty();
    }

    @Override
    @SuppressWarnings("deprecation")
    public boolean canSurvive(BlockState state, LevelReader level, BlockPos pos) {
        return level.getBlockState(pos.below()).isFaceSturdy(level, pos.below(), Direction.UP);
    }

    @Override
    @SuppressWarnings("deprecation")
    public BlockState updateShape(BlockState state, Direction dir, BlockState other, net.minecraft.world.level.LevelAccessor level,
                                  BlockPos pos, BlockPos otherPos) {
        return dir == Direction.DOWN && !canSurvive(state, level, pos) ? net.minecraft.world.level.block.Blocks.AIR.defaultBlockState()
                : super.updateShape(state, dir, other, level, pos, otherPos);
    }

    public static int light(BlockState state) {
        return state.getValue(LIT) ? (state.getValue(DECOR) == DecorKind.STREET_LAMP ? 13 : 0) : 0;
    }

    @Override
    public boolean isRandomlyTicking(BlockState state) {
        return state.getValue(DECOR) == DecorKind.STREET_LAMP;
    }

    @Override
    @SuppressWarnings("deprecation")
    public void randomTick(BlockState state, ServerLevel level, BlockPos pos, RandomSource random) {
        boolean night = MiniBuildingBlock.isNight(level);
        if (state.getValue(LIT) != night) level.setBlock(pos, state.setValue(LIT, night), 2);
    }

    @Override
    public ItemStack getCloneItemStack(BlockGetter level, BlockPos pos, BlockState state) {
        return new ItemStack(com.kobito.kingdom.registry.ModItems.decor(state.getValue(DECOR)));
    }

    /** 大工が置く飾り */
    public static BlockState of(DecorKind kind, Direction facing) {
        return com.kobito.kingdom.registry.ModBlocks.MINI_DECOR.get().defaultBlockState()
                .setValue(DECOR, kind).setValue(FACING, facing);
    }
}
