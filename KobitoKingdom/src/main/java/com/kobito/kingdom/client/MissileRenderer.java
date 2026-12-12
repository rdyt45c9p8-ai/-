package com.kobito.kingdom.client;

import com.kobito.kingdom.entity.MissileEntity;
import net.minecraft.client.renderer.entity.EntityRendererProvider;

/** ミサイル：飛ぶ向きにかたむけて描く */
public class MissileRenderer extends VehicleRenderer<MissileEntity> {
    public MissileRenderer(EntityRendererProvider.Context ctx) {
        super(ctx, 0f, "missile");
    }

    @Override
    protected String modelName(MissileEntity e) {
        return "missile";
    }

    @Override
    protected int paintColor(MissileEntity e) {
        return 0xD03030;
    }

    @Override
    protected float scale(MissileEntity e) {
        return 0.5f;
    }

    @Override
    protected float pitch(MissileEntity e, float partialTick) {
        return e.getViewXRot(partialTick);
    }

    @Override
    protected float yOffset(MissileEntity e) {
        return 0f;
    }
}
