package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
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
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.CropBlock;
import net.minecraft.world.level.block.state.BlockState;

import javax.annotation.Nullable;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;

/** 農家：首都のまわりの畑で作物を育てて収穫し、国の食料をふやす */
public class FarmerEntity extends KobitoEntity {

    public FarmerEntity(EntityType<? extends FarmerEntity> type, Level level) {
        super(type, level);
    }

    @Override
    protected void addWorkGoals() {
        this.goalSelector.addGoal(1, new PanicGoal(this, 1.3));
        this.goalSelector.addGoal(2, new AvoidEntityGoal<>(this, SoldierEntity.class, 10.0f, 0.9, 1.25, this::isEnemy));
        this.goalSelector.addGoal(3, new AvoidEntityGoal<>(this, Monster.class, 8.0f, 0.9, 1.25));
        this.goalSelector.addGoal(4, new FarmGoal(this));
    }

    @Override
    protected void setupEquipment(int color) {
        setItemSlot(EquipmentSlot.MAINHAND, new ItemStack(Items.IRON_HOE));
    }

    @Override
    protected String getTitle() {
        return "農家";
    }

    @Override
    protected String greeting(@Nullable Nation nation) {
        if (nation == null) return "畑を耕すよ！";
        return "小麦がよく育ってるよ！ 国の食料はいま " + nation.food + " だよ。";
    }

    /** 作物を探して、育てる・収穫する・植えるAI */
    static class FarmGoal extends Goal {
        private final FarmerEntity farmer;
        private BlockPos target;
        private int cooldown;
        private int ticks;

        FarmGoal(FarmerEntity farmer) {
            this.farmer = farmer;
            setFlags(EnumSet.of(Flag.MOVE, Flag.LOOK));
        }

        @Override
        public boolean canUse() {
            if (farmer.isPassenger() || farmer.getTarget() != null) return false;
            if (cooldown > 0) {
                cooldown--;
                return false;
            }
            cooldown = 40;
            target = findWork();
            return target != null;
        }

        @Nullable
        private BlockPos findWork() {
            Level level = farmer.level();
            Nation n = farmer.getNation();
            BlockPos center = (n != null && n.isIn(level)) ? n.corePos : farmer.blockPosition();
            if (!level.isLoaded(center) || center.distSqr(farmer.blockPosition()) > 40 * 40) return null;
            List<BlockPos> mature = new ArrayList<>();
            List<BlockPos> other = new ArrayList<>();
            for (BlockPos p : BlockPos.betweenClosed(center.offset(-12, -3, -12), center.offset(12, 3, 12))) {
                BlockState s = level.getBlockState(p);
                if (s.getBlock() instanceof CropBlock crop) {
                    if (crop.isMaxAge(s)) mature.add(p.immutable());
                    else other.add(p.immutable());
                } else if (s.is(Blocks.FARMLAND) && level.getBlockState(p.above()).isAir()) {
                    other.add(p.above().immutable()); // 何も植わっていない畑
                }
            }
            if (!mature.isEmpty()) return mature.get(farmer.getRandom().nextInt(mature.size()));
            if (!other.isEmpty()) return other.get(farmer.getRandom().nextInt(other.size()));
            return null;
        }

        @Override
        public void start() {
            ticks = 0;
        }

        @Override
        public void tick() {
            if (target == null) return;
            ticks++;
            farmer.getLookControl().setLookAt(target.getX() + 0.5, target.getY() + 0.5, target.getZ() + 0.5);
            if (target.closerToCenterThan(farmer.position(), 2.0)) {
                work();
                target = null;
                return;
            }
            if (ticks % 20 == 1) {
                farmer.getNavigation().moveTo(target.getX() + 0.5, target.getY(), target.getZ() + 0.5, 0.8);
            }
        }

        private void work() {
            Level level = farmer.level();
            if (!(level instanceof ServerLevel sl)) return;
            BlockState s = level.getBlockState(target);
            Nation n = farmer.getNation();
            if (s.getBlock() instanceof CropBlock crop) {
                if (crop.isMaxAge(s)) {
                    level.destroyBlock(target, false);
                    level.setBlock(target, crop.defaultBlockState(), 3);
                    if (n != null) {
                        n.food += 3;
                        NationManager.get(sl).setDirty();
                    }
                } else {
                    crop.growCrops(level, target, s);
                    sl.sendParticles(ParticleTypes.HAPPY_VILLAGER,
                            target.getX() + 0.5, target.getY() + 0.5, target.getZ() + 0.5, 6, 0.3, 0.3, 0.3, 0.0);
                }
            } else if (s.isAir() && level.getBlockState(target.below()).is(Blocks.FARMLAND)) {
                level.setBlock(target, Blocks.WHEAT.defaultBlockState(), 3);
            }
            farmer.swing(InteractionHand.MAIN_HAND);
        }

        @Override
        public boolean canContinueToUse() {
            return target != null && ticks < 300 && farmer.getTarget() == null;
        }

        @Override
        public void stop() {
            target = null;
            farmer.getNavigation().stop();
        }
    }
}
