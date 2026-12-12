package com.kobito.kingdom.block;

import com.kobito.kingdom.entity.BuilderEntity;
import com.kobito.kingdom.entity.CitizenEntity;
import com.kobito.kingdom.entity.FarmerEntity;
import com.kobito.kingdom.entity.KobitoEntity;
import com.kobito.kingdom.entity.PilotEntity;
import com.kobito.kingdom.entity.PresidentEntity;
import com.kobito.kingdom.entity.SoldierEntity;
import com.kobito.kingdom.nation.HouseBuilder;
import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import com.kobito.kingdom.registry.ModBlocks;
import com.kobito.kingdom.registry.ModEntities;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.entity.EntityTypeTest;
import net.minecraft.world.phys.AABB;

import java.util.ArrayList;
import java.util.List;

/**
 * 首都ブロックの中身。5秒ごとに国の「政治」を動かす：
 * 人口調査、経済、選挙、兵士などの募集、首都の防衛、外交（戦争と平和）。
 */
public class NationCoreBlockEntity extends BlockEntity {
    private static final int RECRUIT_FOOD = 8;

    private int nationId = -1;
    private int timer;

    public NationCoreBlockEntity(BlockPos pos, BlockState state) {
        super(ModBlocks.NATION_CORE_BE.get(), pos, state);
    }

    public int getNationId() {
        return nationId;
    }

    public void setNationId(int id) {
        this.nationId = id;
        setChanged();
    }

