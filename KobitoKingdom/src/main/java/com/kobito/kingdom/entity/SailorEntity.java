package com.kobito.kingdom.entity;

import com.kobito.kingdom.block.HarborBlock;
import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import com.kobito.kingdom.registry.ModBlocks;
import com.kobito.kingdom.registry.ModEntities;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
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
import java.util.List;

/** 船乗り：港から船を出して、貿易や漁をする。戦争中は敵の海をふさぐ */
public class SailorEntity extends KobitoEntity {
    private int sailCooldown = 200;

    public SailorEntity(EntityType<? extends SailorEntity> type, Level level) {
        super(type, level);
    }

    @Override
    protected void addWorkGoals() {
        this.goalSelector.addGoal(1, new PanicGoal(this, 1.3));
        this.goalSelector.addGoal(2, new AvoidEntityGoal<>(this, SoldierEntity.class, 10.0f, 0.9, 1.25, this::isEnemy));
        this.goalSelector.addGoal(3, new AvoidEntityGoal<>(this, Monster.class, 8.0f, 0.9, 1.25));
        this.goalSelector.addGoal(4, new SailGoal(this));
    }

    @Override
    protected void setupEquipment(int color) {
        setItemSlot(EquipmentSlot.MAINHAND, new ItemStack(Items.FISHING_ROD));
    }

    @Override
    protected double homeRadius() {
        return 40.0;
    }

    @Override
    public BlockPos homePos(Nation n) {
        BlockPos harbor = Nation.nearest(n.harbors, blockPosition());
        return harbor != null ? harbor : n.corePos;
    }

    @Override
    protected String getTitle() {
        return "船乗り";
    }

    @Override
    protected String greeting(@Nullable Nation nation) {
        if (nation == null || nation.harbors.isEmpty()) return "港がないと船を出せないよ…";
        if (nation.atWar()) return "敵の海をふさいでくるぞ！";
        return "海はいいなあ！ 次はどこへ行こうかな。";
    }

    public void setSailCooldown(int ticks) {
        this.sailCooldown = ticks;
    }

    @Override
    public void aiStep() {
        super.aiStep();
        if (!level().isClientSide && !isPassenger() && sailCooldown > 0) sailCooldown--;
    }

    @Override
    public void addAdditionalSaveData(CompoundTag tag) {
        super.addAdditionalSaveData(tag);
        tag.putInt("SailCooldown", sailCooldown);
    }

    @Override
    public void readAdditionalSaveData(CompoundTag tag) {
        super.readAdditionalSaveData(tag);
        sailCooldown = tag.getInt("SailCooldown");
    }

