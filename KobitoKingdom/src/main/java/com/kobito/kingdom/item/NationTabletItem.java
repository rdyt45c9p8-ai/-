package com.kobito.kingdom.item;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResultHolder;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.ArrayList;
import java.util.List;

/**
 * 国のタブレット：右クリックで、いまいる領地の国（なければ近くの国）のようすを見る。
 * スニークしながら右クリックで、ぜんぶの国の方角ときょりを見る。コマンドなしで使える。
 */
public class NationTabletItem extends Item {
    private static final String[] DIRS = {"東", "南東", "南", "南西", "西", "北西", "北", "北東"};

    public NationTabletItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (player instanceof ServerPlayer p) {
            NationManager mgr = NationManager.get(p.serverLevel());
            p.level().playSound(null, p.blockPosition(), SoundEvents.BOOK_PAGE_TURN, SoundSource.PLAYERS, 1.0f, 1.0f);
            if (p.isShiftKeyDown()) {
                list(p, mgr);
            } else {
                Nation n = mgr.territoryAt(p.level(), p.getBlockX(), p.getBlockZ());
                if (n == null) n = mgr.findNearest(p.level(), p.blockPosition(), 256);
                if (n == null) {
                    p.sendSystemMessage(Component.literal("近くに国がありません。スニーク＋右クリックで、ぜんぶの国の場所を見られます。")
                            .withStyle(ChatFormatting.GRAY));
                } else {
                    n.report(mgr).forEach(p::sendSystemMessage);
                }
            }
        }
        return InteractionResultHolder.sidedSuccess(stack, level.isClientSide);
    }

    private static void list(ServerPlayer p, NationManager mgr) {
        List<Nation> nations = new ArrayList<>();
        for (Nation n : mgr.all()) if (n.isIn(p.level())) nations.add(n);
        nations.sort((a, b) -> Double.compare(a.corePos.distSqr(p.blockPosition()), b.corePos.distSqr(p.blockPosition())));
        p.sendSystemMessage(Component.literal("===== 国の地図（近い順） =====").withStyle(ChatFormatting.GOLD));
        if (nations.isEmpty()) p.sendSystemMessage(Component.literal("まだ国がありません。"));
        for (Nation n : nations) {
            double dx = n.corePos.getX() - p.getX(), dz = n.corePos.getZ() - p.getZ();
            int dist = (int) Math.sqrt(dx * dx + dz * dz);
            int dir = Math.floorMod((int) Math.round(Math.toDegrees(Math.atan2(dz, dx)) / 45.0), 8);
            String where = dist < 4 ? "ここ" : DIRS[dir] + "に " + dist + "ブロック";
            p.sendSystemMessage(Component.literal("ID " + n.id + " " + n.name + "【" + n.rankName() + "】")
                    .withStyle(Style.EMPTY.withColor(n.color))
                    .append(Component.literal(" 人口" + n.population() + "人  " + where
                            + (n.owner != null ? "  🤴" + n.ownerName : "") + (n.atWar() ? "  ⚔戦争中" : ""))
                            .withStyle(ChatFormatting.WHITE)));
        }
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.literal("右クリック：いる場所の国のようすを見る").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("スニーク＋右クリック：ぜんぶの国の方角ときょり").withStyle(ChatFormatting.GRAY));
    }
}
