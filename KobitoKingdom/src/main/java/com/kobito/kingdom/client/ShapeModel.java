package com.kobito.kingdom.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import net.minecraft.client.model.Model;
import net.minecraft.client.model.geom.ModelPart;
import net.minecraft.client.renderer.RenderType;

/**
 * 乗り物のモデル。body（そのままの色）と paint（国や車の色をぬる部分）の2つに分かれている。
 */
public class ShapeModel extends Model {
    private final ModelPart body;
    private final ModelPart paint;
    private final ModelPart spin;

    public ShapeModel(ModelPart root) {
        super(RenderType::entityCutoutNoCull);
        this.body = root.getChild("body");
        this.paint = root.getChild("paint");
        this.spin = root.getChild("spin");
    }

    @Override
    public void renderToBuffer(PoseStack pose, VertexConsumer buffer, int light, int overlay,
                               float r, float g, float b, float a) {
        body.render(pose, buffer, light, overlay, r, g, b, a);
    }

    /** 回る部分（プロペラ）を、angle（ラジアン）だけ回して描く */
    public void renderSpin(PoseStack pose, VertexConsumer buffer, int light, int overlay, float angle) {
        spin.getAllParts().forEach(p -> {
            if (p != spin) p.yRot = angle;
        });
        spin.render(pose, buffer, light, overlay, 1f, 1f, 1f, 1f);
    }

    /** 色をぬる部分を、color（0xRRGGBB）で描く */
    public void renderPaint(PoseStack pose, VertexConsumer buffer, int light, int overlay, int color) {
        paint.render(pose, buffer, light, overlay,
                ((color >> 16) & 255) / 255f, ((color >> 8) & 255) / 255f, (color & 255) / 255f, 1f);
    }
}
