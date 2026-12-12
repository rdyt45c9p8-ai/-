package com.kobito.kingdom.item;

import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.List;

/** 小人の勲章：小人の国にたくさん贈り物をして「名誉国民」になるともらえる */
public class MedalItem extends Item {

    public MedalItem(Properties properties) {
        super(properties);
    }

    @Override
    public boolean isFoil(ItemStack stack) {
        return true;
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        String nation = stack.hasTag() ? stack.getTag().getString("Nation") : "";
        if (!nation.isEmpty()) tooltip.add(Component.literal(nation + " の名誉国民").withStyle(ChatFormatting.GOLD));
        tooltip.add(Component.literal("小人たちからの感謝のしるし").withStyle(ChatFormatting.GRAY));
    }
}
