package com.kobito.kingdom.entity;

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
import net.minecraft.world.entity.ai.goal.AvoidEntityGoal;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.ai.goal.PanicGoal;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.EnumSet;
import java.util.List;

/** パイロット：空港から飛行機を飛ばして、ほかの国と貿易したり、戦争中は爆撃したりする */
public class PilotEntity extends KobitoEntity {
    private int flightCooldown = 400;

    public PilotEntity(EntityType<? extends PilotEntity> type, Level level) {
        super(type, level);
    }

    @Override
    protected void addWorkGoals() {
        this.goalSelector.addGoal(1, new PanicGoal(this, 1.3));
        this.goalSelector.addGoal(2, new AvoidEntityGoal<>(this, SoldierEntity.class, 10.0f, 0.9, 1.25, this::isEnemy));
        this.goalSelector.addGoal(3, new AvoidEntityGoal<>(this, Monster.class, 8.0f, 0.9, 1.25));
        this.goalSelector.addGoal(4, new FlyGoal(this));
    }

    @Override
    protected String getTitle() {
        return "パイロット";
    }

    @Override
    protected String greeting(@Nullable Nation nation) {
        if (isPassenger()) return "ただいま飛行中！ しっかりつかまってね！";
        if (nation == null || nation.airports.isEmpty()) return "空港がないと飛べないよ…";
        if (flightCooldown > 0) return "次のフライトまであと" + (flightCooldown / 20) + "秒くらいだよ。";
        return "そろそろ出発の準備をするよ！";
    }

    @Override
    public boolean shouldStayHome() {
        return !isPassenger();
    }

    public void setFlightCooldown(int ticks) {
        this.flightCooldown = ticks;
    }

    @Override
    public void aiStep() {
        super.aiStep();
        if (!level().isClientSide && !isPassenger() && flightCooldown > 0) flightCooldown--;
    }

    @Override
    public void addAdditionalSaveData(CompoundTag tag) {
        super.addAdditionalSaveData(tag);
        tag.putInt("FlightCooldown", flightCooldown);
    }

    @Override
    public void readAdditionalSaveData(CompoundTag tag) {
        super.readAdditionalSaveData(tag);
        flightCooldown = tag.getInt("FlightCooldown");
    }

    /** 空港まで歩いて飛行機に乗るAI */
    static class FlyGoal extends Goal {
        private final PilotEntity pilot;
        private BlockPos airport;
        private BlockPos dest;
        private int destNation;
        private AirplaneEntity.Mission mission;
        private int ticks;

        FlyGoal(PilotEntity pilot) {
            this.pilot = pilot;
            setFlags(EnumSet.of(Flag.MOVE));
        }

        @Override
        public boolean canUse() {
            if (pilot.isPassenger() || pilot.flightCooldown > 0 || pilot.getTarget() != null) return false;
            if (pilot.getRandom().nextInt(40) != 0) return false;
            return planMission();
        }

        private boolean planMission() {
            if (!(pilot.level() instanceof ServerLevel sl)) return false;
            Nation n = pilot.getNation();
            if (n == null || !n.isIn(sl)) return false;
            n.airports.removeIf(p -> sl.isLoaded(p) && !sl.getBlockState(p).is(ModBlocks.AIRPORT.get()));
            if (n.airports.isEmpty()) return false;

            airport = null;
            double best = Double.MAX_VALUE;
            for (BlockPos p : n.airports) {
                double d = p.distSqr(pilot.blockPosition());
                if (d < best) {
                    best = d;
                    airport = p;
                }
            }
            if (airport == null || best > 64 * 64) return false;

            NationManager mgr = NationManager.get(sl);
            // 戦争中なら、一番近い敵の首都を爆撃しに行く
            Nation enemy = null;
            double bestEnemy = Double.MAX_VALUE;
            for (int id : n.enemies) {
                Nation e = mgr.getNation(id);
                if (e == null || !e.dimension.equals(n.dimension)) continue;
                double d = e.corePos.distSqr(airport);
                if (d < bestEnemy) {
                    bestEnemy = d;
                    enemy = e;
                }
            }
            if (enemy != null) {
                mission = AirplaneEntity.Mission.BOMB;
                dest = enemy.corePos;
                destNation = enemy.id;
                return true;
            }
            // 平和なら、空港のある国へ貿易に行く
            List<Nation> partners = mgr.all().stream()
                    .filter(o -> o.id != n.id && o.dimension.equals(n.dimension)
                            && !o.airports.isEmpty() && !n.isAtWarWith(o.id))
                    .toList();
            if (partners.isEmpty()) return false;
            Nation partner = partners.get(pilot.getRandom().nextInt(partners.size()));
            mission = AirplaneEntity.Mission.TRADE;
            dest = partner.airports.get(pilot.getRandom().nextInt(partner.airports.size()));
            destNation = partner.id;
            return true;
        }

