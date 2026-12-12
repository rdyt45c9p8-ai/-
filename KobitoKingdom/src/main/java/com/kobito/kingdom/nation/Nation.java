package com.kobito.kingdom.nation;

import com.kobito.kingdom.block.MiniKind;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.Tag;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.network.chat.Style;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** 1つの小人の国のデータ */
public class Nation {
    public static final int MAX_CAPITAL_HP = 100;
    public static final String[] RANK_NAMES = {"村", "町", "都市", "大国"};

    /** 大工が建てた建物 */
    public record Building(BuildingType type, BlockPos origin, Direction facing, int variant) {
        public Building(BuildingType type, BlockPos origin, Direction facing) {
            this(type, origin, facing, -1);
        }

        /** 何ブロック四方か（1.2までの大きな家は5） */
        public int size() {
            return sizeOf(type, variant);
        }

        /** 建物の中の真ん中（床の1つ上）。ミニチュアなら、入口の前 */
        public BlockPos center() {
            if (mini() != null) return HouseBuilder.localToWorld(origin, facing, size(), 1, 1, 0);
            return origin.offset(size() / 2, 1, size() / 2);
        }

        /** ミニチュアの家の種類（ほかの建物や、前のバージョンの家はnull） */
        @org.jetbrains.annotations.Nullable
        public MiniKind miniKind() {
            return type == BuildingType.HOUSE && variant >= 0 ? MiniKind.byId(variant) : null;
        }

        /** ミニチュアの建物の種類（家も市場なども。前のバージョンの大きな建物はnull） */
        @org.jetbrains.annotations.Nullable
        public MiniKind mini() {
            return variant >= 0 ? MiniKind.byId(variant) : null;
        }

        /** ミニチュアの建物のてっぺん（見張り塔の機関銃の場所） */
        public BlockPos top() {
            MiniKind k = mini();
            if (k == null) return center().above(9);
            return HouseBuilder.localToWorld(origin, facing, size(), 1, 1 + k.height, 1);
        }

        /** 住める国民の数 */
        public int capacity() {
            if (type != BuildingType.HOUSE) return 0;
            MiniKind k = miniKind();
            return k == null ? 4 : k.capacity;
        }

        /** 玄関の前（夜に帰ってくる場所） */
        public BlockPos entrance() {
            if (miniKind() == null) return center();
            return HouseBuilder.localToWorld(origin, facing, size(), 1, 1, 0);
        }
    }

    public static int sizeOf(BuildingType type, int variant) {
        if (variant >= 0) return 3;   // ミニチュアは3×3の土地
        return type == BuildingType.HOUSE ? 5 : type.size;
    }

    public final int id;
    public String name;
    public int color;
    public BlockPos corePos;
    public String dimension;

    public int food = 40;
    public int money = 20;
    public int capitalHp = MAX_CAPITAL_HP;
    public String presidentName = "";

    // ---------------------------------------------------------------- 王様（プレイヤー）と領地

    /** この国の王様（建国の旗を置いたプレイヤー）。いなければnull */
    @org.jetbrains.annotations.Nullable
    public UUID owner;
    public String ownerName = "";
    /** 領地の杖で決めた領地（決めていなければ、首都から32ブロック四方） */
    public boolean territorySet;
    public int terrMinX, terrMinZ, terrMaxX, terrMaxZ;
    public static final int DEFAULT_TERRITORY = 32;

    public int tMinX() { return territorySet ? terrMinX : corePos.getX() - DEFAULT_TERRITORY; }
    public int tMinZ() { return territorySet ? terrMinZ : corePos.getZ() - DEFAULT_TERRITORY; }
    public int tMaxX() { return territorySet ? terrMaxX : corePos.getX() + DEFAULT_TERRITORY; }
    public int tMaxZ() { return territorySet ? terrMaxZ : corePos.getZ() + DEFAULT_TERRITORY; }

    /** (x, z) がこの国の領地の中か */
    public boolean inTerritory(int x, int z) {
        return x >= tMinX() && x <= tMaxX() && z >= tMinZ() && z <= tMaxZ();
    }

