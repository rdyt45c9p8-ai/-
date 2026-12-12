package com.kobito.kingdom.item;

import com.kobito.kingdom.entity.SoldierEntity;
import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.InteractionResultHolder;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;

import javax.annotation.Nullable;
import java.util.List;

/**
 * 命令の杖：地面を右クリックすると、近くの自分の国の兵士がそこへ進軍して守る（5分間）。
 * 敵の領地を右クリックすれば、そこへ攻めこむ。スニーク＋右クリックで命令を取り消す。
 */
public class CommandStaffItem extends Item {
    public static final int RANGE = 64, ORDER_TICKS = 6000;

    public CommandStaffItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext ctx) {
        if (ctx.getPlayer() == null || ctx.getPlayer().isShiftKeyDown()) return InteractionResult.PASS;
        if (!(ctx.getPlayer() instanceof ServerPlayer p)) return InteractionResult.SUCCESS;
        NationManager mgr = NationManager.get(p.serverLevel());
        Nation n = mgr.playerNation(p, true);
        if (n == null) {
            p.sendSystemMessage(Component.literal("近くに、あなたの国がありません。").withStyle(ChatFormatting.RED));
            return InteractionResult.FAIL;
        }
        BlockPos dest = ctx.getClickedPos().above();
        List<SoldierEntity> soldiers = p.level().getEntitiesOfClass(SoldierEntity.class, p.getBoundingBox().inflate(RANGE),
                s -> s.isAlive() && s.getNationId() == n.id);
        for (SoldierEntity s : soldiers) s.order(dest, ORDER_TICKS);
        p.getCooldowns().addCooldown(this, 20);
        p.level().playSound(null, p.blockPosition(), SoundEvents.ARMOR_EQUIP_IRON, SoundSource.PLAYERS, 1.0f, 0.8f);
        Nation there = mgr.territoryAt(p.serverLevel(), dest.getX(), dest.getZ());
        String where = there == null ? "そこ" : there.id == n.id ? "自分の領地のそこ" : there.name + "の領地";
        if (soldiers.isEmpty()) {
            p.sendSystemMessage(Component.literal("📯 近く（" + RANGE + "ブロック）に " + n.name + " の兵士がいません。").withStyle(ChatFormatting.GRAY));
        } else if (there != null && n.isAtWarWith(there.id)) {
            p.sendSystemMessage(Component.literal("⚔ 兵士" + soldiers.size() + "人に命令：" + where + "へ攻めこめ！").withStyle(ChatFormatting.RED));
        } else {
            p.sendSystemMessage(Component.literal("📯 兵士" + soldiers.size() + "人に命令：" + where + "（" + dest.getX() + ", "
                    + dest.getZ() + "）へ行って、5分間守れ！").withStyle(ChatFormatting.GREEN));
        }
        return InteractionResult.CONSUME;
    }

    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (!player.isShiftKeyDown()) return InteractionResultHolder.pass(stack);
        if (player instanceof ServerPlayer p) {
            Nation n = NationManager.get(p.serverLevel()).playerNation(p, true);
            int count = 0;
            if (n != null) {
                for (SoldierEntity s : p.level().getEntitiesOfClass(SoldierEntity.class, p.getBoundingBox().inflate(RANGE * 2),
                        s -> s.isAlive() && s.getNationId() == n.id && s.orderPos() != null)) {
                    s.order(null, 0);
                    count++;
                }
            }
            p.sendSystemMessage(Component.literal("📯 兵士" + count + "人の命令を取り消しました。国へ帰ります。").withStyle(ChatFormatting.GRAY));
        }
        return InteractionResultHolder.sidedSuccess(stack, level.isClientSide);
    }

    /** 持っているあいだ、命令する場所に赤い印を出す */
    @Override
    public void inventoryTick(ItemStack stack, Level level, Entity entity, int slot, boolean selected) {
        if (!selected || !(entity instanceof ServerPlayer p) || p.tickCount % 4 != 0) return;
        HitResult hit = p.pick(48, 1.0f, false);
        if (!(hit instanceof BlockHitResult bh) || hit.getType() != HitResult.Type.BLOCK) return;
        BlockPos b = bh.getBlockPos();
        for (int i = 0; i < 12; i++) {
            double a = i * Math.PI / 6;
            ToolHelper.dot(p, ToolHelper.dust(0xFF3030, 1.0f), b.getX() + 0.5 + Math.cos(a) * 1.5, b.getZ() + 0.5 + Math.sin(a) * 1.5, 0.3);
        }
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.literal("地面を右クリック：近くの兵士がそこへ進軍して、5分間守る").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("敵の領地を右クリックすると、そこへ攻めこむ").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("スニーク＋右クリック：命令を取り消す").withStyle(ChatFormatting.DARK_GRAY));
    }
}
