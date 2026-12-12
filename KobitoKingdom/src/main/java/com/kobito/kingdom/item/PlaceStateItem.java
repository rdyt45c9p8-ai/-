package com.kobito.kingdom.item;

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
import org.jetbrains.annotations.Nullable;

import java.util.List;
import java.util.function.Function;

/** 右クリックで、向きに合わせたブロック（飾り・城壁など）を置くアイテム */
public class PlaceStateItem extends Item {
    private final Function<Direction, BlockState> state;
    private final String hint;

    /** state：プレイヤーのほうを向いた向きから、置くブロックを決める */
    public PlaceStateItem(Function<Direction, BlockState> state, String hint, Properties properties) {
        super(properties);
        this.state = state;
        this.hint = hint;
    }

    @Override
    public InteractionResult useOn(UseOnContext ctx) {
        Level level = ctx.getLevel();
        BlockPos pos = ctx.getClickedPos();
        if (!level.getBlockState(pos).canBeReplaced(new BlockPlaceContext(ctx))) pos = pos.relative(ctx.getClickedFace());
        Player player = ctx.getPlayer();
        BlockState s = state.apply(ctx.getHorizontalDirection().getOpposite());
        if (level.isOutsideBuildHeight(pos) || !level.getBlockState(pos).canBeReplaced() || !s.canSurvive(level, pos)) {
            return InteractionResult.FAIL;
        }
        if (!level.isClientSide) {
            level.setBlock(pos, s, 3);
            SoundType sound = s.getSoundType();
            level.playSound(null, pos, sound.getPlaceSound(), SoundSource.BLOCKS, (sound.getVolume() + 1.0f) / 2.0f, sound.getPitch() * 0.8f);
            if (player == null || !player.getAbilities().instabuild) ctx.getItemInHand().shrink(1);
        }
        return InteractionResult.sidedSuccess(level.isClientSide);
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        if (!hint.isEmpty()) tooltip.add(Component.literal(hint).withStyle(ChatFormatting.GRAY));
    }
}
