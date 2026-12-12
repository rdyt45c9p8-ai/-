package com.kobito.kingdom.block;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.EnumProperty;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;

/**
 * ミニチュアの城壁。見た目は小さいけれど、高さ1.5ブロックのかべがあるので、
 * 敵もモンスターも飛びこえられない。門は通りぬけられる。
 */
public class MiniWallBlock extends Block {
    public static final EnumProperty<WallPart> PART = EnumProperty.create("part", WallPart.class);

    private static final VoxelShape SHAPE_X = Block.box(0, 0, 5, 16, 10, 11);
    private static final VoxelShape SHAPE_Z = Block.box(5, 0, 0, 11, 10, 16);
    private static final VoxelShape SHAPE_TOWER = Block.box(2.5, 0, 2.5, 13.5, 14.6, 13.5);
    private static final VoxelShape SHAPE_GATE_X = Block.box(0, 0, 4, 16, 13, 12);
    private static final VoxelShape SHAPE_GATE_Z = Block.box(4, 0, 0, 12, 13, 16);
    private static final VoxelShape COLL_X = Block.box(0, 0, 5, 16, 24, 11);
    private static final VoxelShape COLL_Z = Block.box(5, 0, 0, 11, 24, 16);
    private static final VoxelShape COLL_TOWER = Block.box(2.5, 0, 2.5, 13.5, 24, 13.5);
    private static final VoxelShape COLL_GATE_X = Shapes.or(Block.box(0, 0, 4, 3, 24, 12), Block.box(13, 0, 4, 16, 24, 12));
    private static final VoxelShape COLL_GATE_Z = Shapes.or(Block.box(4, 0, 0, 12, 24, 3), Block.box(4, 0, 13, 12, 24, 16));

    public MiniWallBlock(Properties props) {
        super(props);
        registerDefaultState(stateDefinition.any().setValue(PART, WallPart.WALL_X));
    }

    @Override
    protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> builder) {
        builder.add(PART);
    }

    @Override
    @SuppressWarnings("deprecation")
    public VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext ctx) {
        return switch (state.getValue(PART)) {
            case WALL_X -> SHAPE_X;
            case WALL_Z -> SHAPE_Z;
            case TOWER -> SHAPE_TOWER;
            case GATE_X -> SHAPE_GATE_X;
            case GATE_Z -> SHAPE_GATE_Z;
        };
    }

    @Override
    @SuppressWarnings("deprecation")
    public VoxelShape getCollisionShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext ctx) {
        return switch (state.getValue(PART)) {
            case WALL_X -> COLL_X;
            case WALL_Z -> COLL_Z;
            case TOWER -> COLL_TOWER;
            case GATE_X -> COLL_GATE_X;
            case GATE_Z -> COLL_GATE_Z;
        };
    }

    /** 小人やモンスターが道を探すとき：門は通れる、かべは通れない */
    @Override
    @SuppressWarnings("deprecation")
    public boolean isPathfindable(BlockState state, BlockGetter level, BlockPos pos, net.minecraft.world.level.pathfinder.PathComputationType type) {
        return state.getValue(PART).isGate();
    }

    public static WallPart forFacing(Direction facing, boolean gate) {
        boolean alongX = facing.getAxis() == Direction.Axis.Z;   // 北や南を向いて置くと、東西にのびる
        if (gate) return alongX ? WallPart.GATE_X : WallPart.GATE_Z;
        return alongX ? WallPart.WALL_X : WallPart.WALL_Z;
    }
}
