package com.kobito.kingdom.registry;

import com.kobito.kingdom.KobitoKingdom;
import com.kobito.kingdom.entity.AirplaneEntity;
import com.kobito.kingdom.entity.CarEntity;
import com.kobito.kingdom.entity.ArmyVehicleEntity;
import com.kobito.kingdom.entity.BuilderEntity;
import com.kobito.kingdom.entity.DoctorEntity;
import com.kobito.kingdom.entity.GrenadeEntity;
import com.kobito.kingdom.entity.MerchantEntity;
import com.kobito.kingdom.entity.MinerEntity;
import com.kobito.kingdom.entity.BulletEntity;
import com.kobito.kingdom.entity.CitizenEntity;
import com.kobito.kingdom.entity.FarmerEntity;
import com.kobito.kingdom.entity.KobitoEntity;
import com.kobito.kingdom.entity.PilotEntity;
import com.kobito.kingdom.entity.PresidentEntity;
import com.kobito.kingdom.entity.SailorEntity;
import com.kobito.kingdom.entity.ShipEntity;
import com.kobito.kingdom.entity.SoldierEntity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MobCategory;
import net.minecraftforge.event.entity.EntityAttributeCreationEvent;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public class ModEntities {
    public static final DeferredRegister<EntityType<?>> ENTITIES =
            DeferredRegister.create(ForgeRegistries.ENTITY_TYPES, KobitoKingdom.MODID);

    public static final RegistryObject<EntityType<CitizenEntity>> CITIZEN = kobito("citizen", CitizenEntity::new);
    public static final RegistryObject<EntityType<SoldierEntity>> SOLDIER = kobito("soldier", SoldierEntity::new);
    public static final RegistryObject<EntityType<PresidentEntity>> PRESIDENT = kobito("president", PresidentEntity::new);
    public static final RegistryObject<EntityType<FarmerEntity>> FARMER = kobito("farmer", FarmerEntity::new);
    public static final RegistryObject<EntityType<PilotEntity>> PILOT = kobito("pilot", PilotEntity::new);
    public static final RegistryObject<EntityType<BuilderEntity>> BUILDER = kobito("builder", BuilderEntity::new);
    public static final RegistryObject<EntityType<SailorEntity>> SAILOR = kobito("sailor", SailorEntity::new);
    public static final RegistryObject<EntityType<DoctorEntity>> DOCTOR = kobito("doctor", DoctorEntity::new);
    public static final RegistryObject<EntityType<MerchantEntity>> MERCHANT = kobito("merchant", MerchantEntity::new);
    public static final RegistryObject<EntityType<MinerEntity>> MINER = kobito("miner", MinerEntity::new);

    public static final RegistryObject<EntityType<GrenadeEntity>> GRENADE = ENTITIES.register("grenade",
            () -> EntityType.Builder.<GrenadeEntity>of(GrenadeEntity::new, MobCategory.MISC)
                    .sized(0.25f, 0.25f)
                    .clientTrackingRange(8)
                    .updateInterval(5)
                    .build("grenade"));

    public static final RegistryObject<EntityType<ShipEntity>> SHIP = ENTITIES.register("ship",
            () -> EntityType.Builder.<ShipEntity>of(ShipEntity::new, MobCategory.MISC)
                    .sized(1.375f, 0.5625f)
                    .clientTrackingRange(10)
                    .build("ship"));

    public static final RegistryObject<EntityType<ArmyVehicleEntity>> ARMY_VEHICLE = ENTITIES.register("army_vehicle",
            () -> EntityType.Builder.<ArmyVehicleEntity>of(ArmyVehicleEntity::new, MobCategory.MISC)
                    .sized(0.6f, 0.4f)
                    .clientTrackingRange(10)
                    .updateInterval(2)
                    .build("army_vehicle"));

    public static final RegistryObject<EntityType<com.kobito.kingdom.entity.MissileEntity>> MISSILE = ENTITIES.register("missile",
            () -> EntityType.Builder.<com.kobito.kingdom.entity.MissileEntity>of(com.kobito.kingdom.entity.MissileEntity::new, MobCategory.MISC)
                    .sized(0.3f, 0.3f)
                    .clientTrackingRange(16)
                    .updateInterval(1)
                    .build("missile"));
    public static final RegistryObject<EntityType<com.kobito.kingdom.entity.DroneEntity>> DRONE = ENTITIES.register("camera_drone",
            () -> EntityType.Builder.<com.kobito.kingdom.entity.DroneEntity>of(com.kobito.kingdom.entity.DroneEntity::new, MobCategory.MISC)
                    .sized(0.5f, 0.25f)
                    .clientTrackingRange(10)
                    .updateInterval(1)
                    .build("camera_drone"));
    public static final RegistryObject<EntityType<com.kobito.kingdom.entity.TrainEntity>> TRAIN = ENTITIES.register("train",
            () -> EntityType.Builder.<com.kobito.kingdom.entity.TrainEntity>of(com.kobito.kingdom.entity.TrainEntity::new, MobCategory.MISC)
                    .sized(0.4f, 0.3f)
                    .clientTrackingRange(10)
                    .updateInterval(2)
                    .build("train"));

    public static final RegistryObject<EntityType<CarEntity>> CAR = ENTITIES.register("car",
            () -> EntityType.Builder.<CarEntity>of(CarEntity::new, MobCategory.MISC)
                    .sized(0.4f, 0.25f)
                    .clientTrackingRange(6)
                    .updateInterval(2)
                    .build("car"));

    public static final RegistryObject<EntityType<AirplaneEntity>> AIRPLANE = ENTITIES.register("airplane",
            () -> EntityType.Builder.<AirplaneEntity>of(AirplaneEntity::new, MobCategory.MISC)
                    .sized(2.2f, 1.0f)
                    .clientTrackingRange(16)
                    .updateInterval(2)
                    .build("airplane"));

    public static final RegistryObject<EntityType<BulletEntity>> BULLET = ENTITIES.register("bullet",
            () -> EntityType.Builder.<BulletEntity>of(BulletEntity::new, MobCategory.MISC)
                    .sized(0.15f, 0.15f)
                    .clientTrackingRange(4)   // 軽くする工夫：弾は近くだけ。まっすぐ飛ぶので、位置はたまに送れば十分
                    .updateInterval(10)
                    .build("bullet"));

    private static <T extends KobitoEntity> RegistryObject<EntityType<T>> kobito(String name, EntityType.EntityFactory<T> factory) {
        return ENTITIES.register(name, () -> EntityType.Builder.of(factory, MobCategory.MISC)
                .sized(0.2f, 0.42f)
                .clientTrackingRange(5)   // 軽くする工夫：小人は80ブロックより遠くには送らない（そもそも小さくて見えない）
                .build(name));
    }

    public static void onAttributes(EntityAttributeCreationEvent event) {
        event.put(CITIZEN.get(), KobitoEntity.createAttributes().build());
        event.put(FARMER.get(), KobitoEntity.createAttributes().build());
        event.put(PILOT.get(), KobitoEntity.createAttributes().build());
        event.put(BUILDER.get(), KobitoEntity.createAttributes().build());
        event.put(SAILOR.get(), KobitoEntity.createAttributes().build());
        event.put(DOCTOR.get(), KobitoEntity.createAttributes().build());
        event.put(MERCHANT.get(), KobitoEntity.createAttributes().build());
        event.put(MINER.get(), KobitoEntity.createAttributes().build());
        event.put(SOLDIER.get(), SoldierEntity.createSoldierAttributes().build());
        event.put(PRESIDENT.get(), PresidentEntity.createPresidentAttributes().build());
    }
}
