package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.BuildingType;
import com.kobito.kingdom.nation.HouseBuilder;
import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import com.kobito.kingdom.nation.RoadPlanner;
import com.kobito.kingdom.registry.ModBlocks;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.BlockParticleOption;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.ai.goal.AvoidEntityGoal;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.ai.goal.PanicGoal;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.level.levelgen.Heightmap;

import javax.annotation.Nullable;
import java.util.EnumSet;
import java.util.List;

/** 大工：国のお金で、首都のまわりに家を建てる */
public class BuilderEntity extends KobitoEntity {

    public BuilderEntity(EntityType<? extends BuilderEntity> type, Level level) {
        super(type, level);
    }

    @Override
    protected void addWorkGoals() {
        this.goalSelector.addGoal(1, new PanicGoal(this, 1.3));
        this.goalSelector.addGoal(2, new AvoidEntityGoal<>(this, SoldierEntity.class, 10.0f, 0.9, 1.25, this::isEnemy));
        this.goalSelector.addGoal(3, new AvoidEntityGoal<>(this, Monster.class, 8.0f, 0.9, 1.25));
        this.goalSelector.addGoal(4, new BuildGoal(this));
        this.goalSelector.addGoal(5, new RoadGoal(this));
        this.goalSelector.addGoal(6, new WallGoal(this));
    }

    @Override
    protected void setupEquipment(int color) {
        setItemSlot(EquipmentSlot.MAINHAND, new ItemStack(Items.IRON_AXE));
    }

    @Override
    protected double homeRadius() {
        return 26.0;
    }

    @Override
    protected String getTitle() {
        return "大工";
    }

    @Override
    protected String greeting(@Nullable Nation nation) {
        if (nation == null) return "トンテンカン！";
        if (nation.buildSite == null && nation.rank >= RoadPlanner.ROAD_RANK && nation.roadTodo > 0)
            return "いまは道路をつくってるよ！ なめらかな石でピカピカの道にするんだ。（のこり " + nation.roadTodo + " マス）";
        if (nation.buildSite != null)
            return "いま" + nation.buildLabel() + "を建ててるところだよ！ トンテンカン！（" + nation.buildProgress + "ブロック目）";
        BuildingType next = HouseBuilder.chooseNext(nation);
        if (next == null) return "この国にはもう建物がいっぱいあるよ。立派な国になったね！";
        return "お金が " + HouseBuilder.costOf(nation, next) + " コインたまったら、次は" + HouseBuilder.labelOf(nation, next) + "を建てるよ！（いまの建物: "
                + nation.buildings.size() + "こ）";
    }

    /** 設計図どおりにブロックを1つずつ置いていくAI */
    static class BuildGoal extends Goal {
        private static final int PLACE_INTERVAL = 12;
        private static final int STUCK_LIMIT = 200;

        private final BuilderEntity builder;
        private BlockPos cachedSite;
        private List<HouseBuilder.Placement> plan;
        private int timer;
        private int stuck;
        private int cooldown;
        private int blocked;

        BuildGoal(BuilderEntity builder) {
            this.builder = builder;
            setFlags(EnumSet.of(Flag.MOVE, Flag.LOOK));
        }

        @Nullable
        private Nation project() {
            Nation n = builder.getNation();
            if (n == null || n.buildSite == null || !n.isIn(builder.level())) return null;
            if (RoadGoal.isRoadCrew(builder, n)) return null; // 道路係は道路をつくる
            return n;
        }

        @Override
        public boolean canUse() {
            if (builder.isPassenger() || builder.getTarget() != null) return false;
            if (cooldown > 0) {
                cooldown--;
                return false;
            }
            cooldown = 20;
            return project() != null;
        }

        @Override
        public boolean canContinueToUse() {
            return builder.getTarget() == null && project() != null;
        }

        @Override
        public void start() {
            timer = 0;
            stuck = 0;
        }

        @Override
        public void stop() {
            builder.getNavigation().stop();
        }

