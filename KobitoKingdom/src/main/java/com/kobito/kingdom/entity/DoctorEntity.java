package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.BuildingType;
import com.kobito.kingdom.nation.Nation;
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

import javax.annotation.Nullable;
import java.util.EnumSet;

/** 医者：ケガをした同じ国の小人を見つけて治す */
public class DoctorEntity extends KobitoEntity {
    private static final String[] LINES = {
            "ケガをしたらすぐに来てね！",
            "手洗い、うがいをわすれずに。",
            "よく食べて、よくねるのがいちばんの薬だよ。",
            "戦争はケガ人がたくさん出るからいやだなあ…"
    };

    public DoctorEntity(EntityType<? extends DoctorEntity> type, Level level) {
        super(type, level);
    }

    @Override
    protected void addWorkGoals() {
        this.goalSelector.addGoal(1, new PanicGoal(this, 1.3));
        this.goalSelector.addGoal(2, new AvoidEntityGoal<>(this, SoldierEntity.class, 10.0f, 0.9, 1.25, this::isEnemy));
        this.goalSelector.addGoal(3, new AvoidEntityGoal<>(this, Monster.class, 8.0f, 0.9, 1.25));
        this.goalSelector.addGoal(4, new HealGoal(this));
    }

    @Override
    protected void setupEquipment(int color) {
        setItemSlot(EquipmentSlot.MAINHAND, new ItemStack(Items.GLISTERING_MELON_SLICE));
    }

    @Override
    public BlockPos homePos(Nation n) {
        Nation.Building h = n.nearestBuilding(BuildingType.HOSPITAL, blockPosition());
        return h != null ? h.center() : n.corePos;
    }

    @Override
    protected double homeRadius() {
        return 24.0;
    }

    @Override
    protected String getTitle() {
        return "医者";
    }

    @Override
    protected String greeting(@Nullable Nation nation) {
        return LINES[getRandom().nextInt(LINES.length)];
    }

    /** ケガ人をさがして治しに行くAI */
    static class HealGoal extends Goal {
        private final DoctorEntity doctor;
        private KobitoEntity patient;
        private int cooldown;
        private int ticks;

        HealGoal(DoctorEntity doctor) {
            this.doctor = doctor;
            setFlags(EnumSet.of(Flag.MOVE, Flag.LOOK));
        }

        @Override
        public boolean canUse() {
            if (doctor.isPassenger() || --cooldown > 0) return false;
            cooldown = 40;
            int nid = doctor.getNationId();
            KobitoEntity best = null;
            float worst = 0.95f;
            for (KobitoEntity k : doctor.level().getEntitiesOfClass(KobitoEntity.class, doctor.getBoundingBox().inflate(16),
                    e -> e.isAlive() && e != doctor && e.getNationId() == nid && nid >= 0 && !e.isPassenger())) {
                float ratio = k.getHealth() / k.getMaxHealth();
                if (ratio < worst) {
                    worst = ratio;
                    best = k;
                }
            }
            patient = best;
            return patient != null;
        }

        @Override
        public void start() {
            ticks = 0;
        }

        @Override
        public void tick() {
            ticks++;
            if (patient == null) return;
            doctor.getLookControl().setLookAt(patient, 30.0f, 30.0f);
            if (doctor.distanceToSqr(patient) < 2.5 * 2.5) {
                patient.heal(6.0f);
                doctor.swing(InteractionHand.MAIN_HAND);
                if (doctor.level() instanceof ServerLevel sl) {
                    sl.sendParticles(ParticleTypes.HEART, patient.getX(), patient.getY() + 1.0, patient.getZ(), 4, 0.3, 0.3, 0.3, 0.0);
                }
                patient = null;
                cooldown = 60;
                return;
            }
            if (ticks % 10 == 1) doctor.getNavigation().moveTo(patient, 1.1);
        }

        @Override
        public boolean canContinueToUse() {
            return patient != null && patient.isAlive() && ticks < 300;
        }

        @Override
        public void stop() {
            patient = null;
            doctor.getNavigation().stop();
        }
    }
}