    public boolean isOwner(net.minecraft.world.entity.player.Player p) {
        return owner != null && owner.equals(p.getUUID());
    }

    public void setOwner(net.minecraft.world.entity.player.Player p) {
        owner = p.getUUID();
        ownerName = p.getGameProfile().getName();
    }
    /** 国のランク（0:村 1:町 2:都市 3:大国） */
    public int rank;
    /** 旗のもよう（0むじ・1よこじま・2十字・3まる・4たてじま・5左上の四角） */
    public int flagPattern;
    public static final String[] FLAG_PATTERNS = {"むじ", "よこじま", "十字", "まる", "たてじま", "左上の四角"};
    /** 工場が作った資源（王様が受け取るまでたまる） */
    public int goods;
    /** 城壁を建て終わったか */
    public boolean wallsDone;
    /** 城壁のまだ建てていない場所（建てる係の大工が使う） */
    public transient java.util.List<BlockPos> wallTodo;
    public transient java.util.UUID wallCrew;
    /** ミサイルを次に撃てるまでの時間 */
    public transient int missileCooldown;
    /** 国の歴史（「3日目：建国しました」など）。新しいものが後ろ */
    public final List<String> history = new ArrayList<>();

    /** 国の歴史に書きこむ */
    public void log(Level level, String text) {
        long day = level.getDayTime() / 24000L + 1;
        history.add(day + "日目：" + text);
        while (history.size() > 200) history.remove(0);
    }
    /** つくった道路のマスの数 */
    public int roadsBuilt;
    /** のこりの道路（0ならできあがり。保存しない） */
    public transient int roadTodo = 1;
    /** 道路係の大工（大工が2人以上いるとき、建物の建築中も道路をつくる。保存しない） */
    public transient java.util.UUID roadCrew;
    /** 大工の人数（保存しない） */
    public transient int builderCount;
    /** 陸軍の乗り物がこわされたあと、次が出るまでの時間（保存しない） */
    public transient int vehicleCooldown;
    /** 車が走れる道路（なめらかな石）のマス。調べた時間といっしょに覚えておく（保存しない） */
    public transient java.util.Map<Long, Integer> roadNet;
    public transient long roadNetTime;
    /** 線路（レール）のマス */
    public transient java.util.Map<Long, Integer> railNet;
    public transient long railNetTime;
    /** 道路の完成をもう知らせたか（保存しない） */
    private transient boolean roadsAnnounced;

    /** 戦争中の国のID */
    public final Set<Integer> enemies = new HashSet<>();
    /** 同盟国のID */
    public final Set<Integer> allies = new HashSet<>();
    /** 他の国との緊張度（100で戦争） */
    public final Map<Integer, Integer> tension = new HashMap<>();
    /** 戦争が続いている時間（tick） */
    public final Map<Integer, Integer> warTicks = new HashMap<>();
    public final List<BlockPos> airports = new ArrayList<>();
    /** 軍事基地 */
    public final List<BlockPos> bases = new ArrayList<>();
    /** 港 */
    public final List<BlockPos> harbors = new ArrayList<>();
    /** 完成した建物 */
    public final List<Building> buildings = new ArrayList<>();
    /** 建築中の建物（なければnull） */
    public BlockPos buildSite;
    public BuildingType buildType = BuildingType.HOUSE;
    /** 建築中の家の種類（MiniKindの番号。-1は前のバージョンの大きな家） */
    public int buildVariant = -1;
    /** 建築中の建物の玄関の向き */
    public Direction buildFacing = Direction.NORTH;
    /** 建築中の建物で、何個目のブロックまで置いたか */
    public int buildProgress;
    /** プレイヤーが国にくれた物の合計ポイント */
    public final Map<UUID, Integer> donations = new HashMap<>();
    /** 名誉国民になったプレイヤー */
    public final Set<UUID> honorary = new HashSet<>();

