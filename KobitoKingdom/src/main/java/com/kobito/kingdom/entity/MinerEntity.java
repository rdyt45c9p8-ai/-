package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.BlockParticleOption;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.ai.goal.AvoidEntityGoal;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.ai.goal.PanicGoal;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.Heightmap;

import javax.annotation.Nullable;
import java.util.EnumSet;

/**
 * 鉱夫：首都のまわりで地面をほって、鉱石を見つけてお金にする。
 * （ワールドのブロックはこわさない）
 */
public class MinerEntity extends KobitoEntity {

    public MinerEntity(EntityType<? extends MinerEntity> type, Level level) {
        super(type, level);
    }

    @Override
    protected void addWorkGoals() {
        this.goalSelector.addGoal(1, new PanicGoal(this, 1.3));
        this.goalSelector.addGoal(2, new AvoidEntityGoal<>(this, SoldierEntity.class, 10.0f, 0.9, 1.25, this::isEnemy));
        this.goalSelector.addGoal(3, new AvoidEntityGoal<>(this, Monster.class, 6.0f, 0.9, 1.25));
        this.goalSelector.addGoal(4, new DigGoal(this));
    }

    @Override
    protected void setupEquipment(int color) {
        setItemSlot(EquipmentSlot.MAINHAND, new ItemStack(Items.IRON_PICKAXE));
        setItemSlot(EquipmentSlot.HEAD, new ItemStack(Items.IRON_HELMET));
    }

    @Override
    protected String getTitle() {
        return "鉱夫";
    }

    @Override
    protected String greeting(@Nullable Nation nation) {
        return getRandom().nextBoolean() ? "今日はダイヤが見つかるかな？" : "ほればほるほど、国がゆたかになるんだ！";
    }

    /** 地面をほるAI */
    static class DigGoal extends Goal {
        private final MinerEntity miner;
        private BlockPos spot;
        private int cooldown = 100;
        private int ticks;
        private int hits;

        DigGoal(MinerEntity miner) {
            this.miner = miner;
            setFlags(EnumSet.of(Flag.MOVE, Flag.LOOK));
        }

        @Override
        public boolean canUse() {
            if (miner.isPassenger() || miner.getTarget() != null || --cooldown > 0) return false;
            cooldown = 300 + miner.getRandom().nextInt(300);
            Nation n = miner.getNation();
            BlockPos center = n != null && n.isIn(miner.level()) ? n.corePos : miner.blockPosition();
            int x = center.getX() + miner.getRandom().nextInt(25) - 12;
            int z = center.getZ() + miner.getRandom().nextInt(25) - 12;
            if (!miner.level().isLoaded(new BlockPos(x, 0, z))) return false;
            spot = new BlockPos(x, miner.level().getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, x, z) - 1, z);
            return miner.level().getFluidState(spot).isEmpty();
        }

        @Override
        public void start() {
            ticks = 0;
            hits = 0;
        }

        @Override
        public void tick() {
            ticks++;
            miner.getLookControl().setLookAt(spot.getX() + 0.5, spot.getY() + 0.5, spot.getZ() + 0.5);
            if (!spot.above().closerToCenterThan(miner.position(), 2.2)) {
                if (ticks % 20 == 1) miner.getNavigation().moveTo(spot.getX() + 0.5, spot.getY() + 1, spot.getZ() + 0.5, 0.9);
                return;
            }
            if (ticks % 12 != 0 || !(miner.level() instanceof ServerLevel sl)) return;
            BlockState ground = sl.getBlockState(spot);
            miner.swing(InteractionHand.MAIN_HAND);
            sl.sendParticles(new BlockParticleOption(ParticleTypes.BLOCK, ground), spot.getX() + 0.5, spot.getY() + 1.0,
                    spot.getZ() + 0.5, 8, 0.3, 0.1, 0.3, 0.1);
            sl.playSound(null, spot, ground.getSoundType().getHitSound(), SoundSource.BLOCKS, 0.8f, 0.9f);
            if (++hits >= 6) finish(sl);
        }

        private void finish(ServerLevel sl) {
            Nation n = miner.getNation();
            spot = null;
            if (n == null) return;
            if (miner.getRandom().nextInt(12) == 0) {
                n.money += 15;
                sl.playSound(null, miner.blockPosition(), SoundEvents.PLAYER_LEVELUP, SoundSource.NEUTRAL, 0.8f, 1.3f);
                sl.sendParticles(ParticleTypes.TOTEM_OF_UNDYING, miner.getX(), miner.getY() + 1.0, miner.getZ(), 20, 0.4, 0.5, 0.4, 0.2);
                NationManager.tellNearby(sl, miner.position(), 48, Component.literal("💎 ").append(n.displayName())
                        .append(Component.literal(" の鉱夫 " + miner.getKobitoName() + " がダイヤモンドを見つけました！（お金+15）")
                                .withStyle(ChatFormatting.AQUA)));
            } else {
                n.money += 2;
            }
            NationManager.get(sl).setDirty();
        }

        @Override
        public boolean canContinueToUse() {
            return spot != null && ticks < 400 && miner.getTarget() == null;
        }

        @Override
        public void stop() {
            spot = null;
            miner.getNavigation().stop();
        }
    }
}