        @Override
        public void tick() {
            Nation n = project();
            if (n == null || !(builder.level() instanceof ServerLevel sl)) return;
            if (!n.buildSite.equals(cachedSite) || plan == null) {
                cachedSite = n.buildSite;
                plan = HouseBuilder.blueprint(n.buildType, n.buildVariant, n.buildSite, n.buildFacing, n.color);
            }

            // もう置いてあるブロックは飛ばす
            int skipped = 0;
            while (n.buildProgress < plan.size() && skipped < 40 && done(sl, plan.get(n.buildProgress))) {
                n.buildProgress++;
                skipped++;
            }
            if (n.buildProgress >= plan.size()) {
                HouseBuilder.finishProject(sl, n, NationManager.get(sl));
                return;
            }
            HouseBuilder.Placement next = plan.get(n.buildProgress);
            BlockPos p = next.pos();
            builder.getLookControl().setLookAt(p.getX() + 0.5, p.getY() + 0.5, p.getZ() + 0.5);

            boolean close = p.closerToCenterThan(builder.position(), 5.5);
            if (close) {
                stuck = 0;
            } else {
                if (stuck < STUCK_LIMIT) stuck++;
                if (builder.tickCount % 20 == 0) {
                    BlockPos front = front(n);
                    builder.walkToward(stuck > 60 && p.getY() <= n.buildSite.getY() + 2 ? p : front, 0.9); // 高いところは下から組み立てる
                }
                // 近づけないまま10秒たったら、遠くからでも組み立てる（がけの上の家など）
                if (stuck < STUCK_LIMIT) return;
            }

            if (++timer < PLACE_INTERVAL) return;
            timer = 0;

            // 小人や動物がそこに立っているときは、どいてもらうのを待つ
            if (!next.state().isAir() && !next.state().getCollisionShape(sl, p).isEmpty()) {
                List<LivingEntity> inside = sl.getEntitiesOfClass(LivingEntity.class, new AABB(p));
                if (!inside.isEmpty()) {
                    // 5秒たってもどかないときは、建物の前の地面におろす（塔のてっぺんに登った小人など）
                    boolean lift = ++blocked >= 8;
                    BlockPos ground = sl.getHeightmapPos(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, front(n));
                    for (LivingEntity e : inside) {
                        if (!(e instanceof net.minecraft.world.entity.Mob mob) || e instanceof Player) continue;
                        if (lift) mob.teleportTo(ground.getX() + 0.5, ground.getY(), ground.getZ() + 0.5);
                        else mob.getNavigation().moveTo(ground.getX() + 0.5, ground.getY(), ground.getZ() + 0.5, 1.0);
                    }
                    if (lift) blocked = 0;
                    return;
                }
                blocked = 0;
            }

            place(sl, next);
            n.buildProgress++;
            NationManager.get(sl).setDirty();
        }

        /** 建物の入口の前 */
        private static BlockPos front(Nation n) {
            int c = n.buildSize() / 2;
            return n.buildSite.offset(c, 0, c).relative(n.buildFacing, c + 2);
        }

        /** もう置かなくていいブロックならtrue */
        private static boolean done(ServerLevel level, HouseBuilder.Placement pl) {
            BlockState now = level.getBlockState(pl.pos());
            if (now.equals(pl.state())) return true;
            if (pl.state().isAir() && now.isAir()) return true;
            if (pl.onlyIfEmpty() && !now.isAir() && !now.canBeReplaced() && now.getFluidState().isEmpty()) return true;
            // チェストなど中身のあるブロックや、首都・空港はこわさない
            if (level.getBlockEntity(pl.pos()) != null || now.is(ModBlocks.NATION_CORE.get()) || now.is(ModBlocks.AIRPORT.get())) return true;
            return now.getDestroySpeed(level, pl.pos()) < 0; // 岩盤など
        }

        private void place(ServerLevel level, HouseBuilder.Placement pl) {
            BlockPos p = pl.pos();
            BlockState state = pl.state();
            if (state.isAir()) {
                level.destroyBlock(p, false);
            } else {
                level.setBlock(p, state, 3);
                SoundType sound = state.getSoundType();
                level.playSound(null, p, sound.getPlaceSound(), SoundSource.BLOCKS, (sound.getVolume() + 1.0f) / 2.0f, sound.getPitch() * 0.8f);
                level.sendParticles(new BlockParticleOption(ParticleTypes.BLOCK, state),
                        p.getX() + 0.5, p.getY() + 0.5, p.getZ() + 0.5, 6, 0.3, 0.3, 0.3, 0.05);
            }
            builder.swing(InteractionHand.MAIN_HAND);
        }
    }

