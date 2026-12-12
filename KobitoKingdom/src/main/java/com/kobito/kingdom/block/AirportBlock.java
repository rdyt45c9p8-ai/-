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

/** 空港：首都から64ブロック以内に置くと、その国の空港になる */
public class AirportBlock extends Block {

    public AirportBlock(Properties properties) {
        super(properties);
    }

    private static final net.minecraft.world.phys.shapes.VoxelShape SHAPE = net.minecraft.world.level.block.Block.box(0, 0, 0, 16, 5, 16);

    @Override
    @SuppressWarnings("deprecation")
    public net.minecraft.world.phys.shapes.VoxelShape getShape(BlockState state, net.minecraft.world.level.BlockGetter level,
                                                                BlockPos pos, net.minecraft.world.phys.shapes.CollisionContext ctx) {
        return SHAPE;
    }

    @Override
    public void setPlacedBy(Level level, BlockPos pos, BlockState state, @Nullable LivingEntity placer, ItemStack stack) {
        super.setPlacedBy(level, pos, state, placer, stack);
        if (!(level instanceof ServerLevel sl)) return;
        NationManager mgr = NationManager.get(sl);
        Nation n = mgr.findNearest(sl, pos, 64);
        if (n == null) {
            if (placer instanceof Player p) {
                p.sendSystemMessage(Component.literal("64ブロック以内に国がありません。先に「建国の旗」を置いてね。")
                        .withStyle(ChatFormatting.GRAY));
            }
            return;
        }
        if (!n.airports.contains(pos)) n.airports.add(pos.immutable());
        mgr.setDirty();
        if (placer instanceof Player p) {
            p.sendSystemMessage(Component.literal("✈ ").append(n.displayName())
                    .append(Component.literal(" に空港ができました！ もうすぐパイロットがやってきます。")
                            .withStyle(ChatFormatting.AQUA)));
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onRemove(BlockState state, Level level, BlockPos pos, BlockState newState, boolean moving) {
        if (!state.is(newState.getBlock()) && level instanceof ServerLevel sl) {
            NationManager mgr = NationManager.get(sl);
            for (Nation n : mgr.all()) {
                if (n.airports.remove(pos)) mgr.setDirty();
            }
        }
        super.onRemove(state, level, pos, newState, moving);
    }
}
