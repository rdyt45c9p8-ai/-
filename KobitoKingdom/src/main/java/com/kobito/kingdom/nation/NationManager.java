package com.kobito.kingdom.nation;

import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.Tag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.projectile.FireworkRocketEntity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.saveddata.SavedData;
import net.minecraft.world.phys.Vec3;

import javax.annotation.Nullable;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** すべての国を管理して、ワールドに保存するクラス */
public class NationManager extends SavedData {
    private static final String DATA_NAME = "kobitokingdom_nations";

    private static final String[] NATION_NAMES = {
            "チビッコ共和国", "ミニア共和国", "コロボック共和国", "ドングリ共和国",
            "キノコ共和国", "マメツブ共和国", "コビトピア共和国", "ハナビラ共和国",
            "ツユクサ共和国", "ポケット共和国", "クローバー共和国", "テントウ共和国"
    };
    private static final int[] NATION_COLORS = {
            0xE53935, 0x1E88E5, 0x43A047, 0xFDD835, 0x8E24AA, 0xFB8C00,
            0x00ACC1, 0xD81B60, 0x6D4C41, 0x3949AB, 0x7CB342, 0x546E7A
    };

    private final Map<Integer, Nation> nations = new LinkedHashMap<>();
    private int nextId = 1;

    public static NationManager get(ServerLevel level) {
        return level.getServer().overworld().getDataStorage()
                .computeIfAbsent(NationManager::load, NationManager::new, DATA_NAME);
    }

    public static NationManager load(CompoundTag tag) {
        NationManager m = new NationManager();
        m.nextId = Math.max(1, tag.getInt("NextId"));
        ListTag list = tag.getList("Nations", Tag.TAG_COMPOUND);
        for (int i = 0; i < list.size(); i++) {
            Nation n = Nation.load(list.getCompound(i));
            m.nations.put(n.id, n);
        }
        return m;
    }

    @Override
    public CompoundTag save(CompoundTag tag) {
        tag.putInt("NextId", nextId);
        ListTag list = new ListTag();
        for (Nation n : nations.values()) list.add(n.save());
        tag.put("Nations", list);
        return tag;
    }

    // ---------------------------------------------------------------- 基本操作

    public Nation create(ServerLevel level, BlockPos pos, @Nullable String customName) {
        int id = nextId++;
        String name = customName;
        if (name == null || name.isBlank()) name = pickName(id);
        int color = NATION_COLORS[(id - 1) % NATION_COLORS.length];
        Nation n = new Nation(id, name, color, pos.immutable(), level.dimension().location().toString());
        nations.put(id, n);
        n.log(level, "「" + name + "」が建国されました");
        setDirty();
        return n;
    }

    /** 国の歴史に書きこむ */
    public static void log(MinecraftServer server, Nation n, String text) {
        ServerLevel l = levelOf(server, n);
        if (l == null) l = server.overworld();
        n.log(l, text);
    }

    private String pickName(int id) {
        for (String candidate : NATION_NAMES) {
            boolean used = false;
            for (Nation n : nations.values()) {
                if (n.name.equals(candidate)) { used = true; break; }
            }
            if (!used) return candidate;
        }
        return "第" + id + "小人共和国";
    }

    public void remove(MinecraftServer server, int id) {
        Nation n = nations.remove(id);
        if (n == null) return;
        for (Nation o : nations.values()) {
            o.enemies.remove(id);
            o.allies.remove(id);
            o.tension.remove(id);
            o.warTicks.remove(id);
        }
        broadcast(server, Component.literal("💀 ").append(n.displayName())
                .append(Component.literal(" は滅亡してしまいました…").withStyle(ChatFormatting.GRAY)));
        setDirty();
    }

    @Nullable
    public Nation getNation(int id) {
        return nations.get(id);
    }

    public Collection<Nation> all() {
        return nations.values();
    }

    @Nullable
    public Nation findNearest(Level level, BlockPos pos, double radius) {
        Nation best = null;
        double bestDist = radius * radius;
        for (Nation n : nations.values()) {
            if (!n.isIn(level)) continue;
            double d = n.corePos.distSqr(pos);
            if (d <= bestDist) {
                bestDist = d;
                best = n;
            }
        }
        return best;
    }

    /** (x, z) がどの国の領地か（決めた領地を先に見る）。どこでもなければnull */
    @Nullable
    public Nation territoryAt(Level level, int x, int z) {
        Nation fallback = null;
        for (Nation n : nations.values()) {
            if (!n.isIn(level) || !n.inTerritory(x, z)) continue;
            if (n.territorySet) return n;
            if (fallback == null) fallback = n;
        }
        return fallback;
    }

    /** プレイヤーが王様の国（いくつもあれば一番近い国）。どこにいても使える。なければnull */
    @Nullable
    public Nation ownedNation(net.minecraft.server.level.ServerPlayer p) {
        Nation own = null;
        double best = Double.MAX_VALUE;
        for (Nation o : nations.values()) {
            if (!o.isIn(p.level()) || !o.isOwner(p)) continue;
            double d = o.corePos.distSqr(p.blockPosition());
            if (d < best) {
                best = d;
                own = o;
            }
        }
        return own;
    }