    /** 【都市】以上の国で、建物を建てていないあいだに、なめらかな石の道路をつくるAI */
    static class RoadGoal extends Goal {
        private static final int PLACE_INTERVAL = 8;
        private final BuilderEntity builder;
        private BlockPos target;
        private int timer;
        private int stuck;
        private int cooldown;

        /** この大工が道路係か（大工が2人以上いて、道路がまだできていないとき） */
        static boolean isRoadCrew(BuilderEntity b, Nation n) {
            return n.builderCount >= 2 && n.rank >= RoadPlanner.ROAD_RANK && n.roadTodo > 0 && b.getUUID().equals(n.roadCrew);
        }

        RoadGoal(BuilderEntity builder) {
            this.builder = builder;
            setFlags(EnumSet.of(Flag.MOVE, Flag.LOOK));
        }

        @Nullable
        private Nation nation() {
            Nation n = builder.getNation();
            if (n == null || n.rank < RoadPlanner.ROAD_RANK || !n.isIn(builder.level())) return null;
            if (n.buildSite != null && !isRoadCrew(builder, n)) return null;
            if (!builder.level().isDay()) return null;
            return n;
        }

        @Override
        public boolean canUse() {
            if (builder.isPassenger() || builder.getTarget() != null) return false;
            if (cooldown > 0) {
                cooldown--;
                return false;
            }
            cooldown = 40;
            Nation own = builder.getNation();
            if (own != null && own.builderCount >= 2 && own.rank >= RoadPlanner.ROAD_RANK && own.roadTodo > 0
                    && builder.level() instanceof ServerLevel s0) {
                net.minecraft.world.entity.Entity crew = own.roadCrew == null ? null : s0.getEntity(own.roadCrew);
                if (crew == null || !crew.isAlive()) own.roadCrew = builder.getUUID();
            }
            Nation n = nation();
            if (n == null || !(builder.level() instanceof ServerLevel sl)) return false;
            target = RoadPlanner.nextTile(sl, n);
            n.roadTodo = target == null ? 0 : Math.max(1, n.roadTodo);
            return target != null;
        }

        @Override
        public boolean canContinueToUse() {
            return target != null && builder.getTarget() == null && nation() != null;
        }

        @Override
        public void start() {
            timer = 0;
            stuck = 0;
        }

        @Override
        public void stop() {
            builder.getNavigation().stop();
            target = null;
        }

        @Override
        public void tick() {
            Nation n = nation();
            if (n == null || target == null || !(builder.level() instanceof ServerLevel sl)) return;
            builder.getLookControl().setLookAt(target.getX() + 0.5, target.getY() + 1.0, target.getZ() + 0.5);
            if (!target.closerToCenterThan(builder.position(), 4.0)) {
                stuck++;
                if (builder.tickCount % 20 == 0) builder.walkToward(target.above(), 0.9);
                if (stuck < 160) return; // 8秒近づけなかったら、遠くからでも置く
            }
            if (++timer < PLACE_INTERVAL) return;
            timer = 0;
            stuck = 0;
            if (RoadPlanner.canPave(sl, target) && !sl.getBlockState(target).is(net.minecraft.world.level.block.Blocks.SMOOTH_STONE)) {
                RoadPlanner.pave(sl, target);
                BlockState stone = sl.getBlockState(target);
                SoundType sound = stone.getSoundType();
                sl.playSound(null, target, sound.getPlaceSound(), SoundSource.BLOCKS, 0.6f, 0.9f);
                sl.sendParticles(new BlockParticleOption(ParticleTypes.BLOCK, stone),
                        target.getX() + 0.5, target.getY() + 1.0, target.getZ() + 0.5, 5, 0.3, 0.1, 0.3, 0.05);
                builder.swing(InteractionHand.MAIN_HAND);
                n.roadsBuilt++;
                NationManager.get(sl).setDirty();
            }
            // 次のマスへ（近いうちは歩いて続ける）
            target = RoadPlanner.nextTile(sl, n);
            if (target == null) {
                n.roadTodo = 0;
                n.announceRoadsDone(sl);
            }
        }
    }

