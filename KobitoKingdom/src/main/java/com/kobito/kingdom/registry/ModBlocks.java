package com.kobito.kingdom.registry;

import com.kobito.kingdom.KobitoKingdom;
import com.kobito.kingdom.block.AirportBlock;
import com.kobito.kingdom.block.HarborBlock;
import com.kobito.kingdom.block.MilitaryBaseBlock;
import com.kobito.kingdom.block.MiniBuildingBlock;
import com.kobito.kingdom.block.NationCoreBlock;
import com.kobito.kingdom.block.NationCoreBlockEntity;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public class ModBlocks {
    public static final DeferredRegister<Block> BLOCKS =
            DeferredRegister.create(ForgeRegistries.BLOCKS, KobitoKingdom.MODID);
    public static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES =
            DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES, KobitoKingdom.MODID);

    /** 建国の旗：置くとそこが新しい国の首都になる */
    public static final RegistryObject<Block> NATION_CORE = BLOCKS.register("nation_core",
            () -> new NationCoreBlock(BlockBehaviour.Properties.of()
                    .mapColor(MapColor.GOLD)
                    .strength(5.0f, 1200.0f)
                    .sound(SoundType.METAL)
                    .lightLevel(s -> 10)
                    .noOcclusion()));

    /** 空港：国の近くに置くとパイロットが飛行機を飛ばす */
    public static final RegistryObject<Block> AIRPORT = BLOCKS.register("airport",
            () -> new AirportBlock(BlockBehaviour.Properties.of()
                    .mapColor(MapColor.STONE)
                    .strength(2.0f, 6.0f)
                    .sound(SoundType.STONE)
                    .noOcclusion()));

    /** 軍事基地：兵士がふえて、機関銃が敵を撃つ */
    public static final RegistryObject<Block> MILITARY_BASE = BLOCKS.register("military_base",
            () -> new MilitaryBaseBlock(BlockBehaviour.Properties.of()
                    .mapColor(MapColor.COLOR_GREEN)
                    .strength(4.0f, 12.0f)
                    .sound(SoundType.METAL)
                    .noOcclusion()));

    /** 港：水のそばに置くと、船乗りが船を出す */
    public static final RegistryObject<Block> HARBOR = BLOCKS.register("harbor",
            () -> new HarborBlock(BlockBehaviour.Properties.of()
                    .mapColor(MapColor.WOOD)
                    .strength(2.0f, 3.0f)
                    .sound(SoundType.WOOD)
                    .noOcclusion()));

    /** ミニチュアの家（一軒家・戸建て・マンション・ビル・タワマン）。大工が建てる */
    public static final RegistryObject<Block> MINI_BUILDING = BLOCKS.register("mini_building",
            () -> new MiniBuildingBlock(BlockBehaviour.Properties.of()
                    .mapColor(MapColor.QUARTZ)
                    .strength(1.0f, 3.0f)
                    .sound(SoundType.STONE)
                    .noOcclusion()
                    .lightLevel(MiniBuildingBlock::light)));

    @SuppressWarnings("DataFlowIssue")
    public static final RegistryObject<BlockEntityType<NationCoreBlockEntity>> NATION_CORE_BE =
            BLOCK_ENTITIES.register("nation_core",
                    () -> BlockEntityType.Builder.of(NationCoreBlockEntity::new, NATION_CORE.get()).build(null));
}
