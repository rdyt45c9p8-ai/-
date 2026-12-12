package com.kobito.kingdom.registry;

import com.kobito.kingdom.KobitoKingdom;
import com.kobito.kingdom.item.KobitoGunItem;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.Item;
import net.minecraftforge.common.ForgeSpawnEggItem;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public class ModItems {
    public static final DeferredRegister<Item> ITEMS =
            DeferredRegister.create(ForgeRegistries.ITEMS, KobitoKingdom.MODID);

    public static final RegistryObject<Item> NATION_CORE = ITEMS.register("nation_core",
            () -> new BlockItem(ModBlocks.NATION_CORE.get(), new Item.Properties().stacksTo(16)));
    public static final RegistryObject<Item> AIRPORT = ITEMS.register("airport",
            () -> new BlockItem(ModBlocks.AIRPORT.get(), new Item.Properties()));

    public static final RegistryObject<Item> MILITARY_BASE = ITEMS.register("military_base",
            () -> new BlockItem(ModBlocks.MILITARY_BASE.get(), new Item.Properties()));
    public static final RegistryObject<Item> HARBOR = ITEMS.register("harbor",
            () -> new BlockItem(ModBlocks.HARBOR.get(), new Item.Properties()));
    public static final RegistryObject<Item> KOBITO_GUN = ITEMS.register("kobito_gun",
            () -> new KobitoGunItem(new Item.Properties().durability(250)));

    public static final RegistryObject<Item> CITIZEN_SPAWN_EGG = ITEMS.register("citizen_spawn_egg",
            () -> new ForgeSpawnEggItem(ModEntities.CITIZEN, 0x3B6FD6, 0xF2C89B, new Item.Properties()));
    public static final RegistryObject<Item> SOLDIER_SPAWN_EGG = ITEMS.register("soldier_spawn_egg",
            () -> new ForgeSpawnEggItem(ModEntities.SOLDIER, 0x4E5B31, 0x2B2B2B, new Item.Properties()));
    public static final RegistryObject<Item> PRESIDENT_SPAWN_EGG = ITEMS.register("president_spawn_egg",
            () -> new ForgeSpawnEggItem(ModEntities.PRESIDENT, 0x1C1C1C, 0xD4AF37, new Item.Properties()));
    public static final RegistryObject<Item> FARMER_SPAWN_EGG = ITEMS.register("farmer_spawn_egg",
            () -> new ForgeSpawnEggItem(ModEntities.FARMER, 0x3E64A8, 0xE8C766, new Item.Properties()));
    public static final RegistryObject<Item> PILOT_SPAWN_EGG = ITEMS.register("pilot_spawn_egg",
            () -> new ForgeSpawnEggItem(ModEntities.PILOT, 0x6B4423, 0xFFFFFF, new Item.Properties()));
    public static final RegistryObject<Item> SAILOR_SPAWN_EGG = ITEMS.register("sailor_spawn_egg",
            () -> new ForgeSpawnEggItem(ModEntities.SAILOR, 0xF0F0F0, 0x28346E, new Item.Properties()));
    public static final RegistryObject<Item> BUILDER_SPAWN_EGG = ITEMS.register("builder_spawn_egg",
            () -> new ForgeSpawnEggItem(ModEntities.BUILDER, 0xF07818, 0xFAC814, new Item.Properties()));
}
