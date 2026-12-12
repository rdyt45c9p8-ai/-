package com.kobito.kingdom.item;

import com.kobito.kingdom.entity.DroneEntity;
import com.kobito.kingdom.registry.ModEntities;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.List;

/** カメラドローン（アイテム）：地面を右クリックすると、ドローンを置く */
public class DroneItem extends Item {
    public DroneItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext ctx) {
        Level level = ctx.getLevel();
        if (!(level instanceof ServerLevel sl)) return InteractionResult.SUCCESS;
        BlockPos pos = ctx.getClickedPos().relative(ctx.getClickedFace());
        DroneEntity d = ModEntities.DRONE.get().create(sl);
        if (d == null) return InteractionResult.FAIL;
        d.moveTo(pos.getX() + 0.5, pos.getY() + 0.05, pos.getZ() + 0.5, ctx.getRotation(), 0);
        sl.addFreshEntity(d);
        if (ctx.getPlayer() == null || !ctx.getPlayer().getAbilities().instabuild) ctx.getItemInHand().shrink(1);
        return InteractionResult.CONSUME;
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.literal("地面を右クリック：ドローンを置く").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("ドローンを右クリック：乗って空を飛ぶ（前後左右キーで移動）").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("ジャンプ：上昇　ダッシュキー：下降　スニーク：降りる").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("ドローンをスニーク＋右クリック：しまう").withStyle(ChatFormatting.DARK_GRAY));
    }
}
