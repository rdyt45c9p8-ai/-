package com.kobito.kingdom.item;

import com.kobito.kingdom.entity.KobitoEntity;
import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.InteractionResultHolder;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.List;

/**
 * 外交の手紙：ほかの国の小人に渡すと、その国に「同盟しよう」「戦争だ」「仲直りしよう」を伝える。
 * スニーク＋右クリックで、手紙の内容を切りかえる。
 */
public class DiplomacyLetterItem extends Item {
    public static final String[] MODES = {"同盟しよう", "戦争だ！", "仲直りしよう"};
    private static final ChatFormatting[] COLORS = {ChatFormatting.AQUA, ChatFormatting.RED, ChatFormatting.GREEN};
    /** 仲直りするときに、相手の国にわたすお金 */
    public static final int PEACE_COST = 20;

    public DiplomacyLetterItem(Properties properties) {
        super(properties);
    }

    public static int mode(ItemStack stack) {
        return Math.floorMod(stack.getOrCreateTag().getInt("Mode"), MODES.length);
    }

    @Override
    public Component getName(ItemStack stack) {
        return Component.literal("外交の手紙「" + MODES[mode(stack)] + "」");
    }

    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (!player.isShiftKeyDown()) {
            if (player instanceof ServerPlayer p) ToolHelper.bar(p, "✉ 渡したい国の小人を右クリックしてね（スニーク＋右クリックで内容を変える）", ChatFormatting.YELLOW);
            return InteractionResultHolder.pass(stack);
        }
        int m = (mode(stack) + 1) % MODES.length;
        stack.getOrCreateTag().putInt("Mode", m);
        if (player instanceof ServerPlayer p) ToolHelper.bar(p, "✉ 手紙の内容：「" + MODES[m] + "」", COLORS[m]);
        return InteractionResultHolder.sidedSuccess(stack, level.isClientSide);
    }

    @Override
    public InteractionResult interactLivingEntity(ItemStack stack, Player player, LivingEntity target, InteractionHand hand) {
        if (!(target instanceof KobitoEntity k) || k.getNationId() < 0) return InteractionResult.PASS;
        if (!(player instanceof ServerPlayer p)) return InteractionResult.SUCCESS;
        NationManager mgr = NationManager.get(p.serverLevel());
        // 手紙は「自分が王様の国」から出す（いまいる場所の国ではない）
        Nation mine = mgr.ownedNation(p);
        Nation theirs = mgr.getNation(k.getNationId());
        if (mine == null || theirs == null) {
            p.sendSystemMessage(Component.literal("✉ 手紙を出すには、まず自分の国が必要です（建国の旗を置くか、自分の国で道具を使うと王様になれます）。").withStyle(ChatFormatting.RED));
            return InteractionResult.FAIL;
        }
        if (mine.id == theirs.id) {
            p.sendSystemMessage(Component.literal("✉ それはあなたの国（" + mine.name + "）の小人です。ほかの国の小人に渡してね。").withStyle(ChatFormatting.YELLOW));
            return InteractionResult.FAIL;
        }
        if (!mine.isOwner(p) && !p.hasPermissions(2)) {
            p.sendSystemMessage(Component.literal("✉ 外交の手紙を出せるのは、王様だけです。").withStyle(ChatFormatting.RED));
            return InteractionResult.FAIL;
        }
        p.getCooldowns().addCooldown(this, 40);
        p.level().playSound(null, k.blockPosition(), SoundEvents.BOOK_PAGE_TURN, SoundSource.PLAYERS, 1.0f, 1.0f);
        net.minecraft.server.MinecraftServer server = p.getServer();
        switch (mode(stack)) {
            case 0 -> {
                if (mine.isAlliedWith(theirs.id)) reply(p, theirs, "もう同盟国ですよ！ これからもよろしく！", ChatFormatting.AQUA);
                else if (mine.isAtWarWith(theirs.id)) reply(p, theirs, "戦争中の国とは同盟できません。まずは仲直りの手紙を！", ChatFormatting.RED);
                else if (mine.tension.getOrDefault(theirs.id, 0) > 60)
                    reply(p, theirs, "最近あなたの国とは仲がよくないので、お断りします…", ChatFormatting.GRAY);
                else mgr.formAlliance(server, mine, theirs);
            }
            case 1 -> {
                if (mine.isAtWarWith(theirs.id)) reply(p, theirs, "もう戦争中です！", ChatFormatting.RED);
                else mgr.declareWar(server, mine, theirs);
            }
            default -> {
                if (!mine.isAtWarWith(theirs.id)) reply(p, theirs, "戦争はしていませんよ。仲よくしましょう！", ChatFormatting.GREEN);
                else if (mine.money < PEACE_COST)
                    reply(p, theirs, "仲直りしたいなら、おわびのお金（" + PEACE_COST + "コイン）を用意してください。", ChatFormatting.GRAY);
                else {
                    mine.money -= PEACE_COST;
                    theirs.money += PEACE_COST;
                    mgr.makePeace(server, mine, theirs, mine.name + "がおわびのお金" + PEACE_COST + "コインを払いました。");
                }
            }
        }
        return InteractionResult.CONSUME;
    }

    private static void reply(ServerPlayer p, Nation theirs, String text, ChatFormatting color) {
        p.sendSystemMessage(Component.literal("✉ " + theirs.name + "からの返事：「" + text + "」").withStyle(color));
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.literal("ほかの国の小人を右クリック：その国に手紙をわたす").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("スニーク＋右クリック：内容を「同盟しよう／戦争だ！／仲直りしよう」に切りかえる").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("仲直りには、おわびのお金" + PEACE_COST + "コインがかかります").withStyle(ChatFormatting.DARK_GRAY));
    }
}
