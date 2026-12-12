package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.HouseBuilder;
import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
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
        if (nation.buildSite != null) return "いま家を建ててるところだよ！ トンテンカン！";
        if (nation.houses.size() >= HouseBuilder.MAX_HOUSES) return "この国にはもう家がいっぱいあるよ。";
        return "お金が " + HouseBuilder.HOUSE_COST + " コインたまったら、また家を建てるよ！（いまの家: " + nation.houses.size() + "軒）";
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

        BuildGoal(BuilderEntity builder) {
            this.builder = builder;
            setFlags(EnumSet.of(Flag.MOVE, Flag.LOOK));
        }

        @Nullable
        private Nation project() {
            Nation n = builder.getNation();
            if (n == null || n.buildSite == null || !n.isIn(builder.level())) return null;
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
                plan = HouseBuilder.blueprint(n.buildSite, n.buildFacing, n.color);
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
                    BlockPos front = n.buildSite.offset(2, 0, 2).relative(n.buildFacing, 4);
                    builder.walkToward(stuck > 60 ? p : front, 0.9);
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
                    for (LivingEntity e : inside) {
                        if (e instanceof net.minecraft.world.entity.Mob mob && !(e instanceof Player)) mob.getNavigation().moveTo(p.getX() + 3.5, p.getY(), p.getZ() + 3.5, 1.0);
                    }
                    return;
                }
            }

            place(sl, next);
            n.buildProgress++;
            NationManager.get(sl).setDirty();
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
}