    /** 港まで歩いて、船で海へ出るAI */
    static class SailGoal extends Goal {
        private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}, {1, 1}, {1, -1}, {-1, 1}, {-1, -1}};

        private final SailorEntity sailor;
        private BlockPos harbor;
        private BlockPos start;
        private BlockPos turn;
        private ShipEntity.Mission mission;
        private int target;
        private int ticks;

        SailGoal(SailorEntity sailor) {
            this.sailor = sailor;
            setFlags(EnumSet.of(Flag.MOVE));
        }

        @Override
        public boolean canUse() {
            if (sailor.isPassenger() || sailor.sailCooldown > 0 || sailor.getTarget() != null) return false;
            if (sailor.getRandom().nextInt(40) != 0) return false;
            return plan();
        }

        private boolean plan() {
            if (!(sailor.level() instanceof ServerLevel sl)) return false;
            Nation n = sailor.getNation();
            if (n == null || !n.isIn(sl)) return false;
            n.harbors.removeIf(p -> sl.isLoaded(p) && !sl.getBlockState(p).is(ModBlocks.HARBOR.get()));
            harbor = Nation.nearest(n.harbors, sailor.blockPosition());
            if (harbor == null || harbor.distSqr(sailor.blockPosition()) > 64 * 64 || !sl.isLoaded(harbor)) return false;
            start = HarborBlock.findWater(sl, harbor);
            if (start == null) return false;
            turn = route(sl, start);
            if (turn == null) {
                sailor.setSailCooldown(1200); // 海がせまくて出られない
                return false;
            }

            // 戦争中は敵の海をふさぎに、平和なら港のある国と貿易、なければ漁
            NationManager mgr = NationManager.get(sl);
            for (int id : n.enemies) {
                Nation e = mgr.getNation(id);
                if (e != null && e.dimension.equals(n.dimension)) {
                    mission = ShipEntity.Mission.BLOCKADE;
                    target = e.id;
                    return true;
                }
            }
            List<Nation> partners = mgr.all().stream()
                    .filter(o -> o.id != n.id && o.dimension.equals(n.dimension) && !o.harbors.isEmpty() && !n.isAtWarWith(o.id))
                    .toList();
            if (!partners.isEmpty() && sailor.getRandom().nextInt(3) != 0) {
                mission = ShipEntity.Mission.TRADE;
                target = partners.get(sailor.getRandom().nextInt(partners.size())).id;
            } else {
                mission = ShipEntity.Mission.FISH;
                target = -1;
            }
            return true;
        }

        /** 港からまっすぐ海へ出られる、一番遠い場所（6ブロック未満ならnull） */
        @Nullable
        private static BlockPos route(ServerLevel sl, BlockPos from) {
            BlockPos best = null;
            int bestLen = 5;
            for (int[] d : DIRS) {
                int len = 0;
                for (int i = 1; i <= 48; i++) {
                    BlockPos p = from.offset(d[0] * i, 0, d[1] * i);
                    if (!sl.isLoaded(p) || !HarborBlock.isOpenWater(sl, p)) break;
                    if (d[0] != 0 && d[1] != 0 && (!HarborBlock.isOpenWater(sl, p.offset(-d[0], 0, 0))
                            || !HarborBlock.isOpenWater(sl, p.offset(0, 0, -d[1])))) break;
                    len = i;
                }
                if (len > bestLen) {
                    bestLen = len;
                    best = from.offset(d[0] * len, 0, d[1] * len);
                }
            }
            return best;
        }

        @Override
        public void start() {
            ticks = 0;
            sailor.walkToward(harbor, 1.0);
        }

        @Override
        public void tick() {
            ticks++;
            if (harbor.closerToCenterThan(sailor.position(), 3.0) || start.closerToCenterThan(sailor.position(), 2.0)) {
                launch();
                return;
            }
            if (ticks % 40 == 0) sailor.walkToward(harbor, 1.0);
        }

        private void launch() {
            if (!(sailor.level() instanceof ServerLevel sl)) return;
            ShipEntity ship = ModEntities.SHIP.get().create(sl);
            if (ship == null) return;
            ship.moveTo(start.getX() + 0.5, start.getY() + 0.9, start.getZ() + 0.5, sailor.getYRot(), 0.0f);
            ship.setup(sailor.getNationId(), harbor, start, turn, mission, target);
            Nation mine = sailor.getNation();
            if (mine != null) ship.setColor(mine.color);
            if (mine != null && mission == ShipEntity.Mission.BLOCKADE && mine.rank >= 2) ship.makeCarrier();
            sl.addFreshEntity(ship);
            sailor.startRiding(ship, true);
            sailor.setSailCooldown(200);

            Nation home = sailor.getNation();
            if (home != null) {
                String what = switch (mission) {
                    case TRADE -> " が貿易の船を出しました！";
                    case BLOCKADE -> " が敵の海をふさぎに出航しました！";
                    default -> " が漁に出かけました！";
                };
                NationManager.tellNearby(sl, sailor.position(), 64, Component.literal("⚓ ").append(home.displayName())
                        .append(Component.literal(" の船乗り " + sailor.getKobitoName() + what).withStyle(ChatFormatting.BLUE)));
            }
        }

        @Override
        public boolean canContinueToUse() {
            return !sailor.isPassenger() && ticks < 1200 && sailor.getTarget() == null;
        }

        @Override
        public void stop() {
            sailor.getNavigation().stop();
        }
    }
}
