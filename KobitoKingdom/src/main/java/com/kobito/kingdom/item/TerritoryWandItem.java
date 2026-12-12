package com.kobito.kingdom.item;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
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

import javax.annotation.Nullable;
import java.util.List;

/**
 * 領地の杖：地面を2回右クリックすると、その2つを角にした四角形が自分の国の領地になる。
 * 持っているあいだは、近くの国の領地の線が見える。スニークしながら右クリックで、領地をもとにもどす。
 */
public class TerritoryWandItem extends Item {
    public static final int MIN_SIZE = 16, MAX_SIZE = 160;

    public TerritoryWandItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext ctx) {
        if (ctx.getPlayer() == null || ctx.getPlayer().isShiftKeyDown()) return InteractionResult.PASS;
        if (!(ctx.getPlayer() instanceof ServerPlayer p)) return InteractionResult.SUCCESS;
        ItemStack stack = ctx.getItemInHand();
        BlockPos pos = ctx.getClickedPos();
        int[] c1 = ToolHelper.getPoint(stack, "Corner");
        if (c1 == null) {
            ToolHelper.setPoint(stack, "Corner", pos.getX(), pos.getZ());
            p.sendSystemMessage(Component.literal("🚩 1つめの角をきめました（" + pos.getX() + ", " + pos.getZ()
                    + "）。もう1つの角を右クリックしてください。").withStyle(ChatFormatting.YELLOW));
            p.level().playSound(null, pos, SoundEvents.NOTE_BLOCK_CHIME.value(), SoundSource.PLAYERS, 1.0f, 1.2f);
            return InteractionResult.CONSUME;
        }
        ToolHelper.clearPoint(stack, "Corner");
        ServerLevel sl = p.serverLevel();
        NationManager mgr = NationManager.get(sl);
        Nation n = mgr.playerNation(p, true);
        if (n == null) {
            p.sendSystemMessage(Component.literal("近くに、あなたの国がありません。先に「建国の旗」を置いてね。").withStyle(ChatFormatting.RED));
            return InteractionResult.FAIL;
        }
        int x0 = Math.min(c1[0], pos.getX()), x1 = Math.max(c1[0], pos.getX());
        int z0 = Math.min(c1[1], pos.getZ()), z1 = Math.max(c1[1], pos.getZ());
        String problem = check(mgr, n, x0, z0, x1, z1);
        if (problem != null) {
            p.sendSystemMessage(Component.literal("✖ " + problem).withStyle(ChatFormatting.RED));
            return InteractionResult.FAIL;
        }
        n.territorySet = true;
        com.kobito.kingdom.nation.Walls.reset(n);
        n.terrMinX = x0;
        n.terrMinZ = z0;
        n.terrMaxX = x1;
        n.terrMaxZ = z1;
        mgr.setDirty();
        sl.playSound(null, pos, SoundEvents.PLAYER_LEVELUP, SoundSource.PLAYERS, 0.8f, 1.0f);
        NationManager.broadcast(sl.getServer(), Component.literal("🗺 ").withStyle(ChatFormatting.AQUA).append(n.displayName())
                .append(Component.literal(" の領地がきまりました！ (" + x0 + ", " + z0 + ") 〜 (" + x1 + ", " + z1 + ") "
                        + (x1 - x0 + 1) + "×" + (z1 - z0 + 1) + "ブロック").withStyle(ChatFormatting.AQUA)));
        return InteractionResult.CONSUME;
    }

    /** 領地にしていいか（いいならnull） */
    @Nullable
    private static String check(NationManager mgr, Nation n, int x0, int z0, int x1, int z1) {
        int w = x1 - x0 + 1, h = z1 - z0 + 1;
        if (w < MIN_SIZE || h < MIN_SIZE) return "領地が小さすぎます（" + w + "×" + h + "）。たても横も " + MIN_SIZE + " ブロック以上にしてね。";
        if (w > MAX_SIZE || h > MAX_SIZE) return "領地が大きすぎます（" + w + "×" + h + "）。たても横も " + MAX_SIZE + " ブロックまでです。";
        int kx = n.corePos.getX(), kz = n.corePos.getZ();
        if (kx < x0 || kx > x1 || kz < z0 || kz > z1) return "首都（建国の旗）が領地の中に入るようにしてね。";
        for (Nation o : mgr.all()) {
            if (o.id == n.id || !o.dimension.equals(n.dimension)) continue;
            int ox = o.corePos.getX(), oz = o.corePos.getZ();
            if (ox >= x0 && ox <= x1 && oz >= z0 && oz <= z1) return o.name + " の首都が入っています。";
            if (o.territorySet && x0 <= o.terrMaxX && x1 >= o.terrMinX && z0 <= o.terrMaxZ && z1 >= o.terrMinZ)
                return o.name + " の領地とかさなっています。";
        }
        return null;
    }

    /** スニークしながら右クリック：選びかけの角を取り消す。もう一度で、領地をもとの大きさにもどす */
    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (!player.isShiftKeyDown()) return InteractionResultHolder.pass(stack);
        if (player instanceof ServerPlayer p) {
            if (ToolHelper.getPoint(stack, "Corner") != null) {
                ToolHelper.clearPoint(stack, "Corner");
                ToolHelper.bar(p, "角の選択を取り消しました", ChatFormatting.GRAY);
            } else {
                NationManager mgr = NationManager.get(p.serverLevel());
                Nation n = mgr.playerNation(p, false);
                if (n != null && n.territorySet && (n.isOwner(p) || p.hasPermissions(2))) {
                    n.territorySet = false;
                    mgr.setDirty();
                    p.sendSystemMessage(Component.literal("🗺 " + n.name + " の領地を、首都のまわり " + (Nation.DEFAULT_TERRITORY * 2 + 1)
                            + "×" + (Nation.DEFAULT_TERRITORY * 2 + 1) + " ブロックにもどしました。").withStyle(ChatFormatting.AQUA));
                }
            }
        }
        return InteractionResultHolder.sidedSuccess(stack, level.isClientSide);
    }

    /** 持っているあいだ、領地の線を見せる */
    @Override
    public void inventoryTick(ItemStack stack, Level level, Entity entity, int slot, boolean selected) {
        if (!selected || !(entity instanceof ServerPlayer p) || p.tickCount % 10 != 0) return;
        ToolHelper.showTerritories(p);
        int[] c1 = ToolHelper.getPoint(stack, "Corner");
        if (c1 != null) {
            for (int i = 0; i < 6; i++) ToolHelper.dot(p, ToolHelper.dust(0xFFFF40, 2.0f), c1[0] + 0.5, c1[1] + 0.5, 0.3 + i * 0.5);
        }
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.literal("地面を2回右クリックして、領地の角を2つきめる").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("持っていると、国の領地の線が見える").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("スニーク＋右クリック：取り消し／もとの領地にもどす").withStyle(ChatFormatting.DARK_GRAY));
    }
}