    public static void serverTick(Level level, BlockPos pos, BlockState state, NationCoreBlockEntity be) {
        if (!(level instanceof ServerLevel sl)) return;
        be.timer++;
        if (be.timer % 100 != 0) return;

        NationManager mgr = NationManager.get(sl);
        Nation n = mgr.getNation(be.nationId);
        if (n == null) return;
        MinecraftServer server = sl.getServer();
        RandomSource r = sl.getRandom();
        if (!n.corePos.equals(pos)) n.corePos = pos.immutable();
        boolean bigTick = be.timer % 400 == 0;

        // ---- 1. 人口調査
        int sol = 0, far = 0, cit = 0, pil = 0, pre = 0, bui = 0;
        for (KobitoEntity k : sl.getEntities(EntityTypeTest.forClass(KobitoEntity.class),
                e -> e.isAlive() && e.getNationId() == n.id)) {
            if (k instanceof SoldierEntity) sol++;
            else if (k instanceof FarmerEntity) far++;
            else if (k instanceof PilotEntity) pil++;
            else if (k instanceof PresidentEntity) pre++;
            else if (k instanceof BuilderEntity) bui++;
            else if (k instanceof CitizenEntity) cit++;
        }
        n.soldiers = sol;
        n.farmers = far;
        n.citizens = cit;
        n.pilots = pil;
        n.presidents = pre;
        n.builders = bui;
        int pop = n.population();

        // ---- 2. 経済（20秒ごと）
        if (bigTick) {
            n.money += cit + pre * 2 + n.houses.size(); // 税金（家が多いと少しふえる）
            n.food -= (pop + 3) / 4;             // みんなでごはん
            if (n.food < 0) n.food = 0;
            if (n.food < 10 && n.money >= 15) {  // 食料を輸入
                n.money -= 15;
                n.food += 12;
            }
            if (n.food > 120) {                  // 余った食料を輸出
                n.food -= 20;
                n.money += 15;
            }
        }

        // ---- 3. 大統領と選挙
        if (pre == 0) {
            n.presidentlessTicks += 100;
            boolean first = n.presidentName.isEmpty();
            if (first || n.presidentlessTicks >= 600) {
                PresidentEntity p = KobitoEntity.spawnFor(ModEntities.PRESIDENT.get(), sl, n);
                if (p != null) {
                    n.presidentName = p.getKobitoName();
                    n.presidentlessTicks = 0;
                    if (!first) {
                        NationManager.broadcast(server, Component.literal("🗳 ").withStyle(ChatFormatting.YELLOW)
                                .append(n.displayName())
                                .append(Component.literal(" で選挙が行われ、新しい大統領「" + p.getKobitoName() + "」が当選しました！")
                                        .withStyle(ChatFormatting.YELLOW)));
                    }
                }
            }
        } else {
            n.presidentlessTicks = 0;
        }

        // ---- 4. 国民の募集（10秒ごとに1人）
        if (be.timer % 200 == 0 && pre > 0 && pop < n.maxPopulation() && n.food >= RECRUIT_FOOD) {
            int wantSoldiers = n.atWar() ? 8 : 3;
            int wantPilots = n.airports.isEmpty() ? 0 : 1;
            int wantBuilders = n.houses.size() >= HouseBuilder.MAX_HOUSES ? 0 : (n.money >= 60 ? 2 : 1);
            int wantCitizens = 4 + 2 * n.houses.size();
            EntityType<? extends KobitoEntity> type = null;
            if (far < 3) type = ModEntities.FARMER.get();
            else if (sol < wantSoldiers) type = ModEntities.SOLDIER.get();
            else if (bui < wantBuilders) type = ModEntities.BUILDER.get();
            else if (pil < wantPilots) type = ModEntities.PILOT.get();
            else if (cit < wantCitizens) type = ModEntities.CITIZEN.get();
            if (type != null) {
                n.food -= RECRUIT_FOOD;
                KobitoEntity.spawnFor(type, sl, n);
            }
        }

        // ---- 5. 家の建築（平和で、大統領と大工がいて、お金があるとき）
        if (bigTick && pre > 0 && bui > 0 && !n.atWar() && n.buildSite == null
                && n.houses.size() < HouseBuilder.MAX_HOUSES && n.money >= HouseBuilder.HOUSE_COST
                && (n.houses.size() < 2 || pop >= n.maxPopulation() - 6)) {
            HouseBuilder.startProject(sl, n, mgr, true);
        }

        // ---- 6. 首都の防衛
        int attackers = 0, defenders = 0;
        Nation attackerNation = null;
        for (SoldierEntity s : sl.getEntitiesOfClass(SoldierEntity.class, new AABB(pos).inflate(8, 4, 8), Entity::isAlive)) {
            if (s.getNationId() == n.id) defenders++;
            else if (n.isAtWarWith(s.getNationId())) {
                attackers++;
                if (attackerNation == null) attackerNation = mgr.getNation(s.getNationId());
            }
        }
        if (attackers > 0 && defenders == 0) {
            int before = n.capitalHp;
            n.capitalHp -= 4 * attackers;
            sl.sendParticles(ParticleTypes.LARGE_SMOKE, pos.getX() + 0.5, pos.getY() + 1.2, pos.getZ() + 0.5, 8, 0.4, 0.3, 0.4, 0.01);
            if (before > 50 && n.capitalHp <= 50) {
                NationManager.broadcast(server, Component.literal("🚨 ").withStyle(ChatFormatting.RED)
                        .append(n.displayName())
                        .append(Component.literal(" の首都が敵軍に攻められています！（首都HP " + n.capitalHp + "）")
                                .withStyle(ChatFormatting.RED)));
            }
            if (n.capitalHp <= 0) mgr.surrender(server, n, attackerNation);
        } else if (attackers == 0 && n.capitalHp < Nation.MAX_CAPITAL_HP) {
            n.capitalHp++;
        }

        // ---- 7. 外交（大統領がいるときだけ、20秒ごと）
        if (bigTick && pre > 0) {
            List<Nation> others = new ArrayList<>(mgr.all());
            for (Nation o : others) {
                if (o.id == n.id || !o.dimension.equals(n.dimension)) continue;
                if (n.isAtWarWith(o.id)) {
                    int wt = n.warTicks.merge(o.id, 400, Integer::sum);
                    // 10分以上たつと、ときどき平和条約を結ぶ
                    if (wt >= 12000 && r.nextInt(5) == 0) {
                        mgr.makePeace(server, n, o, "長い戦争に疲れたからです。");
                    }
                } else {
                    double distance = Math.sqrt(n.corePos.distSqr(o.corePos));
                    int add = r.nextInt(5) + (distance < 150 ? 2 : 0);
                    n.addTension(o.id, add);
                    if (n.tension.getOrDefault(o.id, 0) >= 100) {
                        if (sol >= 2) {
                            mgr.declareWar(server, n, o);
                        } else {
                            n.tension.put(o.id, 60); // 兵士が足りないので我慢
                        }
                    }
                }
            }
        }

        mgr.setDirty();
    }

    @Override
    protected void saveAdditional(CompoundTag tag) {
        super.saveAdditional(tag);
        tag.putInt("NationId", nationId);
    }

    @Override
    public void load(CompoundTag tag) {
        super.load(tag);
        nationId = tag.contains("NationId") ? tag.getInt("NationId") : -1;
    }
}
