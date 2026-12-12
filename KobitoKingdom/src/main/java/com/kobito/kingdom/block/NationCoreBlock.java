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
    /** 旗のもよう */
    public static final net.minecraft.world.level.block.state.properties.IntegerProperty PATTERN =
            net.minecraft.world.level.block.state.properties.IntegerProperty.create("pattern", 0, 5);

    public NationCoreBlock(Properties properties) {
        super(properties);
        registerDefaultState(stateDefinition.any().setValue(COLOR, 14).setValue(PATTERN, 0));
    }

    @Override
    protected void createBlockStateDefinition(net.minecraft.world.level.block.state.StateDefinition.Builder<net.minecraft.world.level.block.Block, BlockState> builder) {
        builder.add(COLOR, PATTERN);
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
            if (n != null && !design(sl, mgr, n, pos, player, player.getItemInHand(hand))) n.report(mgr).forEach(player::sendSystemMessage);
        }
        return InteractionResult.sidedSuccess(level.isClientSide);
    }

    /**
     * 王様が首都の旗をアイテムで右クリックすると、国をデザインできる。
     * 染料：国の色　紙：旗のもよう　名前をつけた名札：国の名前
     */
    private static boolean design(ServerLevel level, NationManager mgr, Nation n, BlockPos pos, Player player, net.minecraft.world.item.ItemStack held) {
        boolean dye = held.getItem() instanceof net.minecraft.world.item.DyeItem;
        boolean paper = held.is(net.minecraft.world.item.Items.PAPER);
        boolean tag = held.is(net.minecraft.world.item.Items.NAME_TAG);
        if (!dye && !paper && !tag) return false;
        if (!n.isOwner(player) && !player.hasPermissions(2)) {
            player.displayClientMessage(net.minecraft.network.chat.Component.literal("🏳 国のデザインを変えられるのは王様（"
                    + (n.ownerName.isEmpty() ? "まだいません" : n.ownerName) + "）だけです").withStyle(net.minecraft.ChatFormatting.RED), true);
            return true;
        }
        String msg;
        if (dye) {
            net.minecraft.world.item.DyeColor c = ((net.minecraft.world.item.DyeItem) held.getItem()).getDyeColor();
            n.color = c.getTextColor();
            msg = "国の色を変えました";
        } else if (paper) {
            n.flagPattern = (n.flagPattern + 1) % Nation.FLAG_PATTERNS.length;
            msg = "旗のもようを「" + Nation.FLAG_PATTERNS[n.flagPattern] + "」にしました（紙で右クリックするたびに変わります）";
        } else {
            if (!held.hasCustomHoverName()) {
                player.displayClientMessage(net.minecraft.network.chat.Component.literal("🏷 名札に金床で名前をつけてから、旗を右クリックしてね")
                        .withStyle(net.minecraft.ChatFormatting.YELLOW), true);
                return true;
            }
            String old = n.name;
            String name = held.getHoverName().getString().trim();
            if (name.length() > 16) name = name.substring(0, 16);
            n.name = name;
            n.log(level, "国の名前を「" + old + "」から「" + name + "」に変えました");
            msg = "国の名前を「" + old + "」から「" + name + "」に変えました";
            if (!player.getAbilities().instabuild) held.shrink(1);
        }
        mgr.setDirty();
        BlockState st = level.getBlockState(pos);
        if (st.hasProperty(PATTERN)) {
            level.setBlock(pos, st.setValue(PATTERN, n.flagPattern)
                    .setValue(COLOR, com.kobito.kingdom.nation.HouseBuilder.dyeFor(n.color).getId()), 3);
        }
        level.playSound(null, pos, net.minecraft.sounds.SoundEvents.DYE_USE, net.minecraft.sounds.SoundSource.BLOCKS, 1.0f, 1.0f);
        level.sendParticles(net.minecraft.core.particles.ParticleTypes.HAPPY_VILLAGER, pos.getX() + 0.5, pos.getY() + 1.1, pos.getZ() + 0.5, 8, 0.3, 0.3, 0.3, 0);
        NationManager.broadcast(level.getServer(), net.minecraft.network.chat.Component.literal("🏳 ")
                .append(n.displayName()).append(net.minecraft.network.chat.Component.literal("：" + msg)
                        .withStyle(net.minecraft.ChatFormatting.AQUA)));
        return true;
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
