package com.kobito.kingdom.nation;

import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.network.chat.Style;
import net.minecraft.world.level.Level;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** 1つの小人の国のデータ */
public class Nation {
    public static final int MAX_CAPITAL_HP = 100;

    public final int id;
    public String name;
    public int color;
    public BlockPos corePos;
    public String dimension;

    public int food = 40;
    public int money = 20;
    public int capitalHp = MAX_CAPITAL_HP;
    public String presidentName = "";

    /** 戦争中の国のID */
    public final Set<Integer> enemies = new HashSet<>();
    /** 他の国との緊張度（100で戦争） */
    public final Map<Integer, Integer> tension = new HashMap<>();
    /** 戦争が続いている時間（tick） */
    public final Map<Integer, Integer> warTicks = new HashMap<>();
    public final List<BlockPos> airports = new ArrayList<>();
    /** 軍事基地 */
    public final List<BlockPos> bases = new ArrayList<>();
    /** 港 */
    public final List<BlockPos> harbors = new ArrayList<>();
    /** 完成した家（家の北西の角の床の位置） */
    public final List<BlockPos> houses = new ArrayList<>();
    /** 建築中の家（なければnull） */
    public BlockPos buildSite;
    /** 建築中の家の玄関の向き */
    public Direction buildFacing = Direction.NORTH;
    /** 建築中の家で、何個目のブロックまで置いたか */
    public int buildProgress;

    // 人口調査の結果（保存しない）
    public int soldiers, farmers, citizens, pilots, presidents, builders, sailors;
    public int presidentlessTicks;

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

    public boolean atWar() {
        return !enemies.isEmpty();
    }

    public boolean isIn(Level level) {
        return level.dimension().location().toString().equals(dimension);
    }

    public int population() {
        return soldiers + farmers + citizens + pilots + presidents + builders + sailors;
    }

    public void addTension(int otherId, int amount) {
        int v = Math.max(0, tension.getOrDefault(otherId, 0) + amount);
        tension.put(otherId, v);
    }

    /** 家が多いほど、たくさんの国民が住める */
    public int maxPopulation() {
        return Math.min(50, 18 + 4 * houses.size());
    }

    /** pos から一番近い施設（なければnull） */
    @javax.annotation.Nullable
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

    /** 国の状況レポート（大統領や首都ブロックを右クリックしたとき） */
    public List<Component> report(NationManager mgr) {
        List<Component> lines = new ArrayList<>();
        lines.add(Component.literal("===== ").append(displayName()).append(" (ID " + id + ") ====="));
        lines.add(Component.literal("👑 大統領: " + (presidents > 0 && !presidentName.isEmpty() ? presidentName : "不在（もうすぐ選挙）")));
        lines.add(Component.literal("👥 人口: " + population() + "人（兵士" + soldiers + " / 農家" + farmers
                + " / 大工" + builders + " / 市民" + citizens + " / パイロット" + pilots + " / 船乗り" + sailors + "）上限" + maxPopulation() + "人"));
        lines.add(Component.literal("🏠 家: " + houses.size() + "軒" + (buildSite != null ? "（いま1軒建築中 " + Math.min(99, buildProgress * 100 / HouseBuilder.blueprint(buildSite, buildFacing, color).size()) + "%）" : "")));
        lines.add(Component.literal("🌾 食料: " + food + "   💰 お金: " + money + "コイン"));
        lines.add(Component.literal("🏰 首都HP: " + capitalHp + "/" + MAX_CAPITAL_HP + "   ✈ 空港: " + airports.size() + "か所"
                + "   🪖 軍事基地: " + bases.size() + "か所   ⚓ 港: " + harbors.size() + "か所"));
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
            if (other == null || isAtWarWith(other.id) || e.getValue() <= 0) continue;
            lines.add(Component.literal("   ・").append(other.displayName())
                    .append(" との緊張度: " + Math.min(100, e.getValue()) + "%")
                    .withStyle(e.getValue() >= 70 ? ChatFormatting.GOLD : ChatFormatting.GRAY));
        }
        return lines;
    }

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
        t.putIntArray("Enemies", enemies.stream().mapToInt(Integer::intValue).toArray());
        CompoundTag ten = new CompoundTag();
        tension.forEach((k, v) -> ten.putInt(String.valueOf(k), v));
        t.put("Tension", ten);
        CompoundTag wt = new CompoundTag();
        warTicks.forEach((k, v) -> wt.putInt(String.valueOf(k), v));
        t.put("WarTicks", wt);
        t.putLongArray("Airports", airports.stream().mapToLong(BlockPos::asLong).toArray());
        t.putLongArray("Bases", bases.stream().mapToLong(BlockPos::asLong).toArray());
        t.putLongArray("Harbors", harbors.stream().mapToLong(BlockPos::asLong).toArray());
        t.putLongArray("Houses", houses.stream().mapToLong(BlockPos::asLong).toArray());
        if (buildSite != null) {
            t.putLong("BuildSite", buildSite.asLong());
            t.putInt("BuildFacing", buildFacing.get3DDataValue());
            t.putInt("BuildProgress", buildProgress);
        }
        return t;
    }

    public static Nation load(CompoundTag t) {
        Nation n = new Nation(t.getInt("Id"), t.getString("Name"), t.getInt("Color"),
                BlockPos.of(t.getLong("Core")), t.getString("Dim"));
        n.food = t.getInt("Food");
        n.money = t.getInt("Money");
        n.capitalHp = t.contains("CapitalHp") ? t.getInt("CapitalHp") : MAX_CAPITAL_HP;
        n.presidentName = t.getString("President");
        for (int e : t.getIntArray("Enemies")) n.enemies.add(e);
        CompoundTag ten = t.getCompound("Tension");
        for (String k : ten.getAllKeys()) n.tension.put(Integer.parseInt(k), ten.getInt(k));
        CompoundTag wt = t.getCompound("WarTicks");
        for (String k : wt.getAllKeys()) n.warTicks.put(Integer.parseInt(k), wt.getInt(k));
        for (long l : t.getLongArray("Airports")) n.airports.add(BlockPos.of(l));
        for (long l : t.getLongArray("Houses")) n.houses.add(BlockPos.of(l));
        for (long l : t.getLongArray("Bases")) n.bases.add(BlockPos.of(l));
        for (long l : t.getLongArray("Harbors")) n.harbors.add(BlockPos.of(l));
        if (t.contains("BuildSite")) {
            n.buildSite = BlockPos.of(t.getLong("BuildSite"));
            n.buildFacing = Direction.from3DDataValue(t.getInt("BuildFacing"));
            n.buildProgress = t.getInt("BuildProgress");
        }
        return n;
    }
}
