package com.kobito.kingdom.nation;

import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

/** 工場：ときどき資源を作ってためておく。王様が右クリックすると受け取れる */
public final class Factory {
    private Factory() {
    }

    /** ためておける資源の数 */
    public static final int MAX_GOODS = 64;

    /** 資源の種類（出やすい順） */
    private static final Item[] GOODS = {Items.IRON_INGOT, Items.COAL, Items.REDSTONE, Items.COPPER_INGOT,
            Items.GOLD_INGOT, Items.LAPIS_LAZULI, Items.BRICK, Items.GLASS, Items.EMERALD, Items.DIAMOND};

    /** 1日に何回か呼ばれる。工場があれば資源とお金がふえる */
    public static void produce(Nation n) {
        if (!n.has(BuildingType.FACTORY) || n.atWar() && n.money < 5) return;
        if (n.goods < MAX_GOODS) n.goods = Math.min(MAX_GOODS, n.goods + 2);
        n.money += 3;
    }

    /** 工場を右クリックしたとき：王様なら資源を受け取る */
    public static void collect(ServerLevel level, BlockPos pos, Player player) {
        NationManager mgr = NationManager.get(level);
        Nation n = mgr.territoryAt(level, pos.getX(), pos.getZ());
        if (n == null || !n.has(BuildingType.FACTORY)) {
            player.displayClientMessage(Component.literal("🏭 これは飾りの工場です（国の工場ではありません）").withStyle(ChatFormatting.GRAY), true);
            return;
        }
        if (!n.isOwner(player) && !player.hasPermissions(2)) {
            player.displayClientMessage(Component.literal("🏭 " + n.name + "の工場です。資源を受け取れるのは王様だけです")
                    .withStyle(ChatFormatting.RED), true);
            return;
        }
        if (n.goods <= 0) {
            player.displayClientMessage(Component.literal("🏭 まだ資源ができていません。しばらく待ってね").withStyle(ChatFormatting.YELLOW), true);
            return;
        }
        int count = n.goods;
        n.goods = 0;
        mgr.setDirty();
        net.minecraft.util.RandomSource r = level.random;
        java.util.Map<Item, Integer> got = new java.util.LinkedHashMap<>();
        for (int i = 0; i < count; i++) {
            // 前の資源ほど出やすい
            int k = Math.min(GOODS.length - 1, (int) Math.floor(Math.pow(r.nextDouble(), 2.2) * GOODS.length));
            got.merge(GOODS[k], 1, Integer::sum);
        }
        StringBuilder sb = new StringBuilder();
        got.forEach((item, c) -> {
            ItemStack stack = new ItemStack(item, c);
            if (!player.getInventory().add(stack)) player.drop(stack, false);
            if (sb.length() > 0) sb.append("・");
            sb.append(item.getDescription().getString()).append("×").append(c);
        });
        level.playSound(null, pos, SoundEvents.ITEM_PICKUP, SoundSource.PLAYERS, 0.6f, 1.0f);
        player.sendSystemMessage(Component.literal("🏭 工場から資源を受け取りました：" + sb).withStyle(ChatFormatting.GOLD));
    }
}
