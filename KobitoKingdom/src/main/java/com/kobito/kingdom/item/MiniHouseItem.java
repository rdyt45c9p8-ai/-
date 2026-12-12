package com.kobito.kingdom.item;

import com.kobito.kingdom.block.MiniBuildingBlock;
import com.kobito.kingdom.block.MiniKind;
import com.kobito.kingdom.registry.ModBlocks;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockState;

import javax.annotation.Nullable;
import java.util.List;

/**
 * ミニチュアの家（一軒家・戸建て・マンション・ビル・タワマン）。好きなところに置ける。
 * 置くと、入口がプレイヤーのほうを向く。染料で右クリックすると、屋根の色が変わる。
 */
public class MiniHouseItem extends Item {
    /** 屋根の色（染料の番号）。はじめは赤 */
    public static final int DEFAULT_COLOR = 14;

    private final MiniKind kind;

    public MiniHouseItem(MiniKind kind, Properties properties) {
        super(properties);
        this.kind = kind;
    }

    public MiniKind getKind() {
        return kind;
    }

    @Override
    public InteractionResult useOn(UseOnContext ctx) {
        Level level = ctx.getLevel();
        BlockPos pos = ctx.getClickedPos();
        if (!level.getBlockState(pos).canBeReplaced(new BlockPlaceContext(ctx))) pos = pos.relative(ctx.getClickedFace());
        Player player = ctx.getPlayer();
        for (int i = 0; i < kind.height; i++) {
            BlockPos p = pos.above(i);
            if (level.isOutsideBuildHeight(p) || !level.getBlockState(p).canBeReplaced()) {
                if (player != null && !level.isClientSide) {
                    player.displayClientMessage(Component.literal(kind.label + "は高さが " + kind.height
                            + " ブロックあるので、ここには置けません").withStyle(ChatFormatting.RED), true);
                }
                return InteractionResult.FAIL;
            }
        }
        if (!level.isClientSide) {
            Direction facing = ctx.getHorizontalDirection().getOpposite();
            BlockState base = ModBlocks.MINI_BUILDING.get().defaultBlockState()
                    .setValue(MiniBuildingBlock.FACING, facing)
                    .setValue(MiniBuildingBlock.KIND, kind)
                    .setValue(MiniBuildingBlock.COLOR, DEFAULT_COLOR);
            for (int i = 0; i < kind.height; i++) {
                level.setBlock(pos.above(i), base.setValue(MiniBuildingBlock.PART, i), 3);
            }
            SoundType sound = base.getSoundType();
            level.playSound(null, pos, sound.getPlaceSound(), SoundSource.BLOCKS, (sound.getVolume() + 1.0f) / 2.0f, sound.getPitch() * 0.8f);
            if (player == null || !player.getAbilities().instabuild) ctx.getItemInHand().shrink(1);
        }
        return InteractionResult.sidedSuccess(level.isClientSide);
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.literal("高さ " + kind.height + " ブロック・" + (kind.isHome() ? kind.capacity + "人が住めるミニチュア"
                : "飾りのミニチュア")).withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("染料を持って右クリックすると、屋根の色が変わります").withStyle(ChatFormatting.DARK_GRAY));
    }
}
