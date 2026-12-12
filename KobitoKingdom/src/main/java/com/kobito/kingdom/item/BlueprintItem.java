package com.kobito.kingdom.item;

import com.kobito.kingdom.block.MiniKind;
import com.kobito.kingdom.entity.KobitoEntity;
import com.kobito.kingdom.nation.HouseBuilder;
import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import com.kobito.kingdom.registry.ModEntities;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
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
 * 建築の設計図：建てたい建物をえらんで（スニーク＋右クリック）、地面を右クリックすると、
 * そこに自分の国の大工がその建物を建てる。お金は国から出る。
 */
public class BlueprintItem extends Item {

    public BlueprintItem(Properties properties) {
        super(properties);
    }

    public static MiniKind kind(ItemStack stack) {
        return MiniKind.byId(stack.hasTag() ? stack.getTag().getInt("Kind") : 0);
    }

    private static void next(ServerPlayer p, ItemStack stack) {
        MiniKind k = MiniKind.byId((kind(stack).ordinal() + 1) % MiniKind.values().length);
        stack.getOrCreateTag().putInt("Kind", k.ordinal());
        ToolHelper.bar(p, "📐 " + k.icon + " " + k.label + "（" + k.cost + "コイン・高さ" + k.height + "ブロック）", ChatFormatting.AQUA);
        p.level().playSound(null, p.blockPosition(), SoundEvents.UI_BUTTON_CLICK.value(), SoundSource.PLAYERS, 0.5f, 1.4f);
    }

    @Override
    public Component getName(ItemStack stack) {
        MiniKind k = kind(stack);
        return Component.translatable(getDescriptionId(stack)).append("（" + k.label + "）");
    }

    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (!player.isShiftKeyDown()) return InteractionResultHolder.pass(stack);
        if (player instanceof ServerPlayer p) next(p, stack);
        return InteractionResultHolder.sidedSuccess(stack, level.isClientSide);
    }

    @Override
    public InteractionResult useOn(UseOnContext ctx) {
        if (!(ctx.getPlayer() instanceof ServerPlayer p)) return InteractionResult.SUCCESS;
        ItemStack stack = ctx.getItemInHand();
        if (p.isShiftKeyDown()) {
            next(p, stack);
            return InteractionResult.CONSUME;
        }
        ServerLevel sl = p.serverLevel();
        NationManager mgr = NationManager.get(sl);
        Nation n = mgr.playerNation(p, true);
        if (n == null) {
            p.sendSystemMessage(Component.literal("近くに、あなたの国がありません。").withStyle(ChatFormatting.RED));
            return InteractionResult.FAIL;
        }
        MiniKind k = kind(stack);
        BlockPos pos = ctx.getClickedPos();
        String problem = HouseBuilder.startProjectAt(sl, n, mgr, k, pos.getX(), pos.getZ(), !p.getAbilities().instabuild);
        if (problem != null) {
            p.sendSystemMessage(Component.literal("✖ " + problem).withStyle(ChatFormatting.RED));
            return InteractionResult.FAIL;
        }
        if (n.builders == 0) KobitoEntity.spawnFor(ModEntities.BUILDER.get(), sl, n);
        sl.playSound(null, pos, SoundEvents.VILLAGER_WORK_CARTOGRAPHER, SoundSource.PLAYERS, 1.0f, 1.0f);
        return InteractionResult.CONSUME;
    }

    /** 持っているあいだ、建てる場所（3×3）を見せる。領地の中なら緑、外なら赤 */
    @Override
    public void inventoryTick(ItemStack stack, Level level, Entity entity, int slot, boolean selected) {
        if (!selected || !(entity instanceof ServerPlayer p) || p.tickCount % 5 != 0) return;
        HitResult hit = p.pick(12, 1.0f, false);
        if (!(hit instanceof BlockHitResult bh) || hit.getType() != HitResult.Type.BLOCK) return;
        BlockPos c = bh.getBlockPos();
        Nation n = NationManager.get(p.serverLevel()).territoryAt(p.level(), c.getX(), c.getZ());
        boolean ok = n != null && (n.isOwner(p) || n.owner == null || p.hasPermissions(2))
                && n.inTerritory(c.getX() - 1, c.getZ() - 1) && n.inTerritory(c.getX() + 1, c.getZ() + 1);
        ToolHelper.rect(p, ToolHelper.dust(ok ? 0x40FF60 : 0xFF4040, 0.8f), c.getX() - 1, c.getZ() - 1, c.getX() + 1, c.getZ() + 1, 1);
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        MiniKind k = kind(stack);
        tooltip.add(Component.literal("いまの建物: " + k.icon + k.label + "（" + k.cost + "コイン）").withStyle(ChatFormatting.AQUA));
        tooltip.add(Component.literal("地面を右クリック：自分の国の大工がそこに建てる").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("スニーク＋右クリック：建物をえらぶ").withStyle(ChatFormatting.GRAY));
    }
}
