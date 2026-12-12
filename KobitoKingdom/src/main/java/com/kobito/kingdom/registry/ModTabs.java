package com.kobito.kingdom.registry;

import com.kobito.kingdom.KobitoKingdom;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.RegistryObject;

public class ModTabs {
    public static final DeferredRegister<CreativeModeTab> TABS =
            DeferredRegister.create(Registries.CREATIVE_MODE_TAB, KobitoKingdom.MODID);

    public static final RegistryObject<CreativeModeTab> MAIN = TABS.register("main",
            () -> CreativeModeTab.builder()
                    .title(Component.translatable("itemGroup.kobitokingdom"))
                    .icon(() -> new ItemStack(ModItems.NATION_CORE.get()))
                    .displayItems((params, output) -> {
                        output.accept(ModItems.NATION_CORE.get());
                        output.accept(ModItems.AIRPORT.get());
                        output.accept(ModItems.MILITARY_BASE.get());
                        output.accept(ModItems.HARBOR.get());
                        output.accept(ModItems.TERRITORY_WAND.get());
                        output.accept(ModItems.NATION_TABLET.get());
                        output.accept(ModItems.BLUEPRINT.get());
                        output.accept(ModItems.ROAD_WAND.get());
                        output.accept(ModItems.RALLY_HORN.get());
                        output.accept(ModItems.RAIL_WAND.get());
                        output.accept(ModItems.DIPLOMACY_LETTER.get());
                        output.accept(ModItems.COMMAND_STAFF.get());
                        output.accept(ModItems.NATION_MAP.get());
                        output.accept(ModItems.CAMERA_DRONE.get());
                        output.accept(ModItems.HISTORY_BOOK.get());
                        output.accept(ModItems.MINI_SMALL_HOUSE.get());
                        output.accept(ModItems.MINI_TWO_STORY.get());
                        output.accept(ModItems.MINI_APARTMENT.get());
                        output.accept(ModItems.MINI_OFFICE.get());
                        output.accept(ModItems.MINI_TOWER_MANSION.get());
                        output.accept(ModItems.MINI_MARKET.get());
                        output.accept(ModItems.MINI_WATCH_TOWER.get());
                        output.accept(ModItems.MINI_SCHOOL.get());
                        output.accept(ModItems.MINI_HOSPITAL.get());
                        output.accept(ModItems.MINI_CASTLE.get());
                        output.accept(ModItems.MINI_PARK.get());
                        output.accept(ModItems.MINI_STATION.get());
                        output.accept(ModItems.MINI_FACTORY.get());
                        output.accept(ModItems.DECOR_TREE.get());
                        output.accept(ModItems.DECOR_PINE.get());
                        output.accept(ModItems.DECOR_SAKURA.get());
                        output.accept(ModItems.DECOR_STREET_LAMP.get());
                        output.accept(ModItems.DECOR_BENCH.get());
                        output.accept(ModItems.DECOR_FLOWERBED.get());
                        output.accept(ModItems.DECOR_FOUNTAIN.get());
                        output.accept(ModItems.DECOR_HEDGE.get());
                        output.accept(ModItems.MINI_WALL.get());
                        output.accept(ModItems.MINI_GATE.get());
                        output.accept(ModItems.MINI_WALL_TOWER.get());
                        output.accept(ModItems.KOBITO_GUN.get());
                        output.accept(ModItems.GRENADE.get());
                        output.accept(ModItems.MEDAL.get());
                        output.accept(ModItems.PRESIDENT_SPAWN_EGG.get());
                        output.accept(ModItems.SOLDIER_SPAWN_EGG.get());
                        output.accept(ModItems.FARMER_SPAWN_EGG.get());
                        output.accept(ModItems.PILOT_SPAWN_EGG.get());
                        output.accept(ModItems.BUILDER_SPAWN_EGG.get());
                        output.accept(ModItems.SAILOR_SPAWN_EGG.get());
                        output.accept(ModItems.DOCTOR_SPAWN_EGG.get());
                        output.accept(ModItems.MERCHANT_SPAWN_EGG.get());
                        output.accept(ModItems.MINER_SPAWN_EGG.get());
                        output.accept(ModItems.CITIZEN_SPAWN_EGG.get());
                    })
                    .build());
}