    // 人口調査の結果（保存しない）
    public int soldiers, farmers, citizens, pilots, presidents, builders, sailors, doctors, merchants, miners;
    public int presidentlessTicks;
    /** 建築のようす（保存しない。/kobito info で見られる） */
    public String buildStatus = "";
    /** 建てる場所が見つからなかったとき、次に探すまでの待ち時間 */
    public int buildRetry;

    public Nation(int id, String name, int color, BlockPos corePos, String dimension) {
        this.id = id;
        this.name = name;
        this.color = color;
        this.corePos = corePos;
        this.dimension = dimension;
    }

    public boolean isAtWarWith(int otherId) {
        return enemies.contains(otherId);
    }

    public boolean isAlliedWith(int otherId) {
        return allies.contains(otherId);
    }

    public boolean atWar() {
        return !enemies.isEmpty();
    }

    public boolean isIn(Level level) {
        return level.dimension().location().toString().equals(dimension);
    }

    public int population() {
        return soldiers + farmers + citizens + pilots + presidents + builders + sailors + doctors + merchants + miners;
    }

    public void addTension(int otherId, int amount) {
        int v = Math.max(0, tension.getOrDefault(otherId, 0) + amount);
        tension.put(otherId, v);
    }

    // ---------------------------------------------------------------- 建物

    public int count(BuildingType type) {
        int c = 0;
        for (Building b : buildings) if (b.type() == type) c++;
        return c;
    }

    public boolean has(BuildingType type) {
        return count(type) > 0;
    }

    /** pos から一番近い、その種類の建物（なければnull） */
    @Nullable
    public Building nearestBuilding(BuildingType type, BlockPos pos) {
        Building best = null;
        double bestDist = Double.MAX_VALUE;
        for (Building b : buildings) {
            if (b.type() != type) continue;
            double d = b.center().distSqr(pos);
            if (d < bestDist) {
                bestDist = d;
                best = b;
            }
        }
        return best;
    }

    /** 家が多いほど、たくさんの国民が住める */
    public int maxPopulation() {
        int homes = 0;
        for (Building b : buildings) homes += b.capacity();
        return Math.min(70, 18 + homes + (has(BuildingType.CASTLE) ? 6 : 0));
    }

    /** お城があると首都が固くなる */
    public int maxCapitalHp() {
        return has(BuildingType.CASTLE) ? 150 : MAX_CAPITAL_HP;
    }

    /** 道路ができあがったら、ニュースで知らせる */
    public void announceRoadsDone(net.minecraft.server.level.ServerLevel level) {
        if (roadsAnnounced || roadsBuilt == 0) return;
        roadsAnnounced = true;
        RoadPlanner.invalidate(this);
        NationManager.broadcast(level.getServer(), Component.literal("🛣 ").append(displayName())
                .append(" の道路ができあがりました！ 小さな車が走りはじめます").withStyle(ChatFormatting.GRAY));
    }

    /** いまの建物と人口から決まるランク */
    public int computeRank() {
        int b = buildings.size();
        int pop = population();
        if (b >= 10 && has(BuildingType.CASTLE) && pop >= 24) return 3;
        if (b >= 6 && pop >= 18) return 2;
        if (b >= 3) return 1;
        return 0;
    }

    /** 建築中の建物の名前（家なら一軒家・タワマンなど） */
    public String buildLabel() {
        return buildVariant >= 0 ? MiniKind.byId(buildVariant).label : buildType.label;
    }

    /** 建築中の建物の大きさ */
    public int buildSize() {
        return sizeOf(buildType, buildVariant);
    }

    public String rankName() {
        return RANK_NAMES[Math.max(0, Math.min(RANK_NAMES.length - 1, rank))];
    }

    /** pos から一番近い施設（なければnull） */
    @Nullable
    public static BlockPos nearest(List<BlockPos> list, BlockPos pos) {
        BlockPos best = null;
        double bestDist = Double.MAX_VALUE;
        for (BlockPos p : list) {
            double d = p.distSqr(pos);
            if (d < bestDist) {
                bestDist = d;
                best = p;
            }
        }
        return best;
    }

    public MutableComponent displayName() {
        return Component.literal(name).withStyle(Style.EMPTY.withColor(color).withBold(true));
    }

