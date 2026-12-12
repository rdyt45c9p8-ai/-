package com.kobito.kingdom.client;

import com.kobito.kingdom.KobitoKingdom;
import com.kobito.kingdom.registry.ModEntities;
import net.minecraft.client.renderer.entity.ThrownItemRenderer;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.EntityRenderersEvent;
import net.minecraftforge.client.event.RegisterColorHandlersEvent;
import com.kobito.kingdom.block.MiniBuildingBlock;
import com.kobito.kingdom.registry.ModBlocks;
import net.minecraft.world.item.DyeColor;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid = KobitoKingdom.MODID, bus = Mod.EventBusSubscriber.Bus.MOD, value = Dist.CLIENT)
public class ClientSetup {

    @SubscribeEvent
    public static void registerLayers(EntityRenderersEvent.RegisterLayerDefinitions event) {
        event.registerLayerDefinition(VehicleLayers.AIRLINER, VehicleLayers::createAirliner);
        event.registerLayerDefinition(VehicleLayers.TRAIN_LOCO, VehicleLayers::createTrainLoco);
        event.registerLayerDefinition(VehicleLayers.TRAIN_COACH, VehicleLayers::createTrainCoach);
        event.registerLayerDefinition(VehicleLayers.MISSILE, VehicleLayers::createMissile);
        event.registerLayerDefinition(VehicleLayers.CARRIER, VehicleLayers::createCarrier);
        event.registerLayerDefinition(VehicleLayers.DRONE, VehicleLayers::createDrone);
        event.registerLayerDefinition(VehicleLayers.BOMBER, VehicleLayers::createBomber);
        event.registerLayerDefinition(VehicleLayers.B52, VehicleLayers::createB52);
        event.registerLayerDefinition(VehicleLayers.CARGO_SHIP, VehicleLayers::createCargoShip);
        event.registerLayerDefinition(VehicleLayers.FISHING_BOAT, VehicleLayers::createFishingBoat);
        event.registerLayerDefinition(VehicleLayers.WARSHIP, VehicleLayers::createWarship);
        event.registerLayerDefinition(VehicleLayers.CAR_SEDAN, VehicleLayers::createCarSedan);
        event.registerLayerDefinition(VehicleLayers.CAR_BUS, VehicleLayers::createCarBus);
        event.registerLayerDefinition(VehicleLayers.CAR_TRUCK, VehicleLayers::createCarTruck);
        event.registerLayerDefinition(VehicleLayers.F16, VehicleLayers::createF16);
        event.registerLayerDefinition(VehicleLayers.F22, VehicleLayers::createF22);
        event.registerLayerDefinition(VehicleLayers.F35, VehicleLayers::createF35);
        event.registerLayerDefinition(VehicleLayers.ABRAMS, VehicleLayers::createAbrams);
        event.registerLayerDefinition(VehicleLayers.HUMVEE, VehicleLayers::createHumvee);
        event.registerLayerDefinition(VehicleLayers.APC, VehicleLayers::createApc);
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
        event.registerEntityRenderer(ModEntities.SHIP.get(), ShipRenderer::new);
        event.registerEntityRenderer(ModEntities.CAR.get(), CarRenderer::new);
        event.registerEntityRenderer(ModEntities.TRAIN.get(), TrainRenderer::new);
        event.registerEntityRenderer(ModEntities.MISSILE.get(), MissileRenderer::new);
        event.registerEntityRenderer(ModEntities.DRONE.get(), DroneRenderer::new);
        event.registerEntityRenderer(ModEntities.ARMY_VEHICLE.get(), ArmyVehicleRenderer::new);
        event.registerEntityRenderer(ModEntities.DOCTOR.get(), ctx -> new KobitoRenderer<>(ctx, "doctor"));
        event.registerEntityRenderer(ModEntities.MERCHANT.get(), ctx -> new KobitoRenderer<>(ctx, "merchant"));
        event.registerEntityRenderer(ModEntities.MINER.get(), ctx -> new KobitoRenderer<>(ctx, "miner"));
        event.registerEntityRenderer(ModEntities.GRENADE.get(), ThrownItemRenderer::new);
    }

    /** 国の地図（ミニマップ） */
    @SubscribeEvent
    public static void registerOverlays(net.minecraftforge.client.event.RegisterGuiOverlaysEvent event) {
        event.registerAboveAll("nation_map", MinimapOverlay.INSTANCE);
    }

    /** ミニチュアの家の屋根や飾りを、国の色にする */
    @SubscribeEvent
    public static void registerBlockColors(RegisterColorHandlersEvent.Block event) {
        event.register((state, level, pos, tint) -> {
            if (tint != 0 || !state.hasProperty(MiniBuildingBlock.COLOR)) return 0xFFFFFF;
            float[] c = DyeColor.byId(state.getValue(MiniBuildingBlock.COLOR)).getTextureDiffuseColors();
            return ((int) (c[0] * 255) << 16) | ((int) (c[1] * 255) << 8) | (int) (c[2] * 255);
        }, ModBlocks.MINI_BUILDING.get(), ModBlocks.NATION_CORE.get(), ModBlocks.MINI_WALL.get());
    }

    /** ミニチュアの家のアイテムの屋根は、赤（置いたときの色） */
    @SubscribeEvent
    public static void registerItemColors(RegisterColorHandlersEvent.Item event) {
        float[] c = DyeColor.byId(com.kobito.kingdom.item.MiniHouseItem.DEFAULT_COLOR).getTextureDiffuseColors();
        int red = ((int) (c[0] * 255) << 16) | ((int) (c[1] * 255) << 8) | (int) (c[2] * 255);
        java.util.List<net.minecraft.world.level.ItemLike> items = new java.util.ArrayList<>();
        for (com.kobito.kingdom.block.MiniKind k : com.kobito.kingdom.block.MiniKind.values())
            items.add(com.kobito.kingdom.registry.ModItems.miniHouse(k));
        items.add(ModBlocks.NATION_CORE.get());
        event.register((stack, tint) -> tint == 0 ? red : 0xFFFFFF, items.toArray(new net.minecraft.world.level.ItemLike[0]));
    }
}
