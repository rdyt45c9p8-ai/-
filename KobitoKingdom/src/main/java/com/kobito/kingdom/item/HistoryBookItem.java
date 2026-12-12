package com.kobito.kingdom.item;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.ChatFormatting;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.StringTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResultHolder;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.ArrayList;
import java.util.List;

/** 国の歴史の本：右クリックすると、いる場所の国（なければ自分の国）の歴史が読める */
public class HistoryBookItem extends Item {
    private static final int PER_PAGE = 4;

    public HistoryBookItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (!(player instanceof ServerPlayer p)) return InteractionResultHolder.success(stack);
        NationManager mgr = NationManager.get(p.serverLevel());
        Nation n = mgr.territoryAt(p.serverLevel(), p.getBlockX(), p.getBlockZ());
        if (n == null) n = mgr.playerNation(p, false);
        if (n == null) {
            p.sendSystemMessage(Component.literal("📖 近くに国がありません。").withStyle(ChatFormatting.GRAY));
            return InteractionResultHolder.fail(stack);
        }
        ItemStack book = makeBook(n);
        // 本を開くあいだだけ、手に「書かれた本」を持たせる
        p.setItemInHand(hand, book);
        p.containerMenu.broadcastChanges();
        p.openItemGui(book, hand);
        p.setItemInHand(hand, stack);
        return InteractionResultHolder.consume(stack);
    }

    /** 国の歴史を書いた本 */
    public static ItemStack makeBook(Nation n) {
        ItemStack book = new ItemStack(Items.WRITTEN_BOOK);
        CompoundTag tag = book.getOrCreateTag();
        tag.putString("title", n.name + "の歴史");
        tag.putString("author", n.ownerName.isEmpty() ? "小人の歴史係" : "王様 " + n.ownerName);
        tag.putBoolean("resolved", false);
        ListTag pages = new ListTag();
        StringBuilder cover = new StringBuilder();
        cover.append("§l").append(n.name).append("の歴史§r\n\n");
        cover.append("ランク：").append(n.rankName()).append("\n");
        cover.append("人口：").append(n.population()).append("人\n");
        cover.append("建物：").append(n.buildings.size()).append("こ\n");
        cover.append("お金：").append(n.money).append("コイン\n");
        cover.append("旗：").append(Nation.FLAG_PATTERNS[Math.floorMod(n.flagPattern, Nation.FLAG_PATTERNS.length)]).append("\n\n");
        cover.append("§8できごと ").append(n.history.size()).append("こ");
        pages.add(page(cover.toString()));
        List<String> entries = n.history.isEmpty() ? List.of("まだ記録がありません。") : n.history;
        List<String> cur = new ArrayList<>();
        int start = Math.max(0, entries.size() - 95 * PER_PAGE);
        for (int i = start; i < entries.size(); i++) {
            cur.add(entries.get(i));
            if (cur.size() == PER_PAGE) {
                pages.add(page(String.join("\n\n", cur)));
                cur.clear();
            }
        }
        if (!cur.isEmpty()) pages.add(page(String.join("\n\n", cur)));
        tag.put("pages", pages);
        return book;
    }

    private static StringTag page(String text) {
        return StringTag.valueOf(Component.Serializer.toJson(Component.literal(text)));
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.literal("右クリック：いる場所の国の歴史を読む").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("建国・戦争・同盟・建物の完成などが、日付つきで書いてあります").withStyle(ChatFormatting.DARK_GRAY));
    }
}
