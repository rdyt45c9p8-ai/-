package com.kobito.kingdom.client;

import com.kobito.kingdom.entity.ArmyVehicleEntity;
import net.minecraft.client.renderer.entity.EntityRendererProvider;

/** 陸軍の乗り物：エイブラムス戦車・ハンビー・装甲車 */
public class ArmyVehicleRenderer extends VehicleRenderer<ArmyVehicleEntity> {
    public ArmyVehicleRenderer(EntityRendererProvider.Context ctx) {
        super(ctx, 0.3f, "abrams", "humvee", "apc");
    }

    @Override
    protected String modelName(ArmyVehicleEntity e) {
        return e.getKind().model;
    }

    @Override
    protected int paintColor(ArmyVehicleEntity e) {
        return e.getColor();
    }

    @Override
    protected float scale(ArmyVehicleEntity e) {
        return switch (e.getKind()) {
            case ABRAMS -> 0.4f;
            case HUMVEE -> 0.32f;
            case APC -> 0.36f;
        };
    }
}
