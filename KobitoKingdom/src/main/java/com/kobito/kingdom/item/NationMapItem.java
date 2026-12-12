package com.kobito.kingdom.item;

import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResultHolder;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.List;

/**
 * 国の地図：持ち物に入れておくと、画面の右上に小さな地図（ミニマップ）が出る。
 * 右クリックで大きさ（ズーム）を変える。スニーク＋右クリックで地図を出す・かくす。
 */
public class NationMapItem extends Item {
    public static final int[] ZOOMS = {1, 2, 4};

    public NationMapItem(Properties properties) {
        super(properties);
    }

    public static int zoom(ItemStack stack) {
        return ZOOMS[Math.floorMod(stack.getOrCreateTag().getInt("Zoom"), ZOOMS.length)];
    }

    public static boolean hidden(ItemStack stack) {
        return stack.hasTag() && stack.getTag().getBoolean("Hidden");
    }

    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        var tag = stack.getOrCreateTag();
        if (player.isShiftKeyDown()) {
            tag.putBoolean("Hidden", !tag.getBoolean("Hidden"));
            if (player instanceof ServerPlayer p) ToolHelper.bar(p, tag.getBoolean("Hidden") ? "🗺 地図をかくしました" : "🗺 地図を出しました", ChatFormatting.WHITE);
        } else {
            tag.putInt("Zoom", (tag.getInt("Zoom") + 1) % ZOOMS.length);
            tag.putBoolean("Hidden", false);
            if (player instanceof ServerPlayer p) ToolHelper.bar(p, "🗺 地図の大きさ：1ドット＝" + zoom(stack) + "ブロック", ChatFormatting.WHITE);
        }
        return InteractionResultHolder.sidedSuccess(stack, level.isClientSide);
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.literal("持ち物に入れておくと、画面の右上にミニマップが出ます").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("領地・首都・道路・小人（緑＝味方、赤＝敵）がわかります").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("右クリック：ズーム　スニーク＋右クリック：出す・かくす").withStyle(ChatFormatting.DARK_GRAY));
    }
}
