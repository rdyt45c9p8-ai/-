package com.kobito.kingdom.item;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.core.particles.DustParticleOptions;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.levelgen.Heightmap;
import org.joml.Vector3f;

/** 便利ツールの共通の道具：領地の線を見せる、メッセージを出す */
public final class ToolHelper {
    private ToolHelper() {
    }

    /** 国の色の粒 */
    public static DustParticleOptions dust(int color, float size) {
        return new DustParticleOptions(new Vector3f(((color >> 16) & 255) / 255f, ((color >> 8) & 255) / 255f,
                (color & 255) / 255f), size);
    }

    /** 地面の少し上に、粒を1つ出す（そのプレイヤーにだけ見える） */
    public static void dot(ServerPlayer p, DustParticleOptions d, double x, double z, double up) {
        ServerLevel sl = p.serverLevel();
        int y = sl.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, (int) Math.floor(x), (int) Math.floor(z));
        sl.sendParticles(p, d, true, x, y + up, z, 1, 0, 0, 0, 0);
    }

    /** 四角形のふちに粒をならべる（プレイヤーの近く48ブロックだけ） */
    public static void rect(ServerPlayer p, DustParticleOptions d, int x0, int z0, int x1, int z1, int step) {
        rect(p, d, x0, z0, x1, z1, step, 1);
    }

    /** layers 段の、粒のかべにする */
    public static void rect(ServerPlayer p, DustParticleOptions d, int x0, int z0, int x1, int z1, int step, int layers) {
        double px = p.getX(), pz = p.getZ();
        for (int x = x0; x <= x1 + 1; x += step) {
            for (int z : new int[]{z0, z1 + 1}) {
                if (Math.abs(x - px) < 48 && Math.abs(z - pz) < 48) for (int l = 0; l < layers; l++) dot(p, d, x, z, 0.3 + l * 0.8);
            }
        }
        for (int z = z0; z <= z1 + 1; z += step) {
            for (int x : new int[]{x0, x1 + 1}) {
                if (Math.abs(x - px) < 48 && Math.abs(z - pz) < 48) for (int l = 0; l < layers; l++) dot(p, d, x, z, 0.3 + l * 0.8);
            }
        }
    }

    /** 近くの国の領地の線を見せる */
    public static void showTerritories(ServerPlayer p) {
        for (Nation n : NationManager.get(p.serverLevel()).all()) {
            if (!n.isIn(p.level())) continue;
            if (n.tMaxX() < p.getX() - 64 || n.tMinX() > p.getX() + 64 || n.tMaxZ() < p.getZ() - 64 || n.tMinZ() > p.getZ() + 64) continue;
            rect(p, dust(n.color, n.territorySet ? 2.0f : 1.0f), n.tMinX(), n.tMinZ(), n.tMaxX(), n.tMaxZ(), n.territorySet ? 1 : 2, n.territorySet ? 3 : 1);
        }
    }

    public static void bar(ServerPlayer p, String text, net.minecraft.ChatFormatting color) {
        p.displayClientMessage(Component.literal(text).withStyle(color), true);
    }

    /** アイテムに覚えておく場所 */
    public static void setPoint(ItemStack stack, String key, int x, int z) {
        stack.getOrCreateTag().putIntArray(key, new int[]{x, z});
    }

    @org.jetbrains.annotations.Nullable
    public static int[] getPoint(ItemStack stack, String key) {
        if (!stack.hasTag() || !stack.getTag().contains(key)) return null;
        int[] a = stack.getTag().getIntArray(key);
        return a.length == 2 ? a : null;
    }

    public static void clearPoint(ItemStack stack, String key) {
        if (stack.hasTag()) stack.getTag().remove(key);
    }
}
