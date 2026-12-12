package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.network.chat.Style;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.Mth;
import net.minecraft.util.RandomSource;
import net.minecraft.world.DifficultyInstance;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.MobSpawnType;
import net.minecraft.world.entity.PathfinderMob;
import net.minecraft.world.entity.SpawnGroupData;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.FloatGoal;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.ai.goal.LookAtPlayerGoal;
import net.minecraft.world.entity.ai.goal.RandomLookAroundGoal;
import net.minecraft.world.entity.ai.goal.WaterAvoidingRandomStrollGoal;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.DyeableLeatherItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.ServerLevelAccessor;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.Vec3;

import javax.annotation.Nullable;
import java.util.EnumSet;

/** 小人たちの共通クラス */
public abstract class KobitoEntity extends PathfinderMob {
    private static final EntityDataAccessor<Integer> NATION_ID =
            SynchedEntityData.defineId(KobitoEntity.class, EntityDataSerializers.INT);

    private static final String[] NAMES = {
            "ポコ", "ピコ", "チビ", "ミミ", "トト", "ココ", "ルル", "ノノ", "キキ", "ププ",
            "モモ", "テテ", "ナナ", "ロロ", "パル", "ペペ", "マメ", "コロ", "ポン", "チロ"
    };

    protected String kobitoName = "";

    protected KobitoEntity(EntityType<? extends KobitoEntity> type, Level level) {
        super(type, level);
        this.setPersistenceRequired();
    }

    public static AttributeSupplier.Builder createAttributes() {
        return Mob.createMobAttributes()
                .add(Attributes.MAX_HEALTH, 10.0)
                .add(Attributes.MOVEMENT_SPEED, 0.28)
                .add(Attributes.FOLLOW_RANGE, 32.0)
                .add(Attributes.ATTACK_DAMAGE, 1.0);
    }

    @Override
    protected void defineSynchedData() {
        super.defineSynchedData();
        this.entityData.define(NATION_ID, -1);
    }

    @Override
    protected void registerGoals() {
        this.goalSelector.addGoal(0, new FloatGoal(this));
        addWorkGoals();
        this.goalSelector.addGoal(6, new ReturnHomeGoal(this));
        this.goalSelector.addGoal(7, new WaterAvoidingRandomStrollGoal(this, 0.7));
        this.goalSelector.addGoal(8, new LookAtPlayerGoal(this, Player.class, 6.0f));
        this.goalSelector.addGoal(8, new LookAtPlayerGoal(this, KobitoEntity.class, 5.0f));
        this.goalSelector.addGoal(9, new RandomLookAroundGoal(this));
    }

    /** 職業ごとの仕事AIを追加する */
    protected void addWorkGoals() {
    }

    /** 職業の名前（市民・兵士など） */
    protected abstract String getTitle();

    /** 話しかけたときのセリフ */
    protected abstract String greeting(@Nullable Nation nation);

    /** 首都からどれくらい離れてもいいか */
    protected double homeRadius() {
        return 22.0;
    }

    /** ふだんいる場所（ふつうは首都） */
    public BlockPos homePos(Nation n) {
        return n.corePos;
    }

    /** 首都の近くにいるべきか（兵士は戦争中はfalseになる） */
    public boolean shouldStayHome() {
        return true;
    }

    protected void setupEquipment(int color) {
    }

    // ---------------------------------------------------------------- 国

    public int getNationId() {
        return this.entityData.get(NATION_ID);
    }

    public void setNationId(int id) {
        this.entityData.set(NATION_ID, id);
    }

    public String getKobitoName() {
        return kobitoName;
    }

    @Nullable
    public Nation getNation() {
        if (!(level() instanceof ServerLevel sl)) return null;
        int id = getNationId();
        if (id < 0) return null;
        return NationManager.get(sl).getNation(id);
    }

    public void joinNation(@Nullable Nation nation) {
        if (kobitoName.isEmpty()) kobitoName = NAMES[getRandom().nextInt(NAMES.length)];
        setNationId(nation == null ? -1 : nation.id);
        refreshName(nation);
        setupEquipment(nation == null ? 0x9A9A9A : nation.color);
        for (EquipmentSlot slot : EquipmentSlot.values()) setDropChance(slot, 0.0f);
    }

    protected void refreshName(@Nullable Nation n) {
        String prefix = n == null ? "" : "[" + n.name + "] ";
        MutableComponent c = Component.literal(prefix + getTitle() + " " + kobitoName);
        if (n != null) c = c.withStyle(Style.EMPTY.withColor(n.color));
        setCustomName(c);
    }

    /** 相手が戦争中の国の小人ならtrue */
    public boolean isEnemy(LivingEntity other) {
        if (!(other instanceof KobitoEntity k)) return false;
        Nation mine = getNation();
        if (mine == null) return false;
        int theirs = k.getNationId();
        return theirs >= 0 && theirs != mine.id && mine.isAtWarWith(theirs);
    }

    @Override
    public boolean isAlliedTo(Entity other) {
        if (other instanceof KobitoEntity k && getNationId() >= 0 && k.getNationId() == getNationId()) return true;
        return super.isAlliedTo(other);
    }

