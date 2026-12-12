package com.kobito.kingdom.block;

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