    // ---------------------------------------------------------------- レポート

    /** 国の状況レポート（大統領や首都ブロックを右クリックしたとき） */
    public List<Component> report(NationManager mgr) {
        List<Component> lines = new ArrayList<>();
        lines.add(Component.literal("===== ").append(displayName()).append(" (ID " + id + ") 【" + rankName() + "】 ====="));
        lines.add(Component.literal("👑 大統領: " + (presidents > 0 && !presidentName.isEmpty() ? presidentName : "不在（もうすぐ選挙）")
                + (owner != null ? "   🤴 王様: " + ownerName : "")));
        lines.add(Component.literal("🗺 領地: (" + tMinX() + ", " + tMinZ() + ") 〜 (" + tMaxX() + ", " + tMaxZ() + ") "
                + (tMaxX() - tMinX() + 1) + "×" + (tMaxZ() - tMinZ() + 1) + "ブロック" + (territorySet ? "" : "（まだ決めていません）")));
        lines.add(Component.literal("👥 人口: " + population() + "人 / 上限" + maxPopulation() + "人"));
        lines.add(Component.literal("   兵士" + soldiers + " 農家" + farmers + " 市民" + citizens + " 大工" + builders
                + " パイロット" + pilots + " 船乗り" + sailors + " 医者" + doctors + " 商人" + merchants + " 鉱夫" + miners)
                .withStyle(ChatFormatting.GRAY));
        StringBuilder bs = new StringBuilder("🏘 建物: ");
        boolean any = false;
        for (BuildingType t : BuildingType.values()) {
            int c = count(t);
            if (c == 0) continue;
            any = true;
            if (t == BuildingType.HOUSE) {
                int old = 0;
                java.util.EnumMap<MiniKind, Integer> kinds = new java.util.EnumMap<>(MiniKind.class);
                for (Building b : buildings) {
                    if (b.type() != BuildingType.HOUSE) continue;
                    if (b.miniKind() == null) old++;
                    else kinds.merge(b.miniKind(), 1, Integer::sum);
                }
                kinds.forEach((k, v) -> bs.append(k.icon).append(k.label).append(v).append(" "));
                if (old > 0) bs.append("🏠大きな家").append(old).append(" ");
                continue;
            }
            bs.append(t.icon).append(t.label).append(c).append(" ");
        }
        if (!any) bs.append("まだありません ");
        if (buildSite != null) {
            int total = HouseBuilder.blueprint(buildType, buildVariant, buildSite, buildFacing, color).size();
            bs.append("（いま").append(buildLabel()).append("を建築中 ").append(Math.min(99, buildProgress * 100 / total)).append("%）");
        } else if (!buildStatus.isEmpty()) {
            bs.append("（").append(buildStatus).append("）");
        }
        lines.add(Component.literal(bs.toString()));
        if (rank >= RoadPlanner.ROAD_RANK || roadsBuilt > 0) {
            lines.add(Component.literal("🛣 道路: " + roadsBuilt + "マス" + (rank < RoadPlanner.ROAD_RANK ? ""
                    : roadTodo == 0 ? "（できあがり！ 車が走っています）" : "（大工がつくっています）")));
        } else {
            lines.add(Component.literal("🛣 道路: 【都市】になると、大工がなめらかな石の道路をつくります").withStyle(ChatFormatting.GRAY));
        }
        lines.add(Component.literal("🌾 食料: " + food + "   💰 お金: " + money + "コイン"));
        lines.add(Component.literal("🏰 首都HP: " + capitalHp + "/" + maxCapitalHp() + "   ✈ 空港: " + airports.size() + "か所"
                + "   🪖 軍事基地: " + bases.size() + "か所   ⚓ 港: " + harbors.size() + "か所"));
        if (!allies.isEmpty()) {
            MutableComponent al = Component.literal("🤝 同盟国: ").withStyle(ChatFormatting.AQUA);
            boolean first = true;
            for (int a : allies) {
                Nation an = mgr.getNation(a);
                if (an == null) continue;
                if (!first) al.append(", ");
                al.append(an.displayName());
                first = false;
            }
            lines.add(al);
        }
        if (atWar()) {
            MutableComponent war = Component.literal("⚔ 戦争中: ").withStyle(ChatFormatting.RED);
            boolean first = true;
            for (int e : enemies) {
                Nation en = mgr.getNation(e);
                if (en == null) continue;
                if (!first) war.append(", ");
                war.append(en.displayName());
                first = false;
            }
            lines.add(war);
        } else {
            lines.add(Component.literal("🕊 いまは平和です").withStyle(ChatFormatting.GREEN));
        }
        for (Map.Entry<Integer, Integer> e : tension.entrySet()) {
            Nation other = mgr.getNation(e.getKey());
            if (other == null || isAtWarWith(other.id) || isAlliedWith(other.id) || e.getValue() <= 0) continue;
            lines.add(Component.literal("   ・").append(other.displayName())
                    .append(" との緊張度: " + Math.min(100, e.getValue()) + "%")
                    .withStyle(e.getValue() >= 70 ? ChatFormatting.GOLD : ChatFormatting.GRAY));
        }
        if (!honorary.isEmpty()) {
            lines.add(Component.literal("🎖 名誉国民: " + honorary.size() + "人").withStyle(ChatFormatting.GOLD));
        }
        return lines;
    }

