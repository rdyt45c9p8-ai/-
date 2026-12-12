package com.kobito.kingdom.registry;

import com.kobito.kingdom.KobitoKingdom;
import com.kobito.kingdom.item.GrenadeItem;
import com.kobito.kingdom.item.KobitoGunItem;
import com.kobito.kingdom.item.MedalItem;
import net.minecraft.world.item.Rarity;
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

    public static final RegistryObject<Item> MINI_SMALL_HOUSE = ITEMS.register("mini_small_house",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.SMALL_HOUSE, new Item.Properties()));
    public static final RegistryObject<Item> MINI_TWO_STORY = ITEMS.register("mini_two_story",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.TWO_STORY, new Item.Properties()));
    public static final RegistryObject<Item> MINI_APARTMENT = ITEMS.register("mini_apartment",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.APARTMENT, new Item.Properties()));
    public static final RegistryObject<Item> MINI_OFFICE = ITEMS.register("mini_office",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.OFFICE, new Item.Properties()));
    public static final RegistryObject<Item> MINI_TOWER_MANSION = ITEMS.register("mini_tower_mansion",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.TOWER_MANSION, new Item.Properties()));

    /** 種類ごとのミニチュアの家のアイテム */
    public static final RegistryObject<Item> MINI_MARKET = ITEMS.register("mini_market",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.MARKET, new Item.Properties()));
    public static final RegistryObject<Item> MINI_WATCH_TOWER = ITEMS.register("mini_watch_tower",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.WATCH_TOWER, new Item.Properties()));
    public static final RegistryObject<Item> MINI_SCHOOL = ITEMS.register("mini_school",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.SCHOOL, new Item.Properties()));
    public static final RegistryObject<Item> MINI_HOSPITAL = ITEMS.register("mini_hospital",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.HOSPITAL, new Item.Properties()));
    public static final RegistryObject<Item> MINI_CASTLE = ITEMS.register("mini_castle",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.CASTLE, new Item.Properties()));

    public static final RegistryObject<Item> MINI_PARK = ITEMS.register("mini_park",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.PARK, new Item.Properties()));
    public static final RegistryObject<Item> MINI_STATION = ITEMS.register("mini_station",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.STATION, new Item.Properties()));
    public static final RegistryObject<Item> MINI_FACTORY = ITEMS.register("mini_factory",
            () -> new com.kobito.kingdom.item.MiniHouseItem(com.kobito.kingdom.block.MiniKind.FACTORY, new Item.Properties()));

    // ジオラマの飾り
    public static final RegistryObject<Item> DECOR_TREE = ITEMS.register("decor_tree",
            () -> new com.kobito.kingdom.item.PlaceStateItem(f -> com.kobito.kingdom.block.MiniDecorBlock.of(
                    com.kobito.kingdom.block.DecorKind.TREE, f), "ジオラマの飾り。通りぬけられます", new Item.Properties()));
    public static final RegistryObject<Item> DECOR_PINE = ITEMS.register("decor_pine",
            () -> new com.kobito.kingdom.item.PlaceStateItem(f -> com.kobito.kingdom.block.MiniDecorBlock.of(
                    com.kobito.kingdom.block.DecorKind.PINE, f), "ジオラマの飾り。通りぬけられます", new Item.Properties()));
    public static final RegistryObject<Item> DECOR_SAKURA = ITEMS.register("decor_sakura",
            () -> new com.kobito.kingdom.item.PlaceStateItem(f -> com.kobito.kingdom.block.MiniDecorBlock.of(
                    com.kobito.kingdom.block.DecorKind.SAKURA, f), "ジオラマの飾り。通りぬけられます", new Item.Properties()));
    public static final RegistryObject<Item> DECOR_STREET_LAMP = ITEMS.register("decor_street_lamp",
            () -> new com.kobito.kingdom.item.PlaceStateItem(f -> com.kobito.kingdom.block.MiniDecorBlock.of(
                    com.kobito.kingdom.block.DecorKind.STREET_LAMP, f), "ジオラマの飾り。通りぬけられます", new Item.Properties()));
    public static final RegistryObject<Item> DECOR_BENCH = ITEMS.register("decor_bench",
            () -> new com.kobito.kingdom.item.PlaceStateItem(f -> com.kobito.kingdom.block.MiniDecorBlock.of(
                    com.kobito.kingdom.block.DecorKind.BENCH, f), "ジオラマの飾り。通りぬけられます", new Item.Properties()));
    public static final RegistryObject<Item> DECOR_FLOWERBED = ITEMS.register("decor_flowerbed",
            () -> new com.kobito.kingdom.item.PlaceStateItem(f -> com.kobito.kingdom.block.MiniDecorBlock.of(
                    com.kobito.kingdom.block.DecorKind.FLOWERBED, f), "ジオラマの飾り。通りぬけられます", new Item.Properties()));
    public static final RegistryObject<Item> DECOR_FOUNTAIN = ITEMS.register("decor_fountain",
            () -> new com.kobito.kingdom.item.PlaceStateItem(f -> com.kobito.kingdom.block.MiniDecorBlock.of(
                    com.kobito.kingdom.block.DecorKind.FOUNTAIN, f), "ジオラマの飾り。通りぬけられます", new Item.Properties()));
    public static final RegistryObject<Item> DECOR_HEDGE = ITEMS.register("decor_hedge",
            () -> new com.kobito.kingdom.item.PlaceStateItem(f -> com.kobito.kingdom.block.MiniDecorBlock.of(
                    com.kobito.kingdom.block.DecorKind.HEDGE, f), "ジオラマの飾り。通りぬけられます", new Item.Properties()));

    // 城壁
    public static final RegistryObject<Item> MINI_WALL = ITEMS.register("mini_wall",
            () -> new com.kobito.kingdom.item.PlaceStateItem(f -> ModBlocks.MINI_WALL.get().defaultBlockState().setValue(
                    com.kobito.kingdom.block.MiniWallBlock.PART, com.kobito.kingdom.block.MiniWallBlock.forFacing(f, false)),
                    "高さ1.5ブロック分のかべ。敵もモンスターも飛びこえられません", new Item.Properties()));
    public static final RegistryObject<Item> MINI_GATE = ITEMS.register("mini_gate",
            () -> new com.kobito.kingdom.item.PlaceStateItem(f -> ModBlocks.MINI_WALL.get().defaultBlockState().setValue(
                    com.kobito.kingdom.block.MiniWallBlock.PART, com.kobito.kingdom.block.MiniWallBlock.forFacing(f, true)),
                    "城壁の門。小人もプレイヤーも通りぬけられます", new Item.Properties()));
    public static final RegistryObject<Item> MINI_WALL_TOWER = ITEMS.register("mini_wall_tower",
            () -> new com.kobito.kingdom.item.PlaceStateItem(f -> ModBlocks.MINI_WALL.get().defaultBlockState().setValue(
                    com.kobito.kingdom.block.MiniWallBlock.PART, com.kobito.kingdom.block.WallPart.TOWER),
                    "城壁の角に立てる塔", new Item.Properties()));

    // 便利ツール
    public static final RegistryObject<Item> TERRITORY_WAND = ITEMS.register("territory_wand",
            () -> new com.kobito.kingdom.item.TerritoryWandItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> NATION_TABLET = ITEMS.register("nation_tablet",
            () -> new com.kobito.kingdom.item.NationTabletItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> BLUEPRINT = ITEMS.register("blueprint",
            () -> new com.kobito.kingdom.item.BlueprintItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> ROAD_WAND = ITEMS.register("road_wand",
            () -> new com.kobito.kingdom.item.RoadWandItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> RALLY_HORN = ITEMS.register("rally_horn",
            () -> new com.kobito.kingdom.item.RallyHornItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> RAIL_WAND = ITEMS.register("rail_wand",
            () -> new com.kobito.kingdom.item.RailWandItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> DIPLOMACY_LETTER = ITEMS.register("diplomacy_letter",
            () -> new com.kobito.kingdom.item.DiplomacyLetterItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> COMMAND_STAFF = ITEMS.register("command_staff",
            () -> new com.kobito.kingdom.item.CommandStaffItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> NATION_MAP = ITEMS.register("nation_map",
            () -> new com.kobito.kingdom.item.NationMapItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> CAMERA_DRONE = ITEMS.register("camera_drone",
            () -> new com.kobito.kingdom.item.DroneItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> HISTORY_BOOK = ITEMS.register("history_book",
            () -> new com.kobito.kingdom.item.HistoryBookItem(new Item.Properties().stacksTo(1)));

    public static Item miniHouse(com.kobito.kingdom.block.MiniKind kind) {
        return switch (kind) {
            case SMALL_HOUSE -> MINI_SMALL_HOUSE.get();
            case TWO_STORY -> MINI_TWO_STORY.get();
            case APARTMENT -> MINI_APARTMENT.get();
            case OFFICE -> MINI_OFFICE.get();
            case TOWER_MANSION -> MINI_TOWER_MANSION.get();
            case MARKET -> MINI_MARKET.get();
            case WATCH_TOWER -> MINI_WATCH_TOWER.get();
            case SCHOOL -> MINI_SCHOOL.get();
            case HOSPITAL -> MINI_HOSPITAL.get();
            case CASTLE -> MINI_CASTLE.get();
            case PARK -> MINI_PARK.get();
            case STATION -> MINI_STATION.get();
            case FACTORY -> MINI_FACTORY.get();
        };
    }

    public static Item decor(com.kobito.kingdom.block.DecorKind kind) {
        return switch (kind) {
            case TREE -> DECOR_TREE.get();
            case PINE -> DECOR_PINE.get();
            case SAKURA -> DECOR_SAKURA.get();
            case STREET_LAMP -> DECOR_STREET_LAMP.get();
            case BENCH -> DECOR_BENCH.get();
            case FLOWERBED -> DECOR_FLOWERBED.get();
            case FOUNTAIN -> DECOR_FOUNTAIN.get();
            case HEDGE -> DECOR_HEDGE.get();
        };
    }

    public static final RegistryObject<Item> GRENADE = ITEMS.register("grenade",
            () -> new GrenadeItem(new Item.Properties().stacksTo(16)));
    public static final RegistryObject<Item> MEDAL = ITEMS.register("medal",
            () -> new MedalItem(new Item.Properties().stacksTo(1).rarity(Rarity.EPIC)));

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
    public static final RegistryObject<Item> DOCTOR_SPAWN_EGG = ITEMS.register("doctor_spawn_egg",
            () -> new ForgeSpawnEggItem(ModEntities.DOCTOR, 0xF5F5F5, 0xD21E1E, new Item.Properties()));
    public static final RegistryObject<Item> MERCHANT_SPAWN_EGG = ITEMS.register("merchant_spawn_egg",
            () -> new ForgeSpawnEggItem(ModEntities.MERCHANT, 0x963CAF, 0xDEB228, new Item.Properties()));
    public static final RegistryObject<Item> MINER_SPAWN_EGG = ITEMS.register("miner_spawn_egg",
            () -> new ForgeSpawnEggItem(ModEntities.MINER, 0x786450, 0xC8C8C8, new Item.Properties()));
    public static final RegistryObject<Item> BUILDER_SPAWN_EGG = ITEMS.register("builder_spawn_egg",
            () -> new ForgeSpawnEggItem(ModEntities.BUILDER, 0xF07818, 0xFAC814, new Item.Properties()));
}
