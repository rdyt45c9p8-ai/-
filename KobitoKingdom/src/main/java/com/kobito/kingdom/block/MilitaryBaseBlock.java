package com.kobito.kingdom.block;

import net.minecraft.world.level.block.state.BlockState;

import com.kobito.kingdom.nation.Nation;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;

import java.util.List;

/**
 * 軍事基地：首都から64ブロック以内に置くと、その国の基地になる。
 * ・兵士がふえる（基地1つにつき+3人、2つまで）
 * ・兵士の一部が基地を守り、基地のそばでは早くケガが治る
 * ・近くに来た敵の兵士やモンスターを、基地の機関銃が撃つ
 */
public class MilitaryBaseBlock extends FacilityBlock {
    /** 基地の機関銃がとどく距離 */
    public static final double TURRET_RANGE = 14.0;

    public MilitaryBaseBlock(Properties properties) {
        super(properties);
    }

    private static final net.minecraft.world.phys.shapes.VoxelShape SHAPE = net.minecraft.world.level.block.Block.box(0, 0, 0, 16, 5, 16);

    @Override
    @SuppressWarnings("deprecation")
    public net.minecraft.world.phys.shapes.VoxelShape getShape(BlockState state, net.minecraft.world.level.BlockGetter level,
                                                                BlockPos pos, net.minecraft.world.phys.shapes.CollisionContext ctx) {
        return SHAPE;
    }

    @Override
    protected List<BlockPos> list(Nation n) {
        return n.bases;
    }

    @Override
    protected Component placedMessage(Nation n) {
        return Component.literal("🪖 ").append(n.displayName())
                .append(Component.literal(" に軍事基地ができました！ 兵士がふえて、基地の機関銃が敵を撃ちます。")
                        .withStyle(ChatFormatting.DARK_GREEN));
    }
}
