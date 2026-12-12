package com.kobito.kingdom.client;

import com.kobito.kingdom.KobitoKingdom;
import com.kobito.kingdom.entity.AirplaneEntity;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import net.minecraft.client.model.EntityModel;
import net.minecraft.client.model.geom.ModelLayerLocation;
import net.minecraft.client.model.geom.ModelPart;
import net.minecraft.client.model.geom.PartPose;
import net.minecraft.client.model.geom.builders.CubeListBuilder;
import net.minecraft.client.model.geom.builders.LayerDefinition;
import net.minecraft.client.model.geom.builders.MeshDefinition;
import net.minecraft.client.model.geom.builders.PartDefinition;
import net.minecraft.resources.ResourceLocation;

/** プロペラ飛行機のモデル（前が -Z） */
public class AirplaneModel extends EntityModel<AirplaneEntity> {
    public static final ModelLayerLocation LAYER =
            new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "airplane"), "main");

    private final ModelPart root;
    private final ModelPart propeller;

    public AirplaneModel(ModelPart root) {
        this.root = root;
        this.propeller = root.getChild("propeller");
    }

    public static LayerDefinition createBodyLayer() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition p = mesh.getRoot();
        // 胴体
        p.addOrReplaceChild("fuselage", CubeListBuilder.create().texOffs(0, 0)
                .addBox(-4.0f, -4.0f, -14.0f, 8.0f, 8.0f, 28.0f), PartPose.offset(0.0f, 16.0f, 0.0f));
        // 主翼
        p.addOrReplaceChild("wings", CubeListBuilder.create().texOffs(0, 36)
                .addBox(-24.0f, -1.0f, -5.0f, 48.0f, 2.0f, 10.0f), PartPose.offset(0.0f, 18.0f, -3.0f));
        // 水平尾翼
        p.addOrReplaceChild("tail_wing", CubeListBuilder.create().texOffs(0, 48)
                .addBox(-10.0f, -1.0f, -3.0f, 20.0f, 2.0f, 6.0f), PartPose.offset(0.0f, 14.0f, 11.0f));
        // 垂直尾翼
        p.addOrReplaceChild("tail_fin", CubeListBuilder.create().texOffs(72, 0)
                .addBox(-1.0f, -8.0f, -3.0f, 2.0f, 8.0f, 6.0f), PartPose.offset(0.0f, 13.0f, 11.0f));
        // 操縦席のガラス
        p.addOrReplaceChild("cockpit", CubeListBuilder.create().texOffs(88, 0)
                .addBox(-3.0f, -3.0f, -4.0f, 6.0f, 3.0f, 8.0f), PartPose.offset(0.0f, 12.0f, -3.0f));
        // プロペラ
        p.addOrReplaceChild("propeller", CubeListBuilder.create().texOffs(56, 48)
                .addBox(-8.0f, -1.0f, -0.5f, 16.0f, 2.0f, 1.0f), PartPose.offset(0.0f, 16.0f, -14.5f));
        return LayerDefinition.create(mesh, 128, 64);
    }

    @Override
    public void setupAnim(AirplaneEntity entity, float limbSwing, float limbSwingAmount, float ageInTicks,
                          float netHeadYaw, float headPitch) {
        this.propeller.zRot = ageInTicks * 1.6f;
    }

    @Override
    public void renderToBuffer(PoseStack pose, VertexConsumer buffer, int packedLight, int packedOverlay,
                               float red, float green, float blue, float alpha) {
        root.render(pose, buffer, packedLight, packedOverlay, red, green, blue, alpha);
    }
}
