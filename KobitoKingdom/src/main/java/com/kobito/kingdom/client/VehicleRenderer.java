package com.kobito.kingdom.client;

import com.kobito.kingdom.KobitoKingdom;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mojang.math.Axis;
import net.minecraft.client.model.geom.ModelLayerLocation;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.Entity;

/**
 * 飛行機・船・車をまとめて描く。どのモデルを使うか、色、大きさ、かたむきは、乗り物ごとに決める。
 */
public abstract class VehicleRenderer<T extends Entity> extends EntityRenderer<T> {
    /** モデルの名前（VehicleLayers の名前と同じ）ごとのモデル */
    private final java.util.Map<String, ShapeModel> models = new java.util.HashMap<>();

    protected VehicleRenderer(EntityRendererProvider.Context ctx, float shadow, String... names) {
        super(ctx);
        this.shadowRadius = shadow;
        for (String name : names) {
            models.put(name, new ShapeModel(ctx.bakeLayer(layer(name))));
        }
    }

    static ModelLayerLocation layer(String name) {
        return new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, name), "main");
    }

    /** この乗り物のモデルの名前 */
    protected abstract String modelName(T entity);

    /** ぬる色（0xRRGGBB） */
    protected abstract int paintColor(T entity);

    /** 大きさ */
    protected abstract float scale(T entity);

    /** 機首の上げ下げ（度） */
    protected float pitch(T entity, float partialTick) {
        return 0f;
    }

    /** 上下の位置の調整（ブロック） */
    protected float yOffset(T entity) {
        return 0f;
    }

    @Override
    public void render(T entity, float entityYaw, float partialTick, PoseStack pose,
                       MultiBufferSource buffers, int light) {
        drawModel(modelName(entity), entityYaw, pitch(entity, partialTick), scale(entity), yOffset(entity),
                paintColor(entity), spin(entity, partialTick), pose, buffers, light);
        super.render(entity, entityYaw, partialTick, pose, buffers, light);
    }

    /** プロペラの回る角度（ラジアン） */
    protected float spin(T entity, float partialTick) {
        return 0f;
    }

    /** モデルを1つ描く（いまの場所に） */
    protected void drawModel(String name, float yaw, float pitch, float s, float yOff, int color, float spin,
                             PoseStack pose, MultiBufferSource buffers, int light) {
        ShapeModel model = models.get(name);
        if (model == null) return;
        pose.pushPose();
        pose.translate(0.0, yOff, 0.0);
        pose.mulPose(Axis.YP.rotationDegrees(180.0f - yaw));
        pose.mulPose(Axis.XP.rotationDegrees(-pitch));
        pose.scale(-s, -s, s);
        pose.translate(0.0, -1.5, 0.0);
        VertexConsumer vc = buffers.getBuffer(RenderType.entityCutoutNoCull(texture(name)));
        model.renderToBuffer(pose, vc, light, OverlayTexture.NO_OVERLAY, 1f, 1f, 1f, 1f);
        model.renderPaint(pose, vc, light, OverlayTexture.NO_OVERLAY, color);
        model.renderSpin(pose, vc, light, OverlayTexture.NO_OVERLAY, spin);
        pose.popPose();
    }

    protected static ResourceLocation texture(String name) {
        return new ResourceLocation(KobitoKingdom.MODID, "textures/entity/vehicle/" + name + ".png");
    }

    @Override
    public ResourceLocation getTextureLocation(T entity) {
        return new ResourceLocation(KobitoKingdom.MODID, "textures/entity/vehicle/" + modelName(entity) + ".png");
    }
}
