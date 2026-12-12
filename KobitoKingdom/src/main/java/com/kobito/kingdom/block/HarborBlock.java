package com.kobito.kingdom.block;

import net.minecraft.world.level.block.state.BlockState;

import com.kobito.kingdom.nation.Nation;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.FluidTags;

import javax.annotation.Nullable;
import java.util.List;

/**
 * 港：水のそばに置くと、その国の港になる。
 * 船乗りがやってきて船を出し、貿易や漁をする。戦争中は敵の国の海をふさぐ。
 */
public class HarborBlock extends FacilityBlock {

    public HarborBlock(Properties properties) {
        super(properties);
    }

    private static final net.minecraft.world.phys.shapes.VoxelShape SHAPE = net.minecraft.world.level.block.Block.box(0, 0, 0, 16, 6, 16);

    @Override
    @SuppressWarnings("deprecation")
    public net.minecraft.world.phys.shapes.VoxelShape getShape(BlockState state, net.minecraft.world.level.BlockGetter level,
                                                                BlockPos pos, net.minecraft.world.phys.shapes.CollisionContext ctx) {
        return SHAPE;
    }

    @Override
    protected List<BlockPos> list(Nation n) {
        return n.harbors;
    }

    @Nullable
    @Override
    protected String checkPlace(ServerLevel level, BlockPos pos) {
        return findWater(level, pos) == null ? "港は水のすぐそば（2ブロック以内）に置いてね。" : null;
    }

    @Override
    protected Component placedMessage(Nation n) {
        return Component.literal("⚓ ").append(n.displayName())
                .append(Component.literal(" に港ができました！ もうすぐ船乗りがやってきて船を出します。")
                        .withStyle(ChatFormatting.BLUE));
    }

    /** 港のそばの、船を浮かべられる水（上が空気の水）をさがす */
    @Nullable
    public static BlockPos findWater(ServerLevel level, BlockPos harbor) {
        BlockPos best = null;
        double bestDist = Double.MAX_VALUE;
        for (BlockPos p : BlockPos.betweenClosed(harbor.offset(-2, -2, -2), harbor.offset(2, 1, 2))) {
            if (isOpenWater(level, p)) {
                double d = p.distSqr(harbor);
                if (d < bestDist) {
                    bestDist = d;
                    best = p.immutable();
                }
            }
        }
        return best;
    }

    /** 水の表面ならtrue */
    public static boolean isOpenWater(ServerLevel level, BlockPos p) {
        return level.getFluidState(p).is(FluidTags.WATER) && level.getBlockState(p.above()).isAir();
    }
}
