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

    private static final VoxelShape HOUSE = Block.box(2, 0, 2, 14, 14, 14);
    private static final VoxelShape WIDE_FULL = Block.box(1, 0, 1, 15, 16, 15);
    private static final VoxelShape HOUSE2_LOW = Block.box(1, 0, 1, 15, 16, 15);
    private static final VoxelShape HOUSE2_TOP = Block.box(1, 0, 1, 15, 13, 15);
    private static final VoxelShape APT_TOP = Block.box(1, 0, 1, 15, 15, 15);
    private static final VoxelShape OFFICE_TOP = Block.box(1, 0, 1, 15, 16, 15);
    private static final VoxelShape TOWER_BASE = Shapes.or(Block.box(1, 0, 1, 15, 5, 15), Block.box(3, 5, 3, 13, 16, 13));
    private static final VoxelShape TOWER_MID = Block.box(3, 0, 3, 13, 16, 13);
    private static final VoxelShape TOWER_TOP = Block.box(2.5, 0, 2.5, 13.5, 14.5, 13.5);

    public MiniBuildingBlock(Properties props) {
        super(props);
        registerDefaultState(stateDefinition.any().setValue(FACING, Direction.NORTH)
                .setValue(KIND, MiniKind.SMALL_HOUSE).setValue(PART, 0).setValue(COLOR, 14));
    }

    @Override
    protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> builder) {
        builder.add(FACING, KIND, PART, COLOR);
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
        };
    }

    /** タワマンのてっぺんの赤いランプは光る */
    public static int light(BlockState state) {
        return state.getValue(KIND) == MiniKind.TOWER_MANSION && state.getValue(PART) == 3 ? 7 : 0;
    }

    /** 1ブロックこわしたら、同じ建物の上と下もいっしょにくずれる */
    @Override
    public void playerWillDestroy(Level level, BlockPos pos, BlockState state, Player player) {
        if (!level.isClientSide) {
            MiniKind kind = state.getValue(KIND);
            for (Direction d : new Direction[]{Direction.UP, Direction.DOWN}) {
                BlockPos p = pos.relative(d);
                for (int i = 0; i < 4; i++) {
                    BlockState s = level.getBlockState(p);
                    if (!s.is(this) || s.getValue(KIND) != kind) break;
                    level.destroyBlock(p, false);
                    p = p.relative(d);
                }
            }
        }
        super.playerWillDestroy(level, pos, state, player);
    }
}
