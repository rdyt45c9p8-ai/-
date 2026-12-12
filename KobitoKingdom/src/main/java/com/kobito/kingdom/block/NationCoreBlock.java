package com.kobito.kingdom.block;

import com.kobito.kingdom.entity.FarmerEntity;
import com.kobito.kingdom.entity.KobitoEntity;
import com.kobito.kingdom.entity.PresidentEntity;
import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import com.kobito.kingdom.registry.ModBlocks;
import com.kobito.kingdom.registry.ModEntities;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.FarmBlock;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityTicker;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;

import javax.annotation.Nullable;

/** 建国の旗：置いた場所が新しい国の首都になる */
public class NationCoreBlock extends BaseEntityBlock {
    /** 旗の色（国の色にいちばん近い染料） */
    public static final net.minecraft.world.level.block.state.properties.IntegerProperty COLOR = MiniBuildingBlock.COLOR;

    public NationCoreBlock(Properties properties) {
        super(properties);
        registerDefaultState(stateDefinition.any().setValue(COLOR, 14));
    }

    @Override
    protected void createBlockStateDefinition(net.minecraft.world.level.block.state.StateDefinition.Builder<net.minecraft.world.level.block.Block, BlockState> builder) {
        builder.add(COLOR);
    }

    private static final net.minecraft.world.phys.shapes.VoxelShape SHAPE = net.minecraft.world.phys.shapes.Shapes.or(net.minecraft.world.level.block.Block.box(0, 0, 0, 16, 7, 16), net.minecraft.world.level.block.Block.box(4.4, 0, 3.4, 5.6, 16, 4.6));

    @Override
    @SuppressWarnings("deprecation")
    public net.minecraft.world.phys.shapes.VoxelShape getShape(BlockState state, net.minecraft.world.level.BlockGetter level,
                                                                BlockPos pos, net.minecraft.world.phys.shapes.CollisionContext ctx) {
        return SHAPE;
    }

    @Override
    public RenderShape getRenderShape(BlockState state) {
        return RenderShape.MODEL;
    }

    @Nullable
    @Override
    public BlockEntity newBlockEntity(BlockPos pos, BlockState state) {
        return new NationCoreBlockEntity(pos, state);
    }

    @Nullable
    @Override
    public <T extends BlockEntity> BlockEntityTicker<T> getTicker(Level level, BlockState state, BlockEntityType<T> type) {
        return level.isClientSide ? null
                : createTickerHelper(type, ModBlocks.NATION_CORE_BE.get(), NationCoreBlockEntity::serverTick);
    }

    @Override
    public void setPlacedBy(Level level, BlockPos pos, BlockState state, @Nullable LivingEntity placer, ItemStack stack) {
        super.setPlacedBy(level, pos, state, placer, stack);
        if (!(level instanceof ServerLevel sl)) return;
        if (!(level.getBlockEntity(pos) instanceof NationCoreBlockEntity be)) return;

        String custom = stack.hasCustomHoverName() ? stack.getHoverName().getString() : null;
        Nation n = found(sl, pos, be, custom);
        if (placer instanceof Player p) {   // 旗を置いた人が王様
            n.setOwner(p);
            NationManager.get(sl).setDirty();
            p.sendSystemMessage(Component.literal("🤴 あなたは " + n.name + " の王様です！ 「領地の杖」で領地を決められます。")
                    .withStyle(ChatFormatting.GOLD));
        }
    }

    /** 建国する（旗を置いたときと、/kobito found のとき） */
    public static Nation found(ServerLevel sl, BlockPos pos, NationCoreBlockEntity be, @Nullable String custom) {
        NationManager mgr = NationManager.get(sl);
        Nation n = mgr.create(sl, pos, custom);
        be.setNationId(n.id);

        buildFarm(sl, pos);

        // 最初の国民たち
        PresidentEntity president = KobitoEntity.spawnFor(ModEntities.PRESIDENT.get(), sl, n);
        if (president != null) n.presidentName = president.getKobitoName();
        for (int i = 0; i < 2; i++) {
            KobitoEntity.spawnFor(ModEntities.FARMER.get(), sl, n);
            KobitoEntity.spawnFor(ModEntities.SOLDIER.get(), sl, n);
            KobitoEntity.spawnFor(ModEntities.CITIZEN.get(), sl, n);
        }
        KobitoEntity.spawnFor(ModEntities.BUILDER.get(), sl, n);
        mgr.setDirty();

        NationManager.broadcast(sl.getServer(), Component.literal("🏰 新しい国 ").withStyle(ChatFormatting.YELLOW)
                .append(n.displayName())
                .append(Component.literal(" が建国されました！ 初代大統領は " + n.presidentName + " です。")
                        .withStyle(ChatFormatting.YELLOW)));
        return n;
    }

    /** 首都の東側に小さな畑をつくる */
    private static void buildFarm(ServerLevel level, BlockPos core) {
        int y = core.getY() - 1;
        for (int dx = 3; dx <= 7; dx++) {
            for (int dz = -2; dz <= 2; dz++) {
                BlockPos p = new BlockPos(core.getX() + dx, y, core.getZ() + dz);
                level.setBlock(p.above(2), Blocks.AIR.defaultBlockState(), 3);
                level.setBlock(p.above(), Blocks.AIR.defaultBlockState(), 3);
                if (level.getBlockState(p.below()).isAir()) level.setBlock(p.below(), Blocks.DIRT.defaultBlockState(), 3);
                if (dx == 5 && dz == 0) {
                    level.setBlock(p, Blocks.WATER.defaultBlockState(), 3);
                    continue;
                }
                level.setBlock(p, Blocks.FARMLAND.defaultBlockState().setValue(FarmBlock.MOISTURE, 7), 3);
                level.setBlock(p.above(), Blocks.WHEAT.defaultBlockState(), 3);
            }
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public InteractionResult use(BlockState state, Level level, BlockPos pos, Player player, InteractionHand hand, BlockHitResult hit) {
        if (!level.isClientSide && hand == InteractionHand.MAIN_HAND
                && level instanceof ServerLevel sl && level.getBlockEntity(pos) instanceof NationCoreBlockEntity be) {
            NationManager mgr = NationManager.get(sl);
            Nation n = mgr.getNation(be.getNationId());
            if (n != null) n.report(mgr).forEach(player::sendSystemMessage);
        }
        return InteractionResult.sidedSuccess(level.isClientSide);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onRemove(BlockState state, Level level, BlockPos pos, BlockState newState, boolean moving) {
        if (!state.is(newState.getBlock()) && level instanceof ServerLevel sl
                && level.getBlockEntity(pos) instanceof NationCoreBlockEntity be && be.getNationId() >= 0) {
            NationManager.get(sl).remove(sl.getServer(), be.getNationId());
        }
        super.onRemove(state, level, pos, newState, moving);
    }
}
