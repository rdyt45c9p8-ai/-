package com.kobito.kingdom.network;

import com.kobito.kingdom.KobitoKingdom;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.PacketDistributor;
import net.minecraftforge.network.simple.SimpleChannel;

/** サーバーからプレイヤーへ、国の地図のデータを送る */
public final class ModNetwork {
    private ModNetwork() {
    }

    private static final String VERSION = "1";
    public static final SimpleChannel CHANNEL = NetworkRegistry.newSimpleChannel(
            new ResourceLocation(KobitoKingdom.MODID, "main"), () -> VERSION, VERSION::equals, VERSION::equals);

    public static void register() {
        CHANNEL.messageBuilder(MapDataPacket.class, 0, NetworkDirection.PLAY_TO_CLIENT)
                .encoder(MapDataPacket::encode)
                .decoder(MapDataPacket::decode)
                .consumerMainThread(MapDataPacket::handle)
                .add();
    }

    public static void send(ServerPlayer p, Object msg) {
        CHANNEL.send(PacketDistributor.PLAYER.with(() -> p), msg);
    }
}