        @Override
        public void start() {
            ticks = 0;
            pilot.walkToward(airport, 1.0);
        }

        @Override
        public void tick() {
            ticks++;
            if (airport.closerToCenterThan(pilot.position(), 2.6)) {
                launch();
                return;
            }
            if (ticks % 40 == 0) pilot.walkToward(airport, 1.0);
        }

        /** 空軍：戦争のときに飛ぶ飛行機。大きい国ほど、強い飛行機が出る */
        private static AirplaneEntity.Kind airForce(Nation mine, net.minecraft.util.RandomSource r) {
            int rank = mine == null ? 0 : mine.rank;
            AirplaneEntity.Kind[] pool = rank >= 2
                    ? new AirplaneEntity.Kind[]{AirplaneEntity.Kind.B52, AirplaneEntity.Kind.B52, AirplaneEntity.Kind.F22,
                    AirplaneEntity.Kind.F35, AirplaneEntity.Kind.F16, AirplaneEntity.Kind.BOMBER}
                    : rank == 1
                    ? new AirplaneEntity.Kind[]{AirplaneEntity.Kind.B52, AirplaneEntity.Kind.F35, AirplaneEntity.Kind.F16,
                    AirplaneEntity.Kind.BOMBER, AirplaneEntity.Kind.BOMBER}
                    : new AirplaneEntity.Kind[]{AirplaneEntity.Kind.F16, AirplaneEntity.Kind.BOMBER, AirplaneEntity.Kind.BOMBER, AirplaneEntity.Kind.B52};
            return pool[r.nextInt(pool.length)];
        }

        private void launch() {
            if (!(pilot.level() instanceof ServerLevel sl)) return;
            AirplaneEntity plane = ModEntities.AIRPLANE.get().create(sl);
            if (plane == null) return;
            plane.moveTo(airport.getX() + 0.5, airport.getY() + 1.0, airport.getZ() + 0.5, pilot.getYRot(), 0.0f);
            plane.setup(pilot.getNationId(), airport, dest, destNation, mission);
            Nation mine = pilot.getNation();
            if (mine != null) plane.setColor(mine.color);
            // 貿易はジェット旅客機。爆撃は、都市より大きい国や、ときどき B-52 が飛ぶ
            if (mission == AirplaneEntity.Mission.TRADE) plane.setKind(AirplaneEntity.Kind.AIRLINER);
            else plane.setKind(airForce(mine, pilot.getRandom()));
            sl.addFreshEntity(plane);
            pilot.startRiding(plane, true);
            pilot.setFlightCooldown(200);

            Nation home = pilot.getNation();
            Nation target = NationManager.get(sl).getNation(destNation);
            if (home != null && target != null) {
                String what = (mission == AirplaneEntity.Mission.BOMB ? " へ爆撃に出撃しました！（" : " へ貿易に飛び立ちました！（")
                        + plane.getKind().label + "）";
                NationManager.tellNearby(sl, pilot.position(), 64,
                        Component.literal("✈ ").append(home.displayName())
                                .append(Component.literal(" のパイロット " + pilot.getKobitoName() + " が ")
                                        .withStyle(ChatFormatting.AQUA))
                                .append(target.displayName())
                                .append(Component.literal(what).withStyle(ChatFormatting.AQUA)));
            }
        }

        @Override
        public boolean canContinueToUse() {
            return !pilot.isPassenger() && ticks < 1200 && pilot.getTarget() == null;
        }

        @Override
        public void stop() {
            pilot.getNavigation().stop();
        }
    }
}
