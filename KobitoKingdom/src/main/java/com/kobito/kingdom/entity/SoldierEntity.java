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
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import java.util.UUID;

import javax.annotation.Nullable;
import java.util.EnumSet;

/** 軍人：国を守り、戦争になると敵の首都へ進軍する */
public class SoldierEntity extends KobitoEntity implements RangedAttackMob {

    private static final float SOLDIER_DAMAGE = 3.0f;
    /** 金インゴットで雇ったときに、守ってくれる時間（5分） */
    private static final int GUARD_TIME = 6000;

    @Nullable
    private UUID guardOwner;
    private int guardTicks;
    private int grenadeCooldown;
    /** 命令の杖で命令された場所（そこへ行って守る） */
    @Nullable
    private BlockPos orderPos;
    private int orderTicks;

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
        this.goalSelector.addGoal(3, new GuardGoal(this));
        this.goalSelector.addGoal(3, new OrderGoal(this));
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
        // 遠くの敵の小人には、ときどき手りゅう弾を投げる（近くに仲間がいないときだけ）
        if (grenadeCooldown <= 0 && target instanceof KobitoEntity && distanceToSqr(target) > 36
                && getRandom().nextInt(8) == 0 && level().getEntitiesOfClass(KobitoEntity.class,
                target.getBoundingBox().inflate(4.0), k -> k.getNationId() == getNationId()).isEmpty()) {
            GrenadeEntity g = new GrenadeEntity(level(), this);
            double dist = Math.sqrt(dx * dx + dz * dz);
            g.shoot(dx, dy + dist * 0.2, dz, 1.0f, 2.0f);
            level().addFreshEntity(g);
            playSound(SoundEvents.SNOWBALL_THROW, 1.0f, 0.6f);
            grenadeCooldown = 200;
            swing(InteractionHand.MAIN_HAND);
            return;
        }
        KobitoGunItem.shoot(level(), this, dx, dy, dz, SOLDIER_DAMAGE, 3.0f);
        swing(InteractionHand.MAIN_HAND);
    }

    @Override
    protected boolean sleepsAtNight() {
        return false;
    }

    @Override
    protected InteractionResult mobInteract(Player player, InteractionHand hand) {
        ItemStack held = player.getItemInHand(hand);
        if (hand != InteractionHand.MAIN_HAND || !held.is(Items.GOLD_INGOT) || getNationId() < 0)
            return super.mobInteract(player, hand);
        if (!level().isClientSide) {
            Nation n = getNation();
            if (n != null && n.atWar() && isDefender()) {
                player.sendSystemMessage(Component.literal("<" + kobitoName + "> ごめんね、いまは首都を守らないといけないんだ！")
                        .withStyle(Style.EMPTY.withColor(n.color)));
                return InteractionResult.CONSUME;
            }
            if (!player.getAbilities().instabuild) held.shrink(1);
            guardOwner = player.getUUID();
            guardTicks = GUARD_TIME;
            if (n != null) {
                n.money += 5;
                if (level() instanceof ServerLevel sl) NationManager.get(sl).setDirty();
            }
            playSound(SoundEvents.VILLAGER_YES, 1.0f, 1.0f);
            player.sendSystemMessage(Component.literal("<" + kobitoName + "> 了解！ 5分間、あなたの護衛をします！")
                    .withStyle(Style.EMPTY.withColor(n == null ? 0xFFFFFF : n.color)));
        }
        return InteractionResult.sidedSuccess(level().isClientSide);
    }

    /** 集合の笛：ticks のあいだ player を守る（0なら護衛をやめて国へ帰る） */
    public void guard(Player player, int ticks) {
        guardOwner = player.getUUID();
        guardTicks = ticks;
        if (ticks == 0) setTarget(null);
    }

    @Nullable
    /** 命令の杖：pos へ行ってそこを守る（ticks のあいだ）。pos が null なら命令を取り消す */
    public void order(@Nullable BlockPos pos, int ticks) {
        orderPos = pos == null ? null : pos.immutable();
        orderTicks = pos == null ? 0 : ticks;
        if (pos != null) setTarget(null);
    }

    @Nullable
    public BlockPos orderPos() {
        return orderTicks > 0 ? orderPos : null;
    }

    public Player guardedPlayer() {
        if (guardOwner == null || guardTicks <= 0) return null;
        Player p = level().getPlayerByUUID(guardOwner);
        return p != null && p.isAlive() && !p.isSpectator() ? p : null;
    }

    @Override
    public void addAdditionalSaveData(CompoundTag tag) {
        super.addAdditionalSaveData(tag);
        if (orderPos != null && orderTicks > 0) {
            tag.putLong("OrderPos", orderPos.asLong());
            tag.putInt("OrderTicks", orderTicks);
        }
        if (guardOwner != null && guardTicks > 0) {
            tag.putUUID("GuardOwner", guardOwner);
            tag.putInt("GuardTicks", guardTicks);
        }
    }

    @Override
    public void readAdditionalSaveData(CompoundTag tag) {
        super.readAdditionalSaveData(tag);
        if (tag.contains("OrderPos")) {
            orderPos = BlockPos.of(tag.getLong("OrderPos"));
            orderTicks = tag.getInt("OrderTicks");
        }
        if (tag.hasUUID("GuardOwner")) {
            guardOwner = tag.getUUID("GuardOwner");
            guardTicks = tag.getInt("GuardTicks");
        }
    }

    @Override
    protected String getTitle() {
        return "兵士";
    }

    @Override
    protected String greeting(@Nullable Nation nation) {
        if (nation == null) return "所属する国がありません！";
        if (orderPos() != null) return "命令どおり、" + orderPos.getX() + ", " + orderPos.getZ() + " を守ります！";
        if (guardTicks > 0) return "あなたの護衛中です！ あと" + (guardTicks / 1200 + 1) + "分くらい守ります！";
        if (nation.atWar()) return isDefender() ? "首都はぼくが守る！" : "敵の首都へ進軍だ！";
        return "異常なし！ 国の平和を守っています！（金インゴットをくれたら、5分間あなたを守るよ）";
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
        if (guardTicks > 0 || orderPos() != null) return false;
        Nation n = getNation();
        return n == null || !n.atWar() || isDefender() || (isBaseGuard() && !n.bases.isEmpty());
    }

    @Override
    public void aiStep() {
        super.aiStep();
        if (!level().isClientSide) {
            if (grenadeCooldown > 0) grenadeCooldown--;
            if (orderTicks > 0 && --orderTicks == 0) orderPos = null;
            if (guardTicks > 0) {
                guardTicks--;
                Player p = guardedPlayer();
                if (guardTicks == 0 && p != null) {
                    p.sendSystemMessage(Component.literal("<" + kobitoName + "> 護衛の時間が終わりました。国へ帰ります！"));
                }
                // ご主人を攻撃した相手をねらう
                if (p != null && tickCount % 10 == 0) {
                    LivingEntity attacker = p.getLastHurtByMob();
                    if (attacker != null && attacker.isAlive() && attacker != this && !(attacker instanceof Player)
                            && !(attacker instanceof KobitoEntity k && k.getNationId() == getNationId())) {
                        setTarget(attacker);
                    }
                }
            }
        }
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

    /** 雇ってくれたプレイヤーについていくAI */
    static class GuardGoal extends Goal {
        private final SoldierEntity soldier;
        private int recalc;

        GuardGoal(SoldierEntity soldier) {
            this.soldier = soldier;
            setFlags(EnumSet.of(Flag.MOVE));
        }

        @Override
        public boolean canUse() {
            Player p = soldier.guardedPlayer();
            return p != null && soldier.getTarget() == null && !soldier.isPassenger() && soldier.distanceToSqr(p) > 16;
        }

        @Override
        public void start() {
            recalc = 0;
        }

        @Override
        public void tick() {
            Player p = soldier.guardedPlayer();
            if (p == null) return;
            soldier.getLookControl().setLookAt(p, 10f, soldier.getMaxHeadXRot());
            if (soldier.distanceToSqr(p) > 900 && p.onGround()) {
                soldier.teleportTo(p.getX(), p.getY(), p.getZ()); // はぐれたらワープ
                return;
            }
            if (--recalc <= 0) {
                recalc = 10;
                soldier.getNavigation().moveTo(p, 1.2);
            }
        }

        @Override
        public boolean canContinueToUse() {
            Player p = soldier.guardedPlayer();
            return p != null && soldier.getTarget() == null && soldier.distanceToSqr(p) > 6;
        }

        @Override
        public void stop() {
            soldier.getNavigation().stop();
        }
    }

    /** 命令の杖で命令された場所へ行って、そこを守るAI */
    static class OrderGoal extends Goal {
        private final SoldierEntity soldier;
        private int recalc;

        OrderGoal(SoldierEntity soldier) {
            this.soldier = soldier;
            setFlags(EnumSet.of(Flag.MOVE));
        }

        @Override
        public boolean canUse() {
            BlockPos o = soldier.orderPos();
            return o != null && soldier.getTarget() == null && !soldier.isPassenger()
                    && o.distToCenterSqr(soldier.position()) > 9;
        }

        @Override
        public void start() {
            recalc = 0;
        }

        @Override
        public void tick() {
            BlockPos o = soldier.orderPos();
            if (o != null && --recalc <= 0) {
                recalc = 20;
                soldier.walkToward(o, 1.15);
            }
        }

        @Override
        public boolean canContinueToUse() {
            BlockPos o = soldier.orderPos();
            return o != null && soldier.getTarget() == null && o.distToCenterSqr(soldier.position()) > 4;
        }

        @Override
        public void stop() {
            soldier.getNavigation().stop();
        }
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
            if (soldier.isPassenger() || soldier.getTarget() != null || soldier.shouldStayHome()
                    || soldier.guardTicks > 0 || soldier.orderPos() != null) return false;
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
