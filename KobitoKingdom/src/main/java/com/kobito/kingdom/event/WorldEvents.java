package com.kobito.kingdom.event;

import com.kobito.kingdom.entity.KobitoEntity;
import net.minecraft.world.entity.ai.goal.target.NearestAttackableTargetGoal;
import net.minecraft.world.entity.monster.AbstractIllager;
import net.minecraft.world.entity.monster.AbstractSkeleton;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraftforge.event.entity.EntityJoinLevelEvent;

/** マイクラ全体のできごと：ゾンビ・ガイコツ・盗賊（略奪者）が小人を襲うようにする */
public class WorldEvents {
    /** プレイヤーがいま、どの国の領地にいるか（国のID、いなければ-1） */
    private static final java.util.Map<java.util.UUID, Integer> WHERE = new java.util.HashMap<>();

    /** 国の領地に入ったり出たりしたら、画面に出す */
    public static void onPlayerTick(net.minecraftforge.event.TickEvent.PlayerTickEvent event) {
        if (event.phase != net.minecraftforge.event.TickEvent.Phase.END
                || !(event.player instanceof net.minecraft.server.level.ServerPlayer p) || p.tickCount % 20 != 0) return;
        // 国の地図を持っている人には、2秒に1回、地図のデータを送る
        if (p.tickCount % 40 == 0 && p.getInventory().contains(new net.minecraft.world.item.ItemStack(com.kobito.kingdom.registry.ModItems.NATION_MAP.get()))) {
            com.kobito.kingdom.network.ModNetwork.send(p, com.kobito.kingdom.network.MapDataPacket.of(p));
        }
        com.kobito.kingdom.nation.NationManager mgr = com.kobito.kingdom.nation.NationManager.get(p.serverLevel());
        com.kobito.kingdom.nation.Nation n = mgr.territoryAt(p.level(), p.getBlockX(), p.getBlockZ());
        int id = n == null ? -1 : n.id;
        Integer before = WHERE.put(p.getUUID(), id);
        if (before == null || before == id) return;
        if (n != null) {
            p.displayClientMessage(net.minecraft.network.chat.Component.literal("🏳 ").append(n.displayName())
                    .append(net.minecraft.network.chat.Component.literal(" の領地" + (n.isOwner(p) ? "（あなたの国）" : n.ownerName.isEmpty() ? "" : "（王様: " + n.ownerName + "）"))
                            .withStyle(net.minecraft.ChatFormatting.WHITE)), true);
        } else {
            p.displayClientMessage(net.minecraft.network.chat.Component.literal("領地の外に出ました")
                    .withStyle(net.minecraft.ChatFormatting.GRAY), true);
        }
    }

    public static void onJoin(EntityJoinLevelEvent event) {
        if (event.getLevel().isClientSide()) return;
        if (event.getEntity() instanceof Monster m
                && (m instanceof Zombie || m instanceof AbstractSkeleton || m instanceof AbstractIllager)) {
            m.targetSelector.addGoal(3, new NearestAttackableTargetGoal<>(m, KobitoEntity.class, 10, true, false,
                    e -> e instanceof KobitoEntity k && k.getNationId() >= 0));
        }
    }
}