    /** 【町】以上の国で、手があいている大工が、領地のふちに城壁を建てるAI */
    static class WallGoal extends Goal {
        private static final int PLACE_INTERVAL = 6;
        private final BuilderEntity builder;
        private BlockPos target;
        private int timer;
        private int stuck;
        private int cooldown;
        private int placed;

        WallGoal(BuilderEntity builder) {
            this.builder = builder;
            setFlags(EnumSet.of(Flag.MOVE, Flag.LOOK));
        }

        @Nullable
        private Nation nation() {
            Nation n = builder.getNation();
            if (n == null || !com.kobito.kingdom.nation.Walls.wanted(n) || !n.isIn(builder.level())) return null;
            if (RoadGoal.isRoadCrew(builder, n)) return null;
            if (n.buildSite != null && !builder.getUUID().equals(n.wallCrew)) return null;
            if (!builder.level().isDay() || n.money < 2) return null;
            return n;
        }

        @Override
        public boolean canUse() {
            if (builder.isPassenger() || builder.getTarget() != null) return false;
            if (cooldown > 0) {
                cooldown--;
                return false;
            }
            cooldown = 60;
            Nation own = builder.getNation();
            if (own != null && own.builderCount >= 3 && builder.level() instanceof ServerLevel s0
                    && !RoadGoal.isRoadCrew(builder, own)) {
                net.minecraft.world.entity.Entity crew = own.wallCrew == null ? null : s0.getEntity(own.wallCrew);
                if (crew == null || !crew.isAlive()) own.wallCrew = builder.getUUID();
            }
            Nation n = nation();
            if (n == null || !(builder.level() instanceof ServerLevel sl)) return false;
            target = com.kobito.kingdom.nation.Walls.next(sl, n);
            if (target == null && n.wallTodo != null && n.wallTodo.isEmpty()) com.kobito.kingdom.nation.Walls.finish(sl, n);
            return target != null;
        }

        @Override
        public boolean canContinueToUse() {
            return target != null && builder.getTarget() == null && nation() != null;
        }

        @Override
        public void start() {
            timer = 0;
            stuck = 0;
        }

        @Override
        public void stop() {
            builder.getNavigation().stop();
            target = null;
        }

        @Override
        public void tick() {
            Nation n = nation();
            if (n == null || target == null || !(builder.level() instanceof ServerLevel sl)) return;
            builder.getLookControl().setLookAt(target.getX() + 0.5, target.getY() + 0.5, target.getZ() + 0.5);
            if (!target.closerToCenterThan(builder.position(), 4.0)) {
                stuck++;
                if (builder.tickCount % 20 == 0) builder.walkToward(target, 0.9);
                if (stuck < 120) return;
            }
            if (++timer < PLACE_INTERVAL) return;
            timer = 0;
            stuck = 0;
            if (com.kobito.kingdom.nation.Walls.spot(sl, target.below()) != null || sl.getBlockState(target).canBeReplaced()) {
                com.kobito.kingdom.nation.Walls.place(sl, n, target);
                BlockState st = sl.getBlockState(target);
                sl.playSound(null, target, st.getSoundType().getPlaceSound(), SoundSource.BLOCKS, 0.6f, 0.9f);
                sl.sendParticles(new BlockParticleOption(ParticleTypes.BLOCK, st),
                        target.getX() + 0.5, target.getY() + 0.5, target.getZ() + 0.5, 4, 0.3, 0.1, 0.3, 0.05);
                builder.swing(InteractionHand.MAIN_HAND);
                if (++placed % 4 == 0) n.money = Math.max(0, n.money - com.kobito.kingdom.nation.Walls.COST_PER_4);
                NationManager.get(sl).setDirty();
            } else if (n.wallTodo != null && !n.wallTodo.isEmpty()) {
                n.wallTodo.remove(0);
            }
            target = com.kobito.kingdom.nation.Walls.next(sl, n);
            if (target == null && n.wallTodo != null && n.wallTodo.isEmpty()) com.kobito.kingdom.nation.Walls.finish(sl, n);
        }
    }
}
