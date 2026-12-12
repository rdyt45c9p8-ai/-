package com.kobito.kingdom.block;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;

import javax.annotation.Nullable;
import java.util.List;

/** 首都の近くに置くと、その国の施設になるブロック（軍事基地・港） */
public abstract class FacilityBlock extends Block {

    protected FacilityBlock(Properties properties) {
        super(properties);
    }

    /** この施設を入れておく国のリスト */
    protected abstract List<BlockPos> list(Nation n);

    /** 置けたときのメッセージ */
    protected abstract Component placedMessage(Nation n);

    /** ここに置いていいか（だめならその理由、いいならnull） */
    @Nullable
    protected String checkPlace(ServerLevel level, BlockPos pos) {
        return null;
    }

    /** ブロックが置かれたら（プレイヤーでも /setblock でも）、近くの国の施設にする */
    @Override
    @SuppressWarnings("deprecation")
    public void onPlace(BlockState state, Level level, BlockPos pos, BlockState oldState, boolean moving) {
        super.onPlace(state, level, pos, oldState, moving);
        if (state.is(oldState.getBlock()) || !(level instanceof ServerLevel sl)) return;
        NationManager mgr = NationManager.get(sl);
        Nation n = mgr.findNearest(sl, pos, 64);
        if (n == null || checkPlace(sl, pos) != null) return;
        if (!list(n).contains(pos)) list(n).add(pos.immutable());
        mgr.setDirty();
    }

    /** プレイヤーが置いたときは、うまくいったかどうかを教える */
    @Override
    public void setPlacedBy(Level level, BlockPos pos, BlockState state, @Nullable LivingEntity placer, ItemStack stack) {
        super.setPlacedBy(level, pos, state, placer, stack);
        if (!(level instanceof ServerLevel sl) || !(placer instanceof Player p)) return;
        Nation n = NationManager.get(sl).findNearest(sl, pos, 64);
        String problem = n == null ? "64ブロック以内に国がありません。先に「建国の旗」を置いてね。" : checkPlace(sl, pos);
        if (problem != null) p.sendSystemMessage(Component.literal(problem).withStyle(ChatFormatting.GRAY));
        else p.sendSystemMessage(placedMessage(n));
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onRemove(BlockState state, Level level, BlockPos pos, BlockState newState, boolean moving) {
        if (!state.is(newState.getBlock()) && level instanceof ServerLevel sl) {
            NationManager mgr = NationManager.get(sl);
            for (Nation n : mgr.all()) {
                if (list(n).remove(pos)) mgr.setDirty();
            }
        }
        super.onRemove(state, level, pos, newState, moving);
    }
}
