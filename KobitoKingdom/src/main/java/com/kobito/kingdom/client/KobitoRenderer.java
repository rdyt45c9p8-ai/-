package com.kobito.kingdom.client;

import com.kobito.kingdom.KobitoKingdom;
import com.kobito.kingdom.entity.KobitoEntity;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.client.model.geom.ModelLayers;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.HumanoidMobRenderer;
import net.minecraft.client.renderer.entity.layers.HumanoidArmorLayer;
import net.minecraft.resources.ResourceLocation;

/** 小人の見た目：プレイヤー型のモデルを、ミニチュアの家に合う大きさ（約0.4ブロック）で描く */
public class KobitoRenderer<T extends KobitoEntity> extends HumanoidMobRenderer<T, HumanoidModel<T>> {
    /** プレイヤー（1.8ブロック）に対する大きさ。マンションの1階分（約0.5ブロック）に入る高さ */
    public static final float KOBITO_SCALE = 0.23f;

    private final ResourceLocation texture;

    public KobitoRenderer(EntityRendererProvider.Context ctx, String name) {
        super(ctx, new HumanoidModel<>(ctx.bakeLayer(ModelLayers.PLAYER)), 0.12f);
        this.addLayer(new HumanoidArmorLayer<>(this,
                new HumanoidModel<>(ctx.bakeLayer(ModelLayers.PLAYER_INNER_ARMOR)),
                new HumanoidModel<>(ctx.bakeLayer(ModelLayers.PLAYER_OUTER_ARMOR)),
                ctx.getModelManager()));
        this.texture = new ResourceLocation(KobitoKingdom.MODID, "textures/entity/" + name + ".png");
    }

    @Override
    public ResourceLocation getTextureLocation(T entity) {
        return texture;
    }

    /** M4A1 を持っているときは、両手でかまえるポーズにする */
    @Override
    public void render(T entity, float yaw, float partialTick, PoseStack pose,
                       net.minecraft.client.renderer.MultiBufferSource buffers, int light) {
        boolean gun = entity.getMainHandItem().getItem() instanceof com.kobito.kingdom.item.KobitoGunItem;
        HumanoidModel<T> m = getModel();
        m.rightArmPose = gun ? HumanoidModel.ArmPose.CROSSBOW_HOLD
                : entity.getMainHandItem().isEmpty() ? HumanoidModel.ArmPose.EMPTY : HumanoidModel.ArmPose.ITEM;
        m.leftArmPose = HumanoidModel.ArmPose.EMPTY;
        super.render(entity, yaw, partialTick, pose, buffers, light);
    }

    @Override
    protected void scale(T entity, PoseStack pose, float partialTick) {
        pose.scale(KOBITO_SCALE, KOBITO_SCALE, KOBITO_SCALE);
    }
}
