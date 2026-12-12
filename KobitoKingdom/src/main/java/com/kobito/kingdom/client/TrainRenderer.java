package com.kobito.kingdom.client;

import com.kobito.kingdom.entity.TrainEntity;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.util.Mth;
import net.minecraft.world.phys.Vec3;

import java.util.Iterator;

/** ミニチュアの電車：先頭車両のうしろに、通ったあとを追いかける客車を2両つなげて描く */
public class TrainRenderer extends VehicleRenderer<TrainEntity> {
    private static final float SCALE = 0.3f;
    /** 先頭車両の中心から、1両目・2両目の客車の中心までの長さ（ブロック） */
    private static final double[] GAPS = {0.86, 1.62};

    public TrainRenderer(EntityRendererProvider.Context ctx) {
        super(ctx, 0.2f, "train_loco", "train_coach");
    }

    @Override
    protected String modelName(TrainEntity e) {
        return "train_loco";
    }

    @Override
    protected int paintColor(TrainEntity e) {
        return e.getColor();
    }

    @Override
    protected float scale(TrainEntity e) {
        return SCALE;
    }

    @Override
    public void render(TrainEntity e, float yaw, float partialTick, PoseStack pose, MultiBufferSource buffers, int light) {
        super.render(e, yaw, partialTick, pose, buffers, light);
        Vec3 here = e.getPosition(partialTick);
        for (double gap : GAPS) {
            Vec3[] at = along(e, here, gap);
            Vec3 p = at[0], dir = at[1];
            float cy = (float) (Mth.atan2(dir.z, dir.x) * (180.0 / Math.PI)) - 90.0f;
            pose.pushPose();
            pose.translate(p.x - here.x, p.y - here.y, p.z - here.z);
            drawModel("train_coach", cy, 0f, SCALE, 0f, e.getColor(), 0f, pose, buffers, light);
            pose.popPose();
        }
    }

    /** 先頭から dist ブロックうしろの場所と、そこでの進む向き */
    private static Vec3[] along(TrainEntity e, Vec3 start, double dist) {
        Vec3 prev = start;
        double left = dist;
        Iterator<Vec3> it = e.trail.iterator();
        while (it.hasNext()) {
            Vec3 p = it.next();
            double seg = p.distanceTo(prev);
            if (seg < 1e-4) continue;
            if (seg >= left) {
                Vec3 dir = prev.subtract(p).normalize();
                return new Vec3[]{prev.add(p.subtract(prev).scale(left / seg)), dir};
            }
            left -= seg;
            prev = p;
        }
        // まだ道をおぼえていないときは、まっすぐうしろ
        float r = e.getYRot() * ((float) Math.PI / 180f);
        Vec3 fwd = new Vec3(-Mth.sin(r), 0, Mth.cos(r));
        return new Vec3[]{prev.subtract(fwd.scale(left)), fwd};
    }
}
