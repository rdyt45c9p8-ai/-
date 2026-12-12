package com.kobito.kingdom;

import com.kobito.kingdom.command.KobitoCommand;
import com.kobito.kingdom.event.WorldEvents;
import com.kobito.kingdom.registry.ModBlocks;
import com.kobito.kingdom.registry.ModEntities;
import com.kobito.kingdom.registry.ModItems;
import com.kobito.kingdom.registry.ModTabs;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;

/**
 * 小人の国 MOD (Kobito Kingdom) for Minecraft Forge 1.20.1
 */
@Mod(KobitoKingdom.MODID)
public class KobitoKingdom {
    public static final String MODID = "kobitokingdom";

    public KobitoKingdom() {
        IEventBus modBus = FMLJavaModLoadingContext.get().getModEventBus();
        ModBlocks.BLOCKS.register(modBus);
        ModBlocks.BLOCK_ENTITIES.register(modBus);
        ModEntities.ENTITIES.register(modBus);
        ModItems.ITEMS.register(modBus);
        ModTabs.TABS.register(modBus);
        modBus.addListener(ModEntities::onAttributes);
        com.kobito.kingdom.network.ModNetwork.register();

        MinecraftForge.EVENT_BUS.addListener(KobitoCommand::register);
        MinecraftForge.EVENT_BUS.addListener(WorldEvents::onJoin);
        MinecraftForge.EVENT_BUS.addListener(WorldEvents::onPlayerTick);
    }
}