    /** 遠くの目的地でも少しずつ歩いて向かう */
    public boolean walkToward(BlockPos target, double speed) {
        Vec3 me = position();
        double dx = target.getX() + 0.5 - me.x;
        double dz = target.getZ() + 0.5 - me.z;
        double dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > 20.0) {
            double f = 16.0 / dist;
            int x = Mth.floor(me.x + dx * f);
            int z = Mth.floor(me.z + dz * f);
            BlockPos check = new BlockPos(x, Mth.floor(me.y), z);
            if (!level().isLoaded(check)) return false;
            int y = level().getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, x, z);
            return getNavigation().moveTo(x + 0.5, y, z + 0.5, speed);
        }
        return getNavigation().moveTo(target.getX() + 0.5, target.getY(), target.getZ() + 0.5, speed);
    }

    // ---------------------------------------------------------------- スポーン

    /** 国のために新しい小人を首都の近くに出す */
    @Nullable
    public static <T extends KobitoEntity> T spawnFor(EntityType<T> type, ServerLevel level, Nation n) {
        T e = type.create(level);
        if (e == null) return null;
        RandomSource r = level.getRandom();
        BlockPos base = n.corePos.offset(r.nextInt(7) - 3, 0, r.nextInt(7) - 3);
        BlockPos top = level.getHeightmapPos(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, base);
        e.moveTo(top.getX() + 0.5, top.getY(), top.getZ() + 0.5, r.nextFloat() * 360.0f, 0.0f);
        e.joinNation(n);
        level.addFreshEntity(e);
        return e;
    }

    @Nullable
    @Override
    public SpawnGroupData finalizeSpawn(ServerLevelAccessor accessor, DifficultyInstance difficulty, MobSpawnType reason,
                                        @Nullable SpawnGroupData data, @Nullable CompoundTag tag) {
        SpawnGroupData result = super.finalizeSpawn(accessor, difficulty, reason, data, tag);
        if (getNationId() < 0) {
            ServerLevel sl = accessor.getLevel();
            joinNation(NationManager.get(sl).findNearest(sl, blockPosition(), 64));
        }
        return result;
    }

    protected static ItemStack dyed(Item item, int color) {
        ItemStack stack = new ItemStack(item);
        if (item instanceof DyeableLeatherItem dyeable) dyeable.setColor(stack, color);
        return stack;
    }

    // ---------------------------------------------------------------- 毎tick

    @Override
    public void aiStep() {
        super.aiStep();
        if (!level().isClientSide && tickCount % 100 == 0) {
            if (getHealth() < getMaxHealth()) heal(1.0f);
            if (getNationId() >= 0) {
                Nation n = getNation();
                if (n == null) joinNation(null); // 国が滅んだ
                else refreshName(n);
            }
        }
    }

    @Override
    protected InteractionResult mobInteract(Player player, InteractionHand hand) {
        if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
        if (!level().isClientSide) {
            Nation n = getNation();
            player.sendSystemMessage(Component.literal("<" + kobitoName + "> " + greeting(n))
                    .withStyle(Style.EMPTY.withColor(n == null ? 0xFFFFFF : n.color)));
        }
        return InteractionResult.sidedSuccess(level().isClientSide);
    }

    @Override
    public boolean removeWhenFarAway(double distance) {
        return false;
    }

    @Override
    public void addAdditionalSaveData(CompoundTag tag) {
        super.addAdditionalSaveData(tag);
        tag.putInt("NationId", getNationId());
        tag.putString("KobitoName", kobitoName);
    }

    @Override
    public void readAdditionalSaveData(CompoundTag tag) {
        super.readAdditionalSaveData(tag);
        if (tag.contains("NationId")) setNationId(tag.getInt("NationId"));
        kobitoName = tag.getString("KobitoName");
    }

    // ---------------------------------------------------------------- 首都に帰るAI

    static class ReturnHomeGoal extends Goal {
        private final KobitoEntity mob;
        private BlockPos home;
        private int recalc;

        ReturnHomeGoal(KobitoEntity mob) {
            this.mob = mob;
            setFlags(EnumSet.of(Flag.MOVE));
        }

        @Override
        public boolean canUse() {
            if (mob.isPassenger() || mob.getTarget() != null || !mob.shouldStayHome()) return false;
            if (mob.getRandom().nextInt(20) != 0) return false;
            Nation n = mob.getNation();
            if (n == null || !n.isIn(mob.level())) return false;
            home = mob.homePos(n);
            double r = mob.homeRadius();
            return home.distSqr(mob.blockPosition()) > r * r;
        }

        @Override
        public void start() {
            recalc = 0;
        }

        @Override
        public void tick() {
            if (--recalc <= 0) {
                recalc = 40;
                mob.walkToward(home, 1.0);
            }
        }

        @Override
        public boolean canContinueToUse() {
            if (home == null || mob.getTarget() != null || !mob.shouldStayHome()) return false;
            double r = mob.homeRadius() * 0.5;
            return home.distSqr(mob.blockPosition()) > r * r;
        }

        @Override
        public void stop() {
            mob.getNavigation().stop();
        }
    }
}
