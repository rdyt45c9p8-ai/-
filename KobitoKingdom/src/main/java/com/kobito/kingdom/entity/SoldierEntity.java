package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.ai.goal.RangedAttackGoal;
import net.minecraft.world.entity.monster.RangedAttackMob;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.InteractionHand;
import com.kobito.kingdom.item.KobitoGunItem;
import com.kobito.kingdom.registry.ModItems;
import net.minecraft.world.entity.ai.goal.target.HurtByTargetGoal;
import net.minecraft.world.entity.ai.goal.target.NearestAttackableTargetGoal;
import net.minecraft.world.entity.monster.Creeper;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.EnumSet;

/** 軍人：国を守り、戦争になると敵の首都へ進軍する */
public class SoldierEntity extends KobitoEntity implements RangedAttackMob {

    private static final float SOLDIER_DAMAGE = 3.0f;

    public SoldierEntity(EntityType<? extends SoldierEntity> type, Level level) {
        super(type, level);
    }

    public static AttributeSupplier.Builder createSoldierAttributes() {
        return KobitoEntity.createAttributes()
                .add(Attributes.MAX_HEALTH, 16.0)
                .add(Attributes.MOVEMENT_SPEED, 0.3)
                .add(Attributes.ATTACK_DAMAGE, 1.0)
                .add(Attributes.ARMOR, 2.0);
    }

    @Override
    protected void addWorkGoals() {
        this.goalSelector.addGoal(2, new RangedAttackGoal(this, 1.0, 20, 30, 16.0f));
        this.goalSelector.addGoal(4, new MarchGoal(this));
        this.targetSelector.addGoal(1, new HurtByTargetGoal(this).setAlertOthers());
        this.targetSelector.addGoal(2, new NearestAttackableTargetGoal<>(this, KobitoEntity.class, 5, true, false, this::isEnemy));
        this.targetSelector.addGoal(3, new NearestAttackableTargetGoal<>(this, Monster.class, 10, true, false,
                e -> !(e instanceof Creeper)));
    }

    @Override
    protected void setupEquipment(int color) {
        setItemSlot(EquipmentSlot.MAINHAND, new ItemStack(ModItems.KOBITO_GUN.get()));
        setItemSlot(EquipmentSlot.HEAD, dyed(Items.LEATHER_HELMET, color));
        setItemSlot(EquipmentSlot.CHEST, dyed(Items.LEATHER_CHESTPLATE, color));
    }

    /** 銃で撃つ */
    @Override
    public void performRangedAttack(LivingEntity target, float power) {
        double dx = target.getX() - getX();
        double dy = target.getY(0.5) - (getEyeY() - 0.1);
        double dz = target.getZ() - getZ();
        KobitoGunItem.shoot(level(), this, dx, dy, dz, SOLDIER_DAMAGE, 3.0f);
        swing(InteractionHand.MAIN_HAND);
    }

    @Override
    protected String getTitle() {
        return "兵士";
    }

    @Override
    protected String greeting(@Nullable Nation nation) {
        if (nation == null) return "所属する国がありません！";
        if (nation.atWar()) return isDefender() ? "首都はぼくが守る！" : "敵の首都へ進軍だ！";
        return "異常なし！ 国の平和を守っています！";
    }

    @Override
    protected double homeRadius() {
        return 16.0;
    }

    /** 4人に1人は戦争中も首都を守る */
    public boolean isDefender() {
        return (getUUID().getLeastSignificantBits() & 3L) == 0L;
    }

    /** 4人に1人は軍事基地を守る（基地があるとき） */
    public boolean isBaseGuard() {
        return ((getUUID().getLeastSignificantBits() >> 2) & 3L) == 1L;
    }

    @Override
    public BlockPos homePos(Nation n) {
        if (isBaseGuard() && !n.bases.isEmpty()) {
            BlockPos base = Nation.nearest(n.bases, blockPosition());
            if (base != null) return base;
        }
        return n.corePos;
    }

    @Override
    public boolean shouldStayHome() {
        Nation n = getNation();
        return n == null || !n.atWar() || isDefender() || (isBaseGuard() && !n.bases.isEmpty());
    }

    @Override
    public void aiStep() {
        super.aiStep();
        // 軍事基地のそばでは、ケガが早く治る
        if (!level().isClientSide && tickCount % 100 == 50 && getHealth() < getMaxHealth()) {
            Nation n = getNation();
            if (n != null) {
                BlockPos base = Nation.nearest(n.bases, blockPosition());
                if (base != null && base.closerToCenterThan(position(), 12.0)) heal(2.0f);
            }
        }
    }

    /** 一番近い敵の首都 */
    @Nullable
    public BlockPos findEnemyCapital() {
        Nation n = getNation();
        if (n == null || !n.atWar() || !(level() instanceof ServerLevel sl)) return null;
        NationManager mgr = NationManager.get(sl);
        BlockPos best = null;
        double bestDist = Double.MAX_VALUE;
        for (int id : n.enemies) {
            Nation e = mgr.getNation(id);
            if (e == null || !e.isIn(level())) continue;
            double d = e.corePos.distSqr(blockPosition());
            if (d < bestDist) {
                bestDist = d;
                best = e.corePos;
            }
        }
        return best;
    }

    /** 戦争中に敵の首都へ向かうAI */
    static class MarchGoal extends Goal {
        private final SoldierEntity soldier;
        private BlockPos dest;
        private int recalc;

        MarchGoal(SoldierEntity soldier) {
            this.soldier = soldier;
            setFlags(EnumSet.of(Flag.MOVE));
        }

        @Override
        public boolean canUse() {
            if (soldier.isPassenger() || soldier.getTarget() != null || soldier.shouldStayHome()) return false;
            if (soldier.getRandom().nextInt(10) != 0) return false;
            dest = soldier.findEnemyCapital();
            return dest != null && dest.distSqr(soldier.blockPosition()) > 9;
        }

        @Override
        public void start() {
            recalc = 0;
        }

        @Override
        public void tick() {
            if (--recalc <= 0) {
                recalc = 40;
                dest = soldier.findEnemyCapital();
                if (dest != null) soldier.walkToward(dest, 1.0);
            }
        }

        @Override
        public boolean canContinueToUse() {
            return dest != null && soldier.getTarget() == null && !soldier.shouldStayHome()
                    && dest.distSqr(soldier.blockPosition()) > 6;
        }

        @Override
        public void stop() {
            soldier.getNavigation().stop();
        }
    }
}
