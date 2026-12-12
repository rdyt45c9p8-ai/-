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
        setDirty();
        return n;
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

    // ---------------------------------------------------------------- 外交

    public void declareWar(MinecraftServer server, Nation attacker, Nation target) {
        if (attacker.id == target.id || attacker.isAtWarWith(target.id)) return;
        attacker.enemies.add(target.id);
        target.enemies.add(attacker.id);
        attacker.warTicks.put(target.id, 0);
        target.warTicks.put(attacker.id, 0);
        attacker.tension.put(target.id, 0);
        target.tension.put(attacker.id, 0);
        String pres = attacker.presidentName.isEmpty() ? "" : "の大統領" + attacker.presidentName;
        broadcast(server, Component.literal("⚔ ").withStyle(ChatFormatting.RED)
                .append(attacker.displayName())
                .append(Component.literal(pres + " が ").withStyle(ChatFormatting.RED))
                .append(target.displayName())
                .append(Component.literal(" に宣戦布告しました！ 戦争が始まります！").withStyle(ChatFormatting.RED)));
        setDirty();
    }

    public void makePeace(MinecraftServer server, Nation a, Nation b, String reason) {
        if (!a.isAtWarWith(b.id)) return;
        endWar(a, b);
        broadcast(server, Component.literal("🕊 ").withStyle(ChatFormatting.GREEN)
                .append(a.displayName())
                .append(Component.literal(" と ").withStyle(ChatFormatting.GREEN))
                .append(b.displayName())
                .append(Component.literal(" が平和条約を結びました。" + reason).withStyle(ChatFormatting.GREEN)));
    }

    /** 首都HPが0になった国が降伏する */
    public void surrender(MinecraftServer server, Nation loser, @Nullable Nation winner) {
        loser.capitalHp = Nation.MAX_CAPITAL_HP;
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