    // ---------------------------------------------------------------- 保存

    public CompoundTag save() {
        CompoundTag t = new CompoundTag();
        t.putInt("Id", id);
        t.putString("Name", name);
        t.putInt("Color", color);
        t.putLong("Core", corePos.asLong());
        t.putString("Dim", dimension);
        t.putInt("Food", food);
        t.putInt("Money", money);
        t.putInt("CapitalHp", capitalHp);
        t.putString("President", presidentName);
        if (owner != null) {
            t.putUUID("Owner", owner);
            t.putString("OwnerName", ownerName);
        }
        if (territorySet) t.putIntArray("Territory", new int[]{terrMinX, terrMinZ, terrMaxX, terrMaxZ});
        t.putInt("Rank", rank);
        t.putInt("FlagPattern", flagPattern);
        t.putInt("Goods", goods);
        t.putBoolean("WallsDone", wallsDone);
        ListTag hist = new ListTag();
        for (String h : history) hist.add(net.minecraft.nbt.StringTag.valueOf(h));
        t.put("History", hist);
        t.putInt("Roads", roadsBuilt);
        t.putIntArray("Enemies", enemies.stream().mapToInt(Integer::intValue).toArray());
        t.putIntArray("Allies", allies.stream().mapToInt(Integer::intValue).toArray());
        CompoundTag ten = new CompoundTag();
        tension.forEach((k, v) -> ten.putInt(String.valueOf(k), v));
        t.put("Tension", ten);
        CompoundTag wt = new CompoundTag();
        warTicks.forEach((k, v) -> wt.putInt(String.valueOf(k), v));
        t.put("WarTicks", wt);
        t.putLongArray("Airports", airports.stream().mapToLong(BlockPos::asLong).toArray());
        t.putLongArray("Bases", bases.stream().mapToLong(BlockPos::asLong).toArray());
        t.putLongArray("Harbors", harbors.stream().mapToLong(BlockPos::asLong).toArray());
        ListTag bl = new ListTag();
        for (Building b : buildings) {
            CompoundTag bt = new CompoundTag();
            bt.putString("Type", b.type().name());
            bt.putLong("Pos", b.origin().asLong());
            bt.putInt("Facing", b.facing().get3DDataValue());
            bt.putInt("Variant", b.variant());
            bl.add(bt);
        }
        t.put("Buildings", bl);
        if (buildSite != null) {
            t.putLong("BuildSite", buildSite.asLong());
            t.putString("BuildType", buildType.name());
            t.putInt("BuildFacing", buildFacing.get3DDataValue());
            t.putInt("BuildProgress", buildProgress);
            t.putInt("BuildVariant", buildVariant);
        }
        CompoundTag don = new CompoundTag();
        donations.forEach((k, v) -> don.putInt(k.toString(), v));
        t.put("Donations", don);
        ListTag hon = new ListTag();
        for (UUID u : honorary) {
            CompoundTag h = new CompoundTag();
            h.putUUID("Id", u);
            hon.add(h);
        }
        t.put("Honorary", hon);
        return t;
    }

