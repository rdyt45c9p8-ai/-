package com.kobito.kingdom.item;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import com.kobito.kingdom.nation.RoadPlanner;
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
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;

import javax.annotation.Nullable;
import java.util.ArrayList;
import java.util.List;

/**
 * 線路の杖：地面を2回右クリックすると、そのあいだにレールをしく（まず東西、つぎに南北）。
 * 国に駅があると、このレールの上をミニチュアの電車が走る。
 */
public class RailWandItem extends Item {
    public static final int MAX_LENGTH = 128;

    public RailWandItem(Properties properties) {
        super(properties);
    }

    /** a から b までの道（L字） */
    private static List<int[]> path(int[] a, int bx, int bz) {
        List<int[]> out = new ArrayList<>();
        int x = a[0], z = a[1];
        out.add(new int[]{x, z});
        while (x != bx) {
            x += Integer.signum(bx - x);
            out.add(new int[]{x, z});
        }
        while (z != bz) {
            z += Integer.signum(bz - z);
            out.add(new int[]{x, z});
        }
        return out;
    }

    @Override
    public InteractionResult useOn(UseOnContext ctx) {
        if (ctx.getPlayer() == null || ctx.getPlayer().isShiftKeyDown()) return InteractionResult.PASS;
        if (!(ctx.getPlayer() instanceof ServerPlayer p)) return InteractionResult.SUCCESS;
        ItemStack stack = ctx.getItemInHand();
        BlockPos pos = ctx.getClickedPos();
        int[] a = ToolHelper.getPoint(stack, "Start");
        if (a == null) {
            ToolHelper.setPoint(stack, "Start", pos.getX(), pos.getZ());
            p.sendSystemMessage(Component.literal("🚃 線路のスタートをきめました（" + pos.getX() + ", " + pos.getZ()
                    + "）。ゴールを右クリックしてください。").withStyle(ChatFormatting.YELLOW));
            return InteractionResult.CONSUME;
        }
        ToolHelper.clearPoint(stack, "Start");
        List<int[]> tiles = path(a, pos.getX(), pos.getZ());
        if (tiles.size() > MAX_LENGTH) {
            p.sendSystemMessage(Component.literal("✖ 線路が長すぎます（" + tiles.size() + "マス）。" + MAX_LENGTH + "マスまでです。")
                    .withStyle(ChatFormatting.RED));
            return InteractionResult.FAIL;
        }
        ServerLevel sl = p.serverLevel();
        int paved = 0, skipped = 0;
        for (int[] t : tiles) {
            BlockPos g = RoadPlanner.ground(sl, new BlockPos(t[0], 0, t[1]));
            if (g == null) {
                skipped++;
                continue;
            }
            if (sl.getBlockState(g.above()).getBlock() instanceof net.minecraft.world.level.block.BaseRailBlock) continue;
            BlockPos up = g.above();
            if (!sl.getBlockState(up).canBeReplaced() || !sl.getBlockState(g).isFaceSturdy(sl, g, net.minecraft.core.Direction.UP)) {
                skipped++;
                continue;
            }
            sl.setBlock(up, Blocks.RAIL.defaultBlockState(), 3);
            paved++;
        }
        for (Nation n : NationManager.get(sl).all()) {
            if (n.isIn(sl) && n.corePos.distSqr(pos) < 96 * 96) com.kobito.kingdom.nation.Trains.invalidate(n);
        }
        sl.playSound(null, pos, SoundEvents.METAL_PLACE, SoundSource.PLAYERS, 1.0f, 0.8f);
        p.sendSystemMessage(Component.literal("🚃 線路を " + paved + " マスしきました！ 国に駅があると、電車が走ります。"
                + (skipped > 0 ? "（建物や水があるところなど " + skipped + " マスはとばしました）" : ""))
                .withStyle(ChatFormatting.GREEN));
        return InteractionResult.CONSUME;
    }

    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (!player.isShiftKeyDown()) return InteractionResultHolder.pass(stack);
        if (player instanceof ServerPlayer p && ToolHelper.getPoint(stack, "Start") != null) {
            ToolHelper.clearPoint(stack, "Start");
            ToolHelper.bar(p, "スタートを取り消しました", ChatFormatting.GRAY);
        }
        return InteractionResultHolder.sidedSuccess(stack, level.isClientSide);
    }

    /** スタートをきめたあとは、ゴールまでの道を粒で見せる */
    @Override
    public void inventoryTick(ItemStack stack, Level level, Entity entity, int slot, boolean selected) {
        if (!selected || !(entity instanceof ServerPlayer p) || p.tickCount % 5 != 0) return;
        int[] a = ToolHelper.getPoint(stack, "Start");
        if (a == null) return;
        HitResult hit = p.pick(32, 1.0f, false);
        if (!(hit instanceof BlockHitResult bh) || hit.getType() != HitResult.Type.BLOCK) return;
        List<int[]> tiles = path(a, bh.getBlockPos().getX(), bh.getBlockPos().getZ());
        int color = tiles.size() > MAX_LENGTH ? 0xFF4040 : 0xA07040;
        for (int i = 0; i < tiles.size(); i += 2) {
            int[] t = tiles.get(i);
            if (Math.abs(t[0] - p.getX()) < 48 && Math.abs(t[1] - p.getZ()) < 48)
                ToolHelper.dot(p, ToolHelper.dust(color, 1.2f), t[0] + 0.5, t[1] + 0.5, 0.2);
        }
        ToolHelper.bar(p, "🚃 " + tiles.size() + "マス", tiles.size() > MAX_LENGTH ? ChatFormatting.RED : ChatFormatting.WHITE);
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.literal("地面を2回右クリック：スタートからゴールまで線路（レール）をしく").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("国に駅があると、ミニチュアの電車が走ります（" + MAX_LENGTH + "マスまで）").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("スニーク＋右クリック：スタートを取り消す").withStyle(ChatFormatting.DARK_GRAY));
    }
}