    /**
     * プレイヤーの国：いる場所の領地の国か、近く（128ブロック）でいちばん近い国。
     * 王様がいない国なら、そのプレイヤーが王様になる。ほかの人の国ならnull（OPはどの国でもOK）
     */
    @Nullable
    public Nation playerNation(net.minecraft.server.level.ServerPlayer p, boolean claim) {
        Nation n = territoryAt(p.level(), p.getBlockX(), p.getBlockZ());
        if (n == null || (n.owner != null && !n.isOwner(p))) {
            Nation own = null;
            double best = 128 * 128;
            for (Nation o : nations.values()) {
                if (!o.isIn(p.level()) || !o.isOwner(p)) continue;
                double d = o.corePos.distSqr(p.blockPosition());
                if (d < best) {
                    best = d;
                    own = o;
                }
            }
            if (own != null) return own;
        }
        if (n == null) n = findNearest(p.level(), p.blockPosition(), 128);
        if (n == null) return null;
        if (n.owner == null) {
            if (!claim) return n;
            n.setOwner(p);
            setDirty();
            p.sendSystemMessage(Component.literal("🤴 あなたは ").withStyle(ChatFormatting.GOLD).append(n.displayName())
                    .append(Component.literal(" の王様になりました！").withStyle(ChatFormatting.GOLD)));
            return n;
        }
        if (n.isOwner(p) || p.hasPermissions(2)) return n;
        p.displayClientMessage(Component.literal(n.name + " は " + n.ownerName + " さんの国です。")
                .withStyle(ChatFormatting.RED), true);
        return null;
    }

    // ---------------------------------------------------------------- 外交

    public void declareWar(MinecraftServer server, Nation attacker, Nation target) {
        if (attacker.id == target.id || attacker.isAtWarWith(target.id)) return;
        if (attacker.isAlliedWith(target.id)) breakAlliance(server, attacker, target, "戦争になったからです。");
        attacker.enemies.add(target.id);
        target.enemies.add(attacker.id);
        attacker.warTicks.put(target.id, 0);
        target.warTicks.put(attacker.id, 0);
        attacker.tension.put(target.id, 0);
        target.tension.put(attacker.id, 0);
        log(server, attacker, target.name + "に宣戦布告しました");
        log(server, target, attacker.name + "から宣戦布告されました");
        String pres = attacker.presidentName.isEmpty() ? "" : "の大統領" + attacker.presidentName;
        broadcast(server, Component.literal("⚔ ").withStyle(ChatFormatting.RED)
                .append(attacker.displayName())
                .append(Component.literal(pres + " が ").withStyle(ChatFormatting.RED))
                .append(target.displayName())
                .append(Component.literal(" に宣戦布告しました！ 戦争が始まります！").withStyle(ChatFormatting.RED)));
        setDirty();
        // 攻められた国の同盟国が助けに来る
        for (int allyId : new ArrayList<>(target.allies)) {
            Nation ally = nations.get(allyId);
            if (ally == null || ally.id == attacker.id || ally.isAtWarWith(attacker.id)) continue;
            if (ally.isAlliedWith(attacker.id)) breakAlliance(server, ally, attacker, "同盟国を攻めたからです。");
            ally.enemies.add(attacker.id);
            attacker.enemies.add(ally.id);
            ally.warTicks.put(attacker.id, 0);
            attacker.warTicks.put(ally.id, 0);
            log(server, ally, "同盟国" + target.name + "を助けるため、" + attacker.name + "との戦争に参戦しました");
            broadcast(server, Component.literal("🛡 ").withStyle(ChatFormatting.RED)
                    .append(ally.displayName())
                    .append(Component.literal(" が同盟国 ").withStyle(ChatFormatting.RED))
                    .append(target.displayName())
                    .append(Component.literal(" を助けるために参戦しました！").withStyle(ChatFormatting.RED)));
        }
    }

    // ---------------------------------------------------------------- 同盟

    public void formAlliance(MinecraftServer server, Nation a, Nation b) {
        if (a.id == b.id || a.isAlliedWith(b.id) || a.isAtWarWith(b.id)) return;
        a.allies.add(b.id);
        b.allies.add(a.id);
        a.tension.put(b.id, 0);
        b.tension.put(a.id, 0);
        log(server, a, b.name + "と同盟を結びました");
        log(server, b, a.name + "と同盟を結びました");
        setDirty();
        broadcast(server, Component.literal("🤝 ").withStyle(ChatFormatting.AQUA)
                .append(a.displayName())
                .append(Component.literal(" と ").withStyle(ChatFormatting.AQUA))
                .append(b.displayName())
                .append(Component.literal(" が同盟を結びました！ これからは助け合います。").withStyle(ChatFormatting.AQUA)));
        ServerLevel la = levelOf(server, a), lb = levelOf(server, b);
        if (la != null) celebrate(la, a);
        if (lb != null) celebrate(lb, b);
    }

