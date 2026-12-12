package com.kobito.kingdom.client;

import com.kobito.kingdom.KobitoKingdom;
import com.kobito.kingdom.registry.ModEntities;
import net.minecraft.client.renderer.entity.BoatRenderer;
import net.minecraft.client.renderer.entity.ThrownItemRenderer;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.EntityRenderersEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid = KobitoKingdom.MODID, bus = Mod.EventBusSubscriber.Bus.MOD, value = Dist.CLIENT)
public class ClientSetup {

    @SubscribeEvent
    public static void registerLayers(EntityRenderersEvent.RegisterLayerDefinitions event) {
        event.registerLayerDefinition(AirplaneModel.LAYER, AirplaneModel::createBodyLayer);
    }

    @SubscribeEvent
    public static void registerRenderers(EntityRenderersEvent.RegisterRenderers event) {
        event.registerEntityRenderer(ModEntities.CITIZEN.get(), ctx -> new KobitoRenderer<>(ctx, "citizen"));
        event.registerEntityRenderer(ModEntities.SOLDIER.get(), ctx -> new KobitoRenderer<>(ctx, "soldier"));
        event.registerEntityRenderer(ModEntities.PRESIDENT.get(), ctx -> new KobitoRenderer<>(ctx, "president"));
        event.registerEntityRenderer(ModEntities.FARMER.get(), ctx -> new KobitoRenderer<>(ctx, "farmer"));
        event.registerEntityRenderer(ModEntities.PILOT.get(), ctx -> new KobitoRenderer<>(ctx, "pilot"));
        event.registerEntityRenderer(ModEntities.BUILDER.get(), ctx -> new KobitoRenderer<>(ctx, "builder"));
        event.registerEntityRenderer(ModEntities.AIRPLANE.get(), AirplaneRenderer::new);
        event.registerEntityRenderer(ModEntities.BULLET.get(), ThrownItemRenderer::new);
        event.registerEntityRenderer(ModEntities.SAILOR.get(), ctx -> new KobitoRenderer<>(ctx, "sailor"));
        event.registerEntityRenderer(ModEntities.SHIP.get(), ctx -> new BoatRenderer(ctx, false));
        event.registerEntityRenderer(ModEntities.DOCTOR.get(), ctx -> new KobitoRenderer<>(ctx, "doctor"));
        event.registerEntityRenderer(ModEntities.MERCHANT.get(), ctx -> new KobitoRenderer<>(ctx, "merchant"));
        event.registerEntityRenderer(ModEntities.MINER.get(), ctx -> new KobitoRenderer<>(ctx, "miner"));
        event.registerEntityRenderer(ModEntities.GRENADE.get(), ThrownItemRenderer::new);
    }
}
