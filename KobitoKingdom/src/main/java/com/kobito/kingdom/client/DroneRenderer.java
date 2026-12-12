package com.kobito.kingdom.client;

import com.kobito.kingdom.entity.DroneEntity;
import net.minecraft.client.renderer.entity.EntityRendererProvider;

/** カメラドローン：4つのプロペラが回る */
public class DroneRenderer extends VehicleRenderer<DroneEntity> {
    public DroneRenderer(EntityRendererProvider.Context ctx) {
        super(ctx, 0.25f, "drone");
    }

    @Override
    protected String modelName(DroneEntity e) {
        return "drone";
    }

    @Override
    protected int paintColor(DroneEntity e) {
        return 0xF0A020;
    }

    @Override
    protected float scale(DroneEntity e) {
        return 0.5f;
    }

    @Override
    protected float spin(DroneEntity e, float partialTick) {
        return (e.tickCount + partialTick) * (e.isVehicle() ? 1.6f : 0.15f);
    }
}