    public void breakAlliance(MinecraftServer server, Nation a, Nation b, String reason) {
        if (!a.isAlliedWith(b.id)) return;
        a.allies.remove(b.id);
        b.allies.remove(a.id);
        log(server, a, b.name + "との同盟がなくなりました");
        log(server, b, a.name + "との同盟がなくなりました");
        setDirty();
        broadcast(server, Component.literal("💔 ").withStyle(ChatFormatting.GRAY)
                .append(a.displayName())
                .append(Component.literal(" と ").withStyle(ChatFormatting.GRAY))
                .append(b.displayName())
                .append(Component.literal(" の同盟がなくなりました。" + reason).withStyle(ChatFormatting.GRAY)));
    }

    // ---------------------------------------------------------------- お祭り

    @Nullable
    public static ServerLevel levelOf(MinecraftServer server, Nation n) {
        for (ServerLevel l : server.getAllLevels()) if (n.isIn(l)) return l;
        return null;
    }

    /** 首都で花火を打ち上げてお祝いする */
    public static void celebrate(ServerLevel level, Nation n) {
        if (!level.isLoaded(n.corePos)) return;
        RandomSource r = level.getRandom();
        for (int i = 0; i < 6; i++) {
            ItemStack rocket = new ItemStack(Items.FIREWORK_ROCKET);
            CompoundTag fw = rocket.getOrCreateTagElement("Fireworks");
            fw.putByte("Flight", (byte) (1 + r.nextInt(2)));
            ListTag explosions = new ListTag();
            CompoundTag ex = new CompoundTag();
            ex.putByte("Type", (byte) r.nextInt(5));
            ex.putIntArray("Colors", new int[]{n.color, 0xFFFFFF, 0xFFD700});
            ex.putBoolean("Trail", true);
            ex.putBoolean("Flicker", r.nextBoolean());
            explosions.add(ex);
            fw.put("Explosions", explosions);
            double x = n.corePos.getX() + 0.5 + r.nextInt(13) - 6;
            double z = n.corePos.getZ() + 0.5 + r.nextInt(13) - 6;
            level.addFreshEntity(new FireworkRocketEntity(level, x, n.corePos.getY() + 1.0, z, rocket));
        }
    }

    public void makePeace(MinecraftServer server, Nation a, Nation b, String reason) {
        if (!a.isAtWarWith(b.id)) return;
        endWar(a, b);
        log(server, a, b.name + "と平和条約を結びました");
        log(server, b, a.name + "と平和条約を結びました");
        broadcast(server, Component.literal("🕊 ").withStyle(ChatFormatting.GREEN)
                .append(a.displayName())
                .append(Component.literal(" と ").withStyle(ChatFormatting.GREEN))
                .append(b.displayName())
                .append(Component.literal(" が平和条約を結びました。" + reason).withStyle(ChatFormatting.GREEN)));
        ServerLevel la = levelOf(server, a), lb = levelOf(server, b);
        if (la != null) celebrate(la, a);
        if (lb != null) celebrate(lb, b);
    }

    /** 首都HPが0になった国が降伏する */
    public void surrender(MinecraftServer server, Nation loser, @Nullable Nation winner) {
        loser.capitalHp = loser.maxCapitalHp();
        if (winner == null) {
            setDirty();
            return;
        }
        int food = loser.food / 2;
        int money = loser.money / 2;
        loser.food -= food;
        loser.money -= money;
        winner.food += food;
        winner.money += money;
        endWar(loser, winner);
        log(server, winner, loser.name + "との戦争に勝ちました！ 食料" + food + "とお金" + money + "コインを手に入れました");
        log(server, loser, winner.name + "に首都を占領され、降伏しました");
        broadcast(server, Component.literal("🏳 ").withStyle(ChatFormatting.GOLD)
                .append(winner.displayName())
                .append(Component.literal(" の軍が ").withStyle(ChatFormatting.GOLD))
                .append(loser.displayName())
                .append(Component.literal(" の首都を占領！ 降伏した国は食料" + food + "とお金" + money
                        + "コインを差し出しました。戦争は ").withStyle(ChatFormatting.GOLD))
                .append(winner.displayName())
                .append(Component.literal(" の勝利です！").withStyle(ChatFormatting.GOLD)));
    }

    private void endWar(Nation a, Nation b) {
        a.enemies.remove(b.id);
        b.enemies.remove(a.id);
        a.warTicks.remove(b.id);
        b.warTicks.remove(a.id);
        a.tension.put(b.id, 0);
        b.tension.put(a.id, 0);
        setDirty();
    }

    // ---------------------------------------------------------------- メッセージ

    public static void broadcast(MinecraftServer server, Component msg) {
        server.getPlayerList().broadcastSystemMessage(msg, false);
    }

    public static void tellNearby(ServerLevel level, Vec3 pos, double radius, Component msg) {
        List<ServerPlayer> players = new ArrayList<>(level.players());
        for (ServerPlayer p : players) {
            if (p.position().distanceToSqr(pos) <= radius * radius) p.sendSystemMessage(msg);
        }
    }
}