    public static Nation load(CompoundTag t) {
        Nation n = new Nation(t.getInt("Id"), t.getString("Name"), t.getInt("Color"),
                BlockPos.of(t.getLong("Core")), t.getString("Dim"));
        n.food = t.getInt("Food");
        n.money = t.getInt("Money");
        n.capitalHp = t.contains("CapitalHp") ? t.getInt("CapitalHp") : MAX_CAPITAL_HP;
        n.presidentName = t.getString("President");
        if (t.hasUUID("Owner")) {
            n.owner = t.getUUID("Owner");
            n.ownerName = t.getString("OwnerName");
        }
        int[] terr = t.getIntArray("Territory");
        if (terr.length == 4) {
            n.territorySet = true;
            n.terrMinX = terr[0];
            n.terrMinZ = terr[1];
            n.terrMaxX = terr[2];
            n.terrMaxZ = terr[3];
        }
        n.rank = t.getInt("Rank");
        n.flagPattern = t.getInt("FlagPattern");
        n.goods = t.getInt("Goods");
        n.wallsDone = t.getBoolean("WallsDone");
        ListTag hist = t.getList("History", Tag.TAG_STRING);
        for (int i = 0; i < hist.size(); i++) n.history.add(hist.getString(i));
        n.roadsBuilt = t.getInt("Roads");
        for (int e : t.getIntArray("Enemies")) n.enemies.add(e);
        for (int a : t.getIntArray("Allies")) n.allies.add(a);
        CompoundTag ten = t.getCompound("Tension");
        for (String k : ten.getAllKeys()) n.tension.put(Integer.parseInt(k), ten.getInt(k));
        CompoundTag wt = t.getCompound("WarTicks");
        for (String k : wt.getAllKeys()) n.warTicks.put(Integer.parseInt(k), wt.getInt(k));
        for (long l : t.getLongArray("Airports")) n.airports.add(BlockPos.of(l));
        for (long l : t.getLongArray("Bases")) n.bases.add(BlockPos.of(l));
        for (long l : t.getLongArray("Harbors")) n.harbors.add(BlockPos.of(l));
        // 1.1までの「家」のデータ
        for (long l : t.getLongArray("Houses")) n.buildings.add(new Building(BuildingType.HOUSE, BlockPos.of(l), Direction.NORTH));
        ListTag bl = t.getList("Buildings", Tag.TAG_COMPOUND);
        for (int i = 0; i < bl.size(); i++) {
            CompoundTag bt = bl.getCompound(i);
            n.buildings.add(new Building(BuildingType.byName(bt.getString("Type")), BlockPos.of(bt.getLong("Pos")),
                    Direction.from3DDataValue(bt.getInt("Facing")), bt.contains("Variant") ? bt.getInt("Variant") : -1));
        }
        if (t.contains("BuildSite")) {
            n.buildSite = BlockPos.of(t.getLong("BuildSite"));
            n.buildType = t.contains("BuildType") ? BuildingType.byName(t.getString("BuildType")) : BuildingType.HOUSE;
            n.buildFacing = Direction.from3DDataValue(t.getInt("BuildFacing"));
            n.buildProgress = t.getInt("BuildProgress");
            n.buildVariant = t.contains("BuildVariant") ? t.getInt("BuildVariant") : -1;
        }
        CompoundTag don = t.getCompound("Donations");
        for (String k : don.getAllKeys()) {
            try {
                n.donations.put(UUID.fromString(k), don.getInt(k));
            } catch (IllegalArgumentException ignored) {
            }
        }
        ListTag hon = t.getList("Honorary", Tag.TAG_COMPOUND);
        for (int i = 0; i < hon.size(); i++) n.honorary.add(hon.getCompound(i).getUUID("Id"));
        return n;
    }
}
