package com.kobito.kingdom.client;

import com.kobito.kingdom.KobitoKingdom;
import com.kobito.kingdom.entity.AirplaneEntity;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mojang.math.Axis;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;

public class AirplaneRenderer extends EntityRenderer<AirplaneEntity> {
    private static final ResourceLocation TEXTURE =
            new ResourceLocation(KobitoKingdom.MODID, "textures/entity/airplane.png");
    private final AirplaneModel model;

    public AirplaneRenderer(EntityRendererProvider.Context ctx) {
        super(ctx);
        this.model = new AirplaneModel(ctx.bakeLayer(AirplaneModel.LAYER));
        this.shadowRadius = 0.8f;
    }

    @Override
    public void render(AirplaneEntity entity, float entityYaw, float partialTick, PoseStack pose,
                       MultiBufferSource buffers, int packedLight) {
        pose.pushPose();
        float pitch = Mth.lerp(partialTick, entity.xRotO, entity.getXRot());
        pose.mulPose(Axis.YP.rotationDegrees(180.0f - entityYaw));
        pose.mulPose(Axis.XP.rotationDegrees(-pitch));
        pose.scale(0.75f, 0.75f, 0.75f);
        pose.scale(-1.0f, -1.0f, 1.0f);
        pose.translate(0.0, -1.5, 0.0);
        model.setupAnim(entity, 0.0f, 0.0f, entity.tickCount + partialTick, 0.0f, 0.0f);
        VertexConsumer vc = buffers.getBuffer(model.renderType(getTextureLocation(entity)));
        model.renderToBuffer(pose, vc, packedLight, OverlayTexture.NO_OVERLAY, 1.0f, 1.0f, 1.0f, 1.0f);
        pose.popPose();
        super.render(entity, entityYaw, partialTick, pose, buffers, packedLight);
    }

    @Override
    public ResourceLocation getTextureLocation(AirplaneEntity entity) {
        return TEXTURE;
    }
}
