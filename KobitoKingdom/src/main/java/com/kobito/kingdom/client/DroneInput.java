package com.kobito.kingdom.client;

import net.minecraft.client.Minecraft;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.world.entity.player.Player;

/** ドローンの操作（クライアントだけで使う） */
public final class DroneInput {
    private DroneInput() {
    }

    /** {前後, 左右, 上下}。このパソコンのプレイヤーでなければ 0 */
    public static float[] read(Player p) {
        if (!(p instanceof LocalPlayer lp)) return new float[]{0, 0, 0};
        Minecraft mc = Minecraft.getInstance();
        float up = lp.input.jumping ? 1f : mc.options.keySprint.isDown() ? -1f : 0f;
        return new float[]{lp.input.forwardImpulse, lp.input.leftImpulse, up};
    }
}
