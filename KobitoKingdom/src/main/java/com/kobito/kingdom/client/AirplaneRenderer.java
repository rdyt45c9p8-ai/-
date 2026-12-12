package com.kobito.kingdom.client;

import com.kobito.kingdom.entity.AirplaneEntity;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.util.Mth;

/** 飛行機：ジェット旅客機・爆撃機・B-52 */
public class AirplaneRenderer extends VehicleRenderer<AirplaneEntity> {
    public AirplaneRenderer(EntityRendererProvider.Context ctx) {
        super(ctx, 0.8f, "airliner", "bomber", "b52", "f16", "f22", "f35");
    }

    @Override
    protected String modelName(AirplaneEntity e) {
        return switch (e.getKind()) {
            case AIRLINER -> "airliner";
            case BOMBER -> "bomber";
            case B52 -> "b52";
            case F16 -> "f16";
            case F22 -> "f22";
            case F35 -> "f35";
        };
    }

    @Override
    protected int paintColor(AirplaneEntity e) {
        return e.getColor();
    }

    @Override
    protected float scale(AirplaneEntity e) {
        return switch (e.getKind()) {
            case AIRLINER -> 0.8f;
            case BOMBER -> 0.75f;
            case B52 -> 0.9f;
            case F16, F22, F35 -> 0.7f;
        };
    }

    @Override
    protected float pitch(AirplaneEntity e, float partialTick) {
        return Mth.lerp(partialTick, e.xRotO, e.getXRot());
    }
}
