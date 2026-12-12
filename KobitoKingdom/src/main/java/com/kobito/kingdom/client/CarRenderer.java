package com.kobito.kingdom.client;

import com.kobito.kingdom.entity.CarEntity;
import net.minecraft.client.renderer.entity.EntityRendererProvider;

/** 道路を走るちっちゃな車：乗用車・バス・トラック */
public class CarRenderer extends VehicleRenderer<CarEntity> {
    public CarRenderer(EntityRendererProvider.Context ctx) {
        super(ctx, 0.15f, "car_sedan", "car_bus", "car_truck");
    }

    @Override
    protected String modelName(CarEntity e) {
        return e.getKind().model;
    }

    @Override
    protected int paintColor(CarEntity e) {
        return e.getColor();
    }

    @Override
    protected float scale(CarEntity e) {
        return 0.28f;
    }
}
