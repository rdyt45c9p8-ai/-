package com.kobito.kingdom.block;

import com.kobito.kingdom.entity.BuilderEntity;
import com.kobito.kingdom.entity.BulletEntity;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.monster.Creeper;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import com.kobito.kingdom.entity.CitizenEntity;
import com.kobito.kingdom.entity.DoctorEntity;
import com.kobito.kingdom.entity.MerchantEntity;
import com.kobito.kingdom.entity.MinerEntity;
import com.kobito.kingdom.nation.BuildingType;
import net.minecraft.world.entity.MobSpawnType;
import net.minecraft.world.entity.monster.Pillager;
import net.minecraft.world.level.levelgen.Heightmap;
import com.kobito.kingdom.entity.FarmerEntity;
import com.kobito.kingdom.entity.KobitoEntity;
import com.kobito.kingdom.entity.PilotEntity;
import com.kobito.kingdom.entity.PresidentEntity;
import com.kobito.kingdom.entity.SailorEntity;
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
        if (be.timer % 20 == 0) fireTurrets(sl, be.nationId);
        if (be.timer % 100 != 0) return;

        NationManager mgr = NationManager.get(sl);
        Nation n = mgr.getNation(be.nationId);
        if (n == null) return;
        MinecraftServer server = sl.getServer();
        RandomSource r = sl.getRandom();
        if (!n.corePos.equals(pos)) n.corePos = pos.immutable();
        int flag = com.kobito.kingdom.nation.HouseBuilder.dyeFor(n.color).getId();   // 旗を国の色にする
        if (state.hasProperty(NationCoreBlock.COLOR) && (state.getValue(NationCoreBlock.COLOR) != flag
                || state.getValue(NationCoreBlock.PATTERN) != n.flagPattern)) {
            level.setBlock(pos, state.setValue(NationCoreBlock.COLOR, flag).setValue(NationCoreBlock.PATTERN, n.flagPattern), 3);
        }
        boolean bigTick = be.timer % 400 == 0;

        // ---- 1. 人口調査
        int sol = 0, far = 0, cit = 0, pil = 0, pre = 0, bui = 0, sai = 0, doc = 0, mer = 0, min = 0;
        for (KobitoEntity k : sl.getEntities(EntityTypeTest.forClass(KobitoEntity.class),
                e -> e.isAlive() && e.getNationId() == n.id)) {
            if (k instanceof SoldierEntity) sol++;
            else if (k instanceof FarmerEntity) far++;
            else if (k instanceof PilotEntity) pil++;
            else if (k instanceof PresidentEntity) pre++;
            else if (k instanceof BuilderEntity) bui++;
            else if (k instanceof SailorEntity) sai++;
            else if (k instanceof DoctorEntity) doc++;
            else if (k instanceof MerchantEntity) mer++;
            else if (k instanceof MinerEntity) min++;
            else if (k instanceof CitizenEntity) cit++;
        }
        n.soldiers = sol;
        n.farmers = far;
        n.citizens = cit;
        n.pilots = pil;
        n.presidents = pre;
        n.builders = bui;
        n.sailors = sai;
        n.doctors = doc;
        n.merchants = mer;
        n.miners = min;
        int pop = n.population();
        int houses = n.count(BuildingType.HOUSE);

        // ---- 2. 経済（20秒ごと）
        if (bigTick) {
            n.money += cit + pre * 2 + houses + 3 * n.count(BuildingType.MARKET)
                    + (n.has(BuildingType.SCHOOL) ? 2 : 0); // 税金（家・市場・学校でふえる）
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

        // ---- 4. 国民の募集（10秒ごとに1人。学校があると安く育つ）
        int recruitFood = n.has(BuildingType.SCHOOL) ? 5 : 8;
        BuildingType next = HouseBuilder.chooseNext(n);
        // 大工は、人口がいっぱいでも1人は来る（建物が建たなくなるのを防ぐ）
        if (be.timer % 200 == 0 && pre > 0 && bui == 0 && next != null && pop >= n.maxPopulation() && n.food >= recruitFood) {
            n.food -= recruitFood;
            KobitoEntity.spawnFor(ModEntities.BUILDER.get(), sl, n);
        } else if (be.timer % 200 == 0 && pre > 0 && pop < n.maxPopulation() && n.food >= recruitFood) {
            int wantSoldiers = (n.atWar() ? 8 : 3) + 3 * Math.min(2, n.bases.size()) + n.count(BuildingType.TOWER);
            int wantPilots = n.airports.isEmpty() ? 0 : 1;
            int wantBuilders = next == null && n.buildSite == null ? 0 : (n.money >= 60 ? 2 : 1);
            int wantCitizens = 4 + 3 * houses;
            int wantSailors = n.harbors.isEmpty() ? 0 : 1;
            int wantDoctors = n.has(BuildingType.HOSPITAL) ? 2 : (pop >= 12 ? 1 : 0);
            int wantMerchants = n.count(BuildingType.MARKET);
            int wantMiners = pop >= 10 ? (n.rank >= 2 ? 2 : 1) : 0;
            EntityType<? extends KobitoEntity> type = null;
            if (far < 3) type = ModEntities.FARMER.get();
            else if (sol < wantSoldiers) type = ModEntities.SOLDIER.get();
            else if (bui < wantBuilders) type = ModEntities.BUILDER.get();
            else if (doc < wantDoctors) type = ModEntities.DOCTOR.get();
            else if (mer < wantMerchants) type = ModEntities.MERCHANT.get();
            else if (pil < wantPilots) type = ModEntities.PILOT.get();
            else if (sai < wantSailors) type = ModEntities.SAILOR.get();
            else if (min < wantMiners) type = ModEntities.MINER.get();
            else if (cit < wantCitizens) type = ModEntities.CITIZEN.get();
            if (type != null) {
                n.food -= recruitFood;
                KobitoEntity.spawnFor(type, sl, n);
            }
        }

        // ---- 5. 建物の建築（平和で、大統領と大工がいて、お金があるとき）
        n.builderCount = bui;
        if (bigTick && n.buildSite == null) tryBuild(sl, n, mgr, pre, bui);

        // ---- 5b. ランクアップ（村 → 町 → 都市 → 大国）
        int newRank = n.computeRank();
        if (newRank > n.rank) {
            n.rank = newRank;
            n.log(sl, "【" + n.rankName() + "】になりました");
            NationManager.broadcast(server, Component.literal("🎉 ").withStyle(ChatFormatting.GOLD)
                    .append(n.displayName())
                    .append(Component.literal(" が【" + n.rankName() + "】になりました！").withStyle(ChatFormatting.GOLD)));
            NationManager.celebrate(sl, n);
            if (n.rank == com.kobito.kingdom.nation.RoadPlanner.ROAD_RANK) {
                NationManager.broadcast(server, Component.literal("🛣 ").append(n.displayName())
                        .append(" の大工が、なめらかな石の道路をつくりはじめます！").withStyle(ChatFormatting.GRAY));
            }
        }

        // ---- 5e. 軍事基地の陸軍（エイブラムス戦車・ハンビー・装甲車）
        if (be.timer % 200 == 0) spawnArmy(sl, n);

        // ---- 5d. 道路を走る車、線路を走る電車
        if (be.timer % 200 == 0) spawnCars(sl, n, r);
        if (be.timer % 200 == 100) com.kobito.kingdom.nation.Trains.spawn(sl, n, r);

        // ---- 5f. 工場の生産、ミサイル
        if (be.timer % 1200 == 600) com.kobito.kingdom.nation.Factory.produce(n);
        if (be.timer % 100 == 0) com.kobito.kingdom.entity.MissileEntity.tryLaunch(sl, n, mgr);

        // ---- 5c. できごと（豊作・盗賊）
        if (bigTick) randomEvents(sl, n, sol, r);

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
        } else if (attackers == 0 && n.capitalHp < n.maxCapitalHp()) {
            n.capitalHp = Math.min(n.maxCapitalHp(), n.capitalHp + (n.has(BuildingType.CASTLE) ? 2 : 1));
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
                } else if (n.isAlliedWith(o.id)) {
                    n.tension.put(o.id, 0); // 同盟国とは仲よし
                } else {
                    // 仲がよくて、どちらも平和なら、ときどき同盟を結ぶ
                    if (n.tension.getOrDefault(o.id, 0) <= 10 && !n.atWar() && !o.atWar()
                            && o.presidents > 0 && r.nextInt(150) == 0) {
                        mgr.formAlliance(server, n, o);
                        continue;
                    }
                    double distance = Math.sqrt(n.corePos.distSqr(o.corePos));
                    int add = r.nextInt(5) + (distance < 150 ? 2 : 0) - (n.has(BuildingType.SCHOOL) ? 1 : 0)
                            - (n.has(BuildingType.PARK) ? 1 : 0); // 学校や公園があると少しおだやか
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

    /** 次の建物を決めて、建て始める。建たないときは理由を buildStatus に書く */
    private static void tryBuild(ServerLevel sl, Nation n, NationManager mgr, int presidents, int builders) {
        List<BuildingType> list = HouseBuilder.candidates(n);
        if (list.isEmpty()) {
            n.buildStatus = "建てられる建物はぜんぶ建ちました";
            return;
        }
        if (presidents == 0) {
            n.buildStatus = "大統領がいないので、建築はお休みです";
            return;
        }
        if (n.atWar()) {
            n.buildStatus = "戦争中なので、建築はお休みです";
            return;
        }
        if (builders == 0) {
            n.buildStatus = n.food < 8 ? "大工がいません（食料が8以上たまると来ます）" : "大工がいません（もうすぐ来ます）";
            return;
        }
        if (n.buildRetry > 0) {
            n.buildRetry--;
            return;
        }
        // 【都市】になったら、新しい建物より先に、いまある建物までの道路をつくる
        if (n.rank >= com.kobito.kingdom.nation.RoadPlanner.ROAD_RANK && n.roadTodo > 0) {
            n.buildStatus = "いまは道路をつくっています。できたら次の建物を建てます";
            return;
        }
        boolean affordable = false;
        for (BuildingType t : list) {
            // 食料が少ないときは、食料を買うお金（15コイン）を残しておく
            int reserve = n.food < 20 ? 15 : 0;
            if (n.money < HouseBuilder.costOf(n, t) + reserve) continue;   // 高いものは、お金がたまるまで後回し
            affordable = true;
            if (HouseBuilder.startProject(sl, n, mgr, t, true)) {
                n.buildStatus = "";
                return;
            }
        }
        BuildingType first = list.get(0);
        if (!affordable) {
            n.buildStatus = "お金がたまったら建てます（次は" + HouseBuilder.labelOf(n, first) + "：" + HouseBuilder.costOf(n, first) + "コイン）";
        } else {
            n.buildStatus = "建てる場所が見つかりません（首都から" + HouseBuilder.MIN_DIST + "〜" + HouseBuilder.MAX_DIST
                    + "ブロックに、水や建物がなく、でこぼこが2段までの土地が必要です）";
            n.buildRetry = 2; // 1分後にまた探す
        }
    }

    /** 豊作と盗賊のできごと（20秒ごとに1回、くじ引き） */
    /** 軍事基地ごとに、ハンビー1台。【町】以上なら装甲車、戦争中はエイブラムス戦車も出す */
    private static void spawnArmy(ServerLevel sl, Nation n) {
        if (n.vehicleCooldown > 0) {
            n.vehicleCooldown = Math.max(0, n.vehicleCooldown - 200);
            return;
        }
        if (n.money < 10) return;
        List<? extends com.kobito.kingdom.entity.ArmyVehicleEntity> all = sl.getEntities(
                EntityTypeTest.forClass(com.kobito.kingdom.entity.ArmyVehicleEntity.class), v -> v.isAlive() && v.getNationId() == n.id);
        for (BlockPos base : n.bases) {
            if (!sl.isLoaded(base)) continue;
            java.util.EnumSet<com.kobito.kingdom.entity.ArmyVehicleEntity.Kind> want =
                    java.util.EnumSet.of(com.kobito.kingdom.entity.ArmyVehicleEntity.Kind.HUMVEE);
            if (n.rank >= 1 || n.atWar()) want.add(com.kobito.kingdom.entity.ArmyVehicleEntity.Kind.APC);
            if (n.atWar() || n.rank >= 2) want.add(com.kobito.kingdom.entity.ArmyVehicleEntity.Kind.ABRAMS);
            for (com.kobito.kingdom.entity.ArmyVehicleEntity v : all) if (v.getBase().equals(base)) want.remove(v.getKind());
            for (com.kobito.kingdom.entity.ArmyVehicleEntity.Kind k : want) {
                BlockPos g = sl.getHeightmapPos(net.minecraft.world.level.levelgen.Heightmap.Types.MOTION_BLOCKING_NO_LEAVES,
                        base.offset(2 + k.ordinal(), 0, 2));
                com.kobito.kingdom.entity.ArmyVehicleEntity v = ModEntities.ARMY_VEHICLE.get().create(sl);
                if (v == null) continue;
                v.setup(n, base, k);
                v.moveTo(g.getX() + 0.5, g.getY(), g.getZ() + 0.5, sl.getRandom().nextFloat() * 360f, 0f);
                sl.addFreshEntity(v);
                n.money -= 10;
                NationManager.tellNearby(sl, Vec3.atCenterOf(base), 64, Component.literal("🪖 ").append(n.displayName())
                        .append(Component.literal(" の軍事基地に" + k.label + "が配備されました").withStyle(ChatFormatting.GRAY)));
                return; // 1回に1台ずつ
            }
        }
    }

    /** なめらかな石の道路（プレイヤーが置いた石もふくむ）の長さに合わせて、車を出す（最大6台） */
    private static void spawnCars(ServerLevel sl, Nation n, RandomSource r) {
        java.util.Map<Long, Integer> net = com.kobito.kingdom.nation.RoadPlanner.network(sl, n);
        if (net.size() < 6) return;
        int want = Math.min(6, 1 + net.size() / 15);
        int have = sl.getEntities(EntityTypeTest.forClass(com.kobito.kingdom.entity.CarEntity.class),
                c -> c.isAlive() && c.getNationId() == n.id).size();
        if (have >= want) return;
        List<Long> keys = new ArrayList<>(net.keySet());
        for (int tries = 0; tries < 10; tries++) {
            long k = keys.get(r.nextInt(keys.size()));
            int x = com.kobito.kingdom.nation.RoadPlanner.keyX(k), z = com.kobito.kingdom.nation.RoadPlanner.keyZ(k);
            // 走れる道がつながっているマスから出す
            if (com.kobito.kingdom.nation.RoadPlanner.randomTrip(net, k, r).isEmpty()) continue;
            com.kobito.kingdom.entity.CarEntity car = ModEntities.CAR.get().create(sl);
            if (car == null) return;
            car.setup(n, r);
            car.moveTo(x + 0.5, net.get(k) + 1.0, z + 0.5, r.nextFloat() * 360f, 0f);
            sl.addFreshEntity(car);
            return;
        }
    }

    private static void randomEvents(ServerLevel sl, Nation n, int soldiers, RandomSource r) {
        if (r.nextInt(150) == 0) harvest(sl, n);
        if (sl.isNight() && soldiers >= 3 && r.nextInt(120) == 0) bandits(sl, n);
        if (!n.atWar() && n.presidents > 0 && r.nextInt(300) == 0) festival(sl, n);
    }

    /** 豊作：食料 +30 */
    public static void harvest(ServerLevel sl, Nation n) {
        n.food += 30;
        NationManager.broadcast(sl.getServer(), Component.literal("🌾 ").withStyle(ChatFormatting.GREEN)
                .append(n.displayName())
                .append(Component.literal(" は今年は豊作です！ 食料 +30").withStyle(ChatFormatting.GREEN)));
    }

    /** お祭り：花火が上がって、緊張がやわらぎ、お金が少しふえる */
    public static void festival(ServerLevel sl, Nation n) {
        n.money += 10;
        for (Integer id : new ArrayList<>(n.tension.keySet())) n.tension.put(id, Math.max(0, n.tension.get(id) - 20));
        NationManager.broadcast(sl.getServer(), Component.literal("🎆 ").withStyle(ChatFormatting.LIGHT_PURPLE)
                .append(n.displayName())
                .append(Component.literal(" でお祭りが開かれています！ みんな楽しそう！ お金 +10、ほかの国との緊張度 -20")
                        .withStyle(ChatFormatting.LIGHT_PURPLE)));
        NationManager.celebrate(sl, n);
        for (KobitoEntity k : sl.getEntitiesOfClass(KobitoEntity.class, new AABB(n.corePos).inflate(24),
                k -> k.getNationId() == n.id)) {
            k.getJumpControl().jump();
            sl.sendParticles(ParticleTypes.NOTE, k.getX(), k.getY() + 1.1, k.getZ(), 1, 0, 0, 0, 0);
        }
    }

    /** 盗賊（略奪者）が2〜4人あらわれる。出せなかったら0 */
    public static int bandits(ServerLevel sl, Nation n) {
        MinecraftServer server = sl.getServer();
        RandomSource r = sl.getRandom();
        {
            int count = 2 + r.nextInt(3);
            double ang = r.nextDouble() * Math.PI * 2;
            int x = n.corePos.getX() + (int) (Math.cos(ang) * 22);
            int z = n.corePos.getZ() + (int) (Math.sin(ang) * 22);
            if (!sl.isLoaded(new BlockPos(x, 0, z))) return 0;
            int y = sl.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, x, z);
            int made = 0;
            for (int i = 0; i < count; i++) {
                Pillager p = EntityType.PILLAGER.create(sl);
                if (p == null) continue;
                p.moveTo(x + r.nextInt(3) - 1 + 0.5, y, z + r.nextInt(3) - 1 + 0.5, r.nextFloat() * 360f, 0);
                p.finalizeSpawn(sl, sl.getCurrentDifficultyAt(p.blockPosition()), MobSpawnType.EVENT, null, null);
                p.setCustomName(Component.literal("盗賊").withStyle(ChatFormatting.DARK_RED));
                p.setPersistenceRequired();
                sl.addFreshEntity(p);
                made++;
            }
            if (made > 0) {
                NationManager.broadcast(server, Component.literal("🏴 ").withStyle(ChatFormatting.DARK_RED)
                        .append(n.displayName())
                        .append(Component.literal(" に盗賊が" + made + "人あらわれました！ 兵士たちが迎え撃ちます！")
                                .withStyle(ChatFormatting.RED)));
            }
            return made;
        }
    }

    /** 軍事基地の機関銃：近くの敵の兵士やモンスターを撃つ（1秒ごと） */
    private static void fireTurrets(ServerLevel sl, int nationId) {
        NationManager mgr = NationManager.get(sl);
        Nation n = mgr.getNation(nationId);
        if (n == null) return;
        n.bases.removeIf(b -> sl.isLoaded(b) && !sl.getBlockState(b).is(ModBlocks.MILITARY_BASE.get()));
        List<Vec3> guns = new ArrayList<>();
        List<Double> ranges = new ArrayList<>();
        for (BlockPos base : n.bases) {
            if (!sl.isLoaded(base)) continue;
            guns.add(new Vec3(base.getX() + 0.5, base.getY() + 1.4, base.getZ() + 0.5));
            ranges.add(MilitaryBaseBlock.TURRET_RANGE);
        }
        for (Nation.Building b : n.buildings) {   // 見張り塔のてっぺんからも撃つ
            if (b.type() != BuildingType.TOWER) continue;
            BlockPos top = b.top();
            if (!sl.isLoaded(top)) continue;
            guns.add(new Vec3(top.getX() + 0.5, top.getY() + 0.6, top.getZ() + 0.5));
            ranges.add(18.0);
        }
        for (int gi = 0; gi < guns.size(); gi++) {
            Vec3 gun = guns.get(gi);
            double range = ranges.get(gi);
            BlockPos base = BlockPos.containing(gun);
            LivingEntity target = null;
            double best = range * range;
            for (LivingEntity e : sl.getEntitiesOfClass(LivingEntity.class,
                    new AABB(base).inflate(range), LivingEntity::isAlive)) {
                boolean enemy = (e instanceof Monster && !(e instanceof Creeper) && !(e instanceof KobitoEntity))
                        || (e instanceof SoldierEntity s && n.isAtWarWith(s.getNationId()));
                if (!enemy) continue;
                double d = e.distanceToSqr(gun);
                if (d < best && sl.clip(new ClipContext(gun, e.getEyePosition(), ClipContext.Block.COLLIDER,
                        ClipContext.Fluid.NONE, null)).getType() == HitResult.Type.MISS) {
                    best = d;
                    target = e;
                }
            }
            if (target == null) continue;
            for (int i = 0; i < 2; i++) {
                BulletEntity bullet = new BulletEntity(sl, gun.x, gun.y, gun.z, n.id, 3.0f);
                bullet.shoot(target.getX() - gun.x, target.getY(0.5) - gun.y, target.getZ() - gun.z, 2.8f, 2.5f);
                sl.addFreshEntity(bullet);
            }
            sl.playSound(null, base, SoundEvents.FIREWORK_ROCKET_BLAST, SoundSource.BLOCKS, 0.9f, 1.9f);
            sl.sendParticles(ParticleTypes.SMOKE, gun.x, gun.y, gun.z, 3, 0.1, 0.1, 0.1, 0.01);
        }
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
