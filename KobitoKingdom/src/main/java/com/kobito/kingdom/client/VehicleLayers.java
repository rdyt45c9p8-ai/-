package com.kobito.kingdom.client;

import com.kobito.kingdom.KobitoKingdom;
import net.minecraft.client.model.geom.ModelLayerLocation;
import net.minecraft.client.model.geom.PartPose;
import net.minecraft.client.model.geom.builders.CubeDeformation;
import net.minecraft.client.model.geom.builders.CubeListBuilder;
import net.minecraft.client.model.geom.builders.LayerDefinition;
import net.minecraft.client.model.geom.builders.MeshDefinition;
import net.minecraft.client.model.geom.builders.PartDefinition;
import net.minecraft.resources.ResourceLocation;

/** 乗り物のモデル（gen/vehicles.py で自動生成。前が -Z、地面・水面が y=24） */
public final class VehicleLayers {
    private VehicleLayers() {
    }

    public static final ModelLayerLocation AIRLINER = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "airliner"), "main");
    public static final ModelLayerLocation BOMBER = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "bomber"), "main");
    public static final ModelLayerLocation B52 = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "b52"), "main");
    public static final ModelLayerLocation CARGO_SHIP = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "cargo_ship"), "main");
    public static final ModelLayerLocation FISHING_BOAT = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "fishing_boat"), "main");
    public static final ModelLayerLocation WARSHIP = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "warship"), "main");
    public static final ModelLayerLocation CAR_SEDAN = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "car_sedan"), "main");
    public static final ModelLayerLocation CAR_BUS = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "car_bus"), "main");
    public static final ModelLayerLocation CAR_TRUCK = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "car_truck"), "main");
    public static final ModelLayerLocation F16 = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "f16"), "main");
    public static final ModelLayerLocation F22 = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "f22"), "main");
    public static final ModelLayerLocation F35 = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "f35"), "main");
    public static final ModelLayerLocation ABRAMS = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "abrams"), "main");
    public static final ModelLayerLocation HUMVEE = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "humvee"), "main");
    public static final ModelLayerLocation APC = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "apc"), "main");
    public static final ModelLayerLocation TRAIN_LOCO = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "train_loco"), "main");
    public static final ModelLayerLocation TRAIN_COACH = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "train_coach"), "main");
    public static final ModelLayerLocation MISSILE = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "missile"), "main");
    public static final ModelLayerLocation CARRIER = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "carrier"), "main");
    public static final ModelLayerLocation DRONE = new ModelLayerLocation(new ResourceLocation(KobitoKingdom.MODID, "drone"), "main");

    public static LayerDefinition createAirliner() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-4.0f, -4.0f, -22.0f, 8.0f, 8.0f, 44.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(104, 0).addBox(-3.0f, -3.0f, -5.0f, 6.0f, 6.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.5f, -22.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(126, 0).addBox(-2.0f, -2.0f, -2.0f, 4.0f, 4.0f, 2.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 14.0f, -27.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(138, 0).addBox(-3.0f, -3.0f, 0.0f, 6.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 12.5f, 22.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(162, 0).addBox(-2.0f, -2.0f, 0.0f, 4.0f, 3.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 11.5f, 28.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(178, 0).addBox(-26.0f, -1.0f, -5.0f, 26.0f, 2.0f, 10.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-3.0f, 16.0f, 2.0f, 0.0f, 0.32f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(0, 52).addBox(0.0f, -1.0f, -5.0f, 26.0f, 2.0f, 10.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 16.0f, 2.0f, 0.0f, -0.32f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(72, 52).addBox(-2.0f, -2.0f, -5.0f, 4.0f, 4.0f, 9.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-11.0f, 18.5f, -2.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(98, 52).addBox(-2.0f, -2.0f, -5.0f, 4.0f, 4.0f, 9.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(11.0f, 18.5f, -2.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(124, 52).addBox(-0.5f, 0.0f, -1.0f, 1.0f, 2.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-11.0f, 16.5f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(132, 52).addBox(-0.5f, 0.0f, -1.0f, 1.0f, 2.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(11.0f, 16.5f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(140, 52).addBox(-9.0f, -0.5f, -3.0f, 9.0f, 1.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-2.0f, 12.0f, 28.0f, 0.0f, 0.35f, 0.0f));
        body.addOrReplaceChild("c12", CubeListBuilder.create().texOffs(168, 52).addBox(0.0f, -0.5f, -3.0f, 9.0f, 1.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(2.0f, 12.0f, 28.0f, 0.0f, -0.35f, 0.0f));
        body.addOrReplaceChild("c13", CubeListBuilder.create().texOffs(196, 52).addBox(-0.5f, 0.0f, -0.5f, 1.0f, 4.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 17.0f, -18.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c14", CubeListBuilder.create().texOffs(200, 52).addBox(-1.0f, 0.0f, -1.0f, 2.0f, 2.0f, 2.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, -18.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c15", CubeListBuilder.create().texOffs(208, 52).addBox(-0.5f, 0.0f, -0.5f, 1.0f, 4.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-3.0f, 17.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c16", CubeListBuilder.create().texOffs(212, 52).addBox(-0.5f, 0.0f, -0.5f, 1.0f, 4.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 17.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c17", CubeListBuilder.create().texOffs(216, 52).addBox(-1.0f, 0.0f, -1.0f, 2.0f, 2.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-3.0f, 21.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c18", CubeListBuilder.create().texOffs(226, 52).addBox(-1.0f, 0.0f, -1.0f, 2.0f, 2.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 21.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c19", CubeListBuilder.create().texOffs(236, 52).addBox(-0.5f, -12.0f, -6.0f, 1.0f, 12.0f, 8.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 9.5f, 27.0f, -0.4f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c20", CubeListBuilder.create().texOffs(0, 72).addBox(-4.0f, 0.0f, -21.0f, 8.0f, 1.0f, 42.0f, new CubeDeformation(0.12f)), PartPose.offsetAndRotation(0.0f, 14.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c21", CubeListBuilder.create().texOffs(100, 72).addBox(-2.0f, -2.0f, -5.0f, 4.0f, 1.0f, 9.0f, new CubeDeformation(0.1f)), PartPose.offsetAndRotation(-11.0f, 18.5f, -2.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c22", CubeListBuilder.create().texOffs(126, 72).addBox(-2.0f, -2.0f, -5.0f, 4.0f, 1.0f, 9.0f, new CubeDeformation(0.1f)), PartPose.offsetAndRotation(11.0f, 18.5f, -2.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 256, 128);
    }

    public static LayerDefinition createBomber() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-3.5f, -3.5f, -17.0f, 7.0f, 7.0f, 34.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 14.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(82, 0).addBox(-2.5f, -2.5f, -5.0f, 5.0f, 5.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 14.0f, -17.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(102, 0).addBox(-2.0f, -1.5f, -3.0f, 4.0f, 2.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 10.0f, -11.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(122, 0).addBox(-2.5f, -2.5f, 0.0f, 5.0f, 5.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, 17.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(144, 0).addBox(-24.0f, -1.0f, -6.0f, 24.0f, 2.0f, 12.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-3.0f, 15.0f, 2.0f, 0.0f, 0.45f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(0, 41).addBox(0.0f, -1.0f, -6.0f, 24.0f, 2.0f, 12.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 15.0f, 2.0f, 0.0f, -0.45f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(72, 41).addBox(-2.5f, -2.5f, -6.0f, 5.0f, 5.0f, 12.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-6.5f, 17.0f, 3.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(106, 41).addBox(-2.5f, -2.5f, -6.0f, 5.0f, 5.0f, 12.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(6.5f, 17.0f, 3.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(140, 41).addBox(-9.0f, -0.5f, -3.0f, 9.0f, 1.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-2.5f, 12.0f, 20.0f, 0.0f, 0.4f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(170, 41).addBox(0.0f, -0.5f, -3.0f, 9.0f, 1.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(2.5f, 12.0f, 20.0f, 0.0f, -0.4f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(200, 41).addBox(-0.5f, 0.0f, -0.5f, 1.0f, 3.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 17.5f, -12.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(204, 41).addBox(-1.0f, 0.0f, -1.0f, 2.0f, 2.0f, 2.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.5f, -12.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c12", CubeListBuilder.create().texOffs(212, 41).addBox(-0.5f, 0.0f, -0.5f, 1.0f, 3.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-6.5f, 19.5f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c13", CubeListBuilder.create().texOffs(216, 41).addBox(-0.5f, 0.0f, -0.5f, 1.0f, 3.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(6.5f, 19.5f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c14", CubeListBuilder.create().texOffs(220, 41).addBox(-1.0f, 0.0f, -1.0f, 2.0f, 2.0f, 2.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-6.5f, 22.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c15", CubeListBuilder.create().texOffs(228, 41).addBox(-1.0f, 0.0f, -1.0f, 2.0f, 2.0f, 2.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(6.5f, 22.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c16", CubeListBuilder.create().texOffs(236, 41).addBox(-0.5f, -8.0f, -5.0f, 1.0f, 8.0f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 10.5f, 21.0f, -0.45f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c17", CubeListBuilder.create().texOffs(0, 58).addBox(-0.5f, -3.0f, -3.0f, 1.0f, 3.0f, 4.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(0.0f, 10.5f, 21.0f, -0.45f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c18", CubeListBuilder.create().texOffs(10, 58).addBox(-24.0f, -1.0f, -6.0f, 4.0f, 2.0f, 12.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(-3.0f, 15.0f, 2.0f, 0.0f, 0.45f, 0.0f));
        paint.addOrReplaceChild("c19", CubeListBuilder.create().texOffs(42, 58).addBox(20.0f, -1.0f, -6.0f, 4.0f, 2.0f, 12.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(3.0f, 15.0f, 2.0f, 0.0f, -0.45f, 0.0f));
        return LayerDefinition.create(mesh, 256, 128);
    }

    public static LayerDefinition createB52() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-3.5f, -4.0f, -28.0f, 7.0f, 8.0f, 56.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(126, 0).addBox(-3.0f, -3.5f, -6.0f, 6.0f, 7.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, -28.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(150, 0).addBox(-2.0f, -2.5f, -2.0f, 4.0f, 5.0f, 2.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.5f, -34.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(162, 0).addBox(-2.5f, -3.0f, 0.0f, 5.0f, 6.0f, 8.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 12.0f, 28.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(0, 64).addBox(-46.0f, -1.0f, -8.0f, 46.0f, 2.0f, 16.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-3.0f, 9.5f, 0.0f, 0.0f, 0.33f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(124, 64).addBox(0.0f, -1.0f, -8.0f, 46.0f, 2.0f, 16.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 9.5f, 0.0f, 0.0f, -0.33f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(0, 82).addBox(-3.0f, -1.5f, -6.0f, 6.0f, 3.0f, 11.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-14.5f, 15.0f, 4.5f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(34, 82).addBox(-0.5f, 0.0f, -1.0f, 1.0f, 3.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-14.5f, 10.5f, 4.5f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(44, 82).addBox(-3.0f, -1.5f, -6.0f, 6.0f, 3.0f, 11.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(14.5f, 15.0f, 4.5f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(78, 82).addBox(-0.5f, 0.0f, -1.0f, 1.0f, 3.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(14.5f, 10.5f, 4.5f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(88, 82).addBox(-3.0f, -1.5f, -6.0f, 6.0f, 3.0f, 11.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-27.5f, 15.0f, 9.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(122, 82).addBox(-0.5f, 0.0f, -1.0f, 1.0f, 3.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-27.5f, 10.5f, 9.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c12", CubeListBuilder.create().texOffs(132, 82).addBox(-3.0f, -1.5f, -6.0f, 6.0f, 3.0f, 11.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(27.5f, 15.0f, 9.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c13", CubeListBuilder.create().texOffs(166, 82).addBox(-0.5f, 0.0f, -1.0f, 1.0f, 3.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(27.5f, 10.5f, 9.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c14", CubeListBuilder.create().texOffs(176, 82).addBox(-13.0f, -0.5f, -3.0f, 13.0f, 1.0f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-2.0f, 11.0f, 33.0f, 0.0f, 0.3f, 0.0f));
        body.addOrReplaceChild("c15", CubeListBuilder.create().texOffs(216, 82).addBox(0.0f, -0.5f, -3.0f, 13.0f, 1.0f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(2.0f, 11.0f, 33.0f, 0.0f, -0.3f, 0.0f));
        body.addOrReplaceChild("c16", CubeListBuilder.create().texOffs(0, 96).addBox(-2.0f, 0.0f, -1.0f, 4.0f, 5.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 17.0f, -15.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c17", CubeListBuilder.create().texOffs(14, 96).addBox(-2.0f, 0.0f, -1.0f, 4.0f, 5.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 17.0f, 10.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c18", CubeListBuilder.create().texOffs(28, 96).addBox(-0.5f, -14.0f, -7.0f, 1.0f, 14.0f, 10.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 9.0f, 29.0f, -0.3f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c19", CubeListBuilder.create().texOffs(50, 96).addBox(-0.5f, -4.0f, -4.0f, 1.0f, 4.0f, 5.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(0.0f, 9.0f, 29.0f, -0.3f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c20", CubeListBuilder.create().texOffs(62, 96).addBox(-3.5f, -4.0f, -2.0f, 7.0f, 8.0f, 3.0f, new CubeDeformation(0.1f)), PartPose.offsetAndRotation(0.0f, 13.0f, -14.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 256, 256);
    }

    public static LayerDefinition createCargoShip() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-6.0f, -5.0f, -14.0f, 12.0f, 5.0f, 30.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 25.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(84, 0).addBox(-5.0f, -5.0f, -5.0f, 10.0f, 5.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 25.0f, -14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(0, 35).addBox(-3.0f, -5.0f, -3.0f, 6.0f, 5.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 25.0f, -19.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(18, 35).addBox(-5.0f, -7.0f, -3.0f, 10.0f, 7.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, 11.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(50, 35).addBox(-6.0f, -1.0f, -3.0f, 12.0f, 1.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, 10.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(82, 35).addBox(-5.0f, -4.0f, -3.0f, 10.0f, 4.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, -10.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(0, 48).addBox(-5.0f, -4.0f, -3.0f, 10.0f, 4.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, -3.5f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(32, 48).addBox(-5.0f, -4.0f, -3.0f, 10.0f, 4.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, 3.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(64, 48).addBox(-5.0f, -3.0f, -3.0f, 10.0f, 3.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 16.0f, -6.75f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(96, 48).addBox(-1.5f, -5.0f, -1.5f, 3.0f, 5.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, 14.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(0, 58).addBox(-6.0f, -1.0f, -14.0f, 12.0f, 1.0f, 30.0f, new CubeDeformation(0.08f)), PartPose.offsetAndRotation(0.0f, 21.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 128, 128);
    }

    public static LayerDefinition createFishingBoat() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-4.0f, -4.0f, -9.0f, 8.0f, 4.0f, 20.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 25.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(56, 0).addBox(-3.0f, -4.0f, -3.0f, 6.0f, 4.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 25.0f, -9.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(74, 0).addBox(-1.5f, -4.0f, -2.0f, 3.0f, 4.0f, 2.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 25.0f, -12.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(84, 0).addBox(-3.0f, -5.0f, -3.0f, 6.0f, 5.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(0, 24).addBox(-3.5f, -1.0f, -3.5f, 7.0f, 1.0f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 16.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(28, 24).addBox(-0.5f, -12.0f, -0.5f, 1.0f, 12.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, -4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(32, 24).addBox(-4.0f, -0.5f, -0.5f, 8.0f, 1.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 12.0f, -4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(50, 24).addBox(-2.0f, -1.0f, -2.0f, 4.0f, 1.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, -6.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(66, 24).addBox(0.0f, 0.0f, -0.5f, 3.0f, 2.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.5f, 9.0f, -4.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(0, 37).addBox(-4.0f, -1.0f, -9.0f, 8.0f, 1.0f, 20.0f, new CubeDeformation(0.08f)), PartPose.offsetAndRotation(0.0f, 22.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 128, 64);
    }

    public static LayerDefinition createWarship() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-5.0f, -5.0f, -17.0f, 10.0f, 5.0f, 34.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 25.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(88, 0).addBox(-4.0f, -5.0f, -5.0f, 8.0f, 5.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 25.0f, -17.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(114, 0).addBox(-2.0f, -5.0f, -3.0f, 4.0f, 5.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 25.0f, -22.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(0, 39).addBox(-3.5f, -5.0f, -5.0f, 7.0f, 5.0f, 10.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, 2.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(34, 39).addBox(-3.0f, -3.0f, -2.0f, 6.0f, 3.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 15.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(54, 39).addBox(-0.5f, -10.0f, -0.5f, 1.0f, 10.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 12.0f, 1.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(58, 39).addBox(-3.0f, -0.5f, -0.5f, 6.0f, 1.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 6.0f, 1.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(72, 39).addBox(-2.0f, -4.0f, -2.0f, 4.0f, 4.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 15.0f, 6.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(88, 39).addBox(-2.5f, -2.0f, -2.5f, 5.0f, 2.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, -11.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(108, 39).addBox(-1.5f, -0.5f, -7.0f, 1.0f, 1.0f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 19.0f, -13.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(0, 54).addBox(0.5f, -0.5f, -7.0f, 1.0f, 1.0f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 19.0f, -13.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(16, 54).addBox(-2.5f, -2.0f, -2.5f, 5.0f, 2.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, 13.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c12", CubeListBuilder.create().texOffs(36, 54).addBox(-1.5f, -0.5f, 0.0f, 1.0f, 1.0f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 19.0f, 15.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c13", CubeListBuilder.create().texOffs(52, 54).addBox(0.5f, -0.5f, 0.0f, 1.0f, 1.0f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 19.0f, 15.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c14", CubeListBuilder.create().texOffs(68, 54).addBox(0.0f, 0.0f, -0.5f, 4.0f, 3.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.5f, 2.0f, 1.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c15", CubeListBuilder.create().texOffs(0, 62).addBox(-5.0f, -1.0f, -17.0f, 10.0f, 1.0f, 34.0f, new CubeDeformation(0.08f)), PartPose.offsetAndRotation(0.0f, 21.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 128, 128);
    }

    public static LayerDefinition createCarSedan() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        paint.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-7.0f, -5.0f, -13.0f, 14.0f, 5.0f, 26.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(80, 0).addBox(-6.0f, -5.0f, -6.0f, 12.0f, 5.0f, 12.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 16.0f, 1.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(0, 31).addBox(-6.0f, -1.0f, -6.0f, 12.0f, 1.0f, 12.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 11.0f, 1.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(48, 31).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, -8.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(66, 31).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, -8.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(84, 31).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, 8.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(102, 31).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, 8.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(120, 31).addBox(-6.0f, 0.0f, 0.0f, 3.0f, 2.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 17.0f, -14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(0, 44).addBox(3.0f, 0.0f, 0.0f, 3.0f, 2.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 17.0f, -14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(8, 44).addBox(-6.0f, 0.0f, 0.0f, 3.0f, 2.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 17.0f, 13.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(16, 44).addBox(3.0f, 0.0f, 0.0f, 3.0f, 2.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 17.0f, 13.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(24, 44).addBox(-7.0f, 0.0f, 0.0f, 14.0f, 1.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, -14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c12", CubeListBuilder.create().texOffs(54, 44).addBox(-7.0f, 0.0f, 0.0f, 14.0f, 1.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, 13.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 128, 64);
    }

    public static LayerDefinition createCarBus() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-7.0f, -15.0f, -22.0f, 14.0f, 15.0f, 44.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(116, 0).addBox(-7.0f, -4.0f, -22.0f, 14.0f, 4.0f, 44.0f, new CubeDeformation(0.1f)), PartPose.offsetAndRotation(0.0f, 21.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(0, 59).addBox(-7.0f, -1.0f, -22.0f, 14.0f, 1.0f, 44.0f, new CubeDeformation(0.1f)), PartPose.offsetAndRotation(0.0f, 7.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(116, 59).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, -14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(134, 59).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, -14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(152, 59).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, 14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(170, 59).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, 14.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 256, 128);
    }

    public static LayerDefinition createCarTruck() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        paint.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-7.0f, -12.0f, -4.0f, 14.0f, 12.0f, 8.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, -15.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(44, 0).addBox(-6.0f, -5.0f, 0.0f, 12.0f, 5.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 14.0f, -19.4f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(70, 0).addBox(-7.0f, -14.0f, -11.0f, 14.0f, 14.0f, 24.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, 3.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(146, 0).addBox(-6.0f, -2.0f, -20.0f, 12.0f, 2.0f, 40.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 22.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(0, 42).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, -14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(18, 42).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, -14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(36, 42).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(54, 42).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(72, 42).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, 11.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(90, 42).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, 11.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(108, 42).addBox(-6.0f, 0.0f, 0.0f, 3.0f, 2.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 17.0f, -19.4f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(116, 42).addBox(3.0f, 0.0f, 0.0f, 3.0f, 2.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 17.0f, -19.4f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 256, 128);
    }

    public static LayerDefinition createF16() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-2.0f, -2.5f, -14.0f, 4.0f, 4.0f, 26.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(60, 0).addBox(-1.5f, -2.0f, -5.0f, 3.0f, 3.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.5f, -14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(76, 0).addBox(-0.75f, -1.0f, -3.0f, 1.5f, 1.5f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.5f, -19.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(86, 0).addBox(-1.5f, -2.0f, -3.0f, 3.0f, 2.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 11.0f, -10.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(104, 0).addBox(-2.0f, -2.0f, -4.0f, 4.0f, 2.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 16.0f, -6.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(0, 30).addBox(-12.0f, -0.5f, -4.0f, 12.0f, 1.0f, 9.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-2.0f, 13.0f, 1.0f, 0.0f, 0.6f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(42, 30).addBox(0.0f, -0.5f, -4.0f, 12.0f, 1.0f, 9.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(2.0f, 13.0f, 1.0f, 0.0f, -0.6f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(84, 30).addBox(-6.0f, -0.5f, -2.0f, 6.0f, 1.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-1.5f, 13.0f, 12.0f, 0.0f, 0.5f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(106, 30).addBox(0.0f, -0.5f, -2.0f, 6.0f, 1.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(1.5f, 13.0f, 12.0f, 0.0f, -0.5f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(0, 40).addBox(-0.5f, -1.0f, -1.0f, 1.0f, 2.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-12.0f, 13.0f, 2.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(8, 40).addBox(-0.5f, -1.0f, -1.0f, 1.0f, 2.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(12.0f, 13.0f, 2.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(16, 40).addBox(-1.5f, -1.5f, 0.0f, 3.0f, 3.0f, 2.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, 12.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c12", CubeListBuilder.create().texOffs(26, 40).addBox(-0.5f, -6.0f, -4.0f, 1.0f, 6.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 10.5f, 9.0f, -0.35f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c13", CubeListBuilder.create().texOffs(38, 40).addBox(-0.5f, -2.5f, -3.0f, 1.0f, 2.0f, 3.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(0.0f, 10.5f, 9.0f, -0.35f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 128, 128);
    }

    public static LayerDefinition createF22() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-3.0f, -2.0f, -14.0f, 6.0f, 3.0f, 27.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(66, 0).addBox(-2.0f, -1.5f, -5.0f, 4.0f, 2.5f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, -14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(84, 0).addBox(-1.0f, -1.0f, -3.0f, 2.0f, 1.5f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.2f, -19.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(94, 0).addBox(-1.5f, -2.0f, -3.0f, 3.0f, 2.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 11.0f, -11.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(0, 30).addBox(-2.5f, -2.0f, -3.0f, 2.5f, 3.0f, 8.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-3.0f, 13.0f, -6.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(22, 30).addBox(0.0f, -2.0f, -3.0f, 2.5f, 3.0f, 8.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 13.0f, -6.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(44, 30).addBox(-13.0f, -0.5f, -4.0f, 13.0f, 1.0f, 10.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-3.0f, 13.0f, 3.0f, 0.0f, 0.7f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(0, 41).addBox(0.0f, -0.5f, -4.0f, 13.0f, 1.0f, 10.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 13.0f, 3.0f, 0.0f, -0.7f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(46, 41).addBox(-6.0f, -0.5f, -2.0f, 6.0f, 1.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-2.5f, 13.0f, 12.0f, 0.0f, 0.6f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(68, 41).addBox(0.0f, -0.5f, -2.0f, 6.0f, 1.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(2.5f, 13.0f, 12.0f, 0.0f, -0.6f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(90, 41).addBox(-1.0f, -1.0f, 0.0f, 2.0f, 2.0f, 2.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-1.2f, 12.5f, 13.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(98, 41).addBox(-1.0f, -1.0f, 0.0f, 2.0f, 2.0f, 2.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(1.2f, 12.5f, 13.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c12", CubeListBuilder.create().texOffs(106, 41).addBox(-0.5f, -5.0f, -3.0f, 1.0f, 5.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-3.0f, 11.0f, 9.0f, -0.3f, 0.0f, -0.45f));
        body.addOrReplaceChild("c13", CubeListBuilder.create().texOffs(116, 41).addBox(-0.5f, -5.0f, -3.0f, 1.0f, 5.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 11.0f, 9.0f, -0.3f, 0.0f, 0.45f));
        paint.addOrReplaceChild("c14", CubeListBuilder.create().texOffs(0, 52).addBox(-0.5f, -2.0f, -2.0f, 1.0f, 2.0f, 2.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(-3.0f, 11.0f, 9.0f, -0.3f, 0.0f, -0.45f));
        paint.addOrReplaceChild("c15", CubeListBuilder.create().texOffs(6, 52).addBox(-0.5f, -2.0f, -2.0f, 1.0f, 2.0f, 2.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(3.0f, 11.0f, 9.0f, -0.3f, 0.0f, 0.45f));
        return LayerDefinition.create(mesh, 128, 128);
    }

    public static LayerDefinition createF35() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-3.0f, -2.5f, -13.0f, 6.0f, 4.0f, 25.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(62, 0).addBox(-2.0f, -2.0f, -5.0f, 4.0f, 3.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.5f, -13.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(80, 0).addBox(-1.0f, -1.0f, -3.0f, 2.0f, 1.5f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.5f, -18.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(90, 0).addBox(-1.5f, -2.5f, -3.0f, 3.0f, 2.5f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 11.0f, -10.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(0, 29).addBox(-2.5f, -2.0f, -3.0f, 2.5f, 3.0f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-3.0f, 13.5f, -5.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(20, 29).addBox(0.0f, -2.0f, -3.0f, 2.5f, 3.0f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 13.5f, -5.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(40, 29).addBox(-11.0f, -0.5f, -4.0f, 11.0f, 1.0f, 10.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-3.0f, 13.0f, 2.0f, 0.0f, 0.55f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(82, 29).addBox(0.0f, -0.5f, -4.0f, 11.0f, 1.0f, 10.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 13.0f, 2.0f, 0.0f, -0.55f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(0, 40).addBox(-5.0f, -0.5f, -2.0f, 5.0f, 1.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-2.5f, 13.0f, 10.5f, 0.0f, 0.5f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(20, 40).addBox(0.0f, -0.5f, -2.0f, 5.0f, 1.0f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(2.5f, 13.0f, 10.5f, 0.0f, -0.5f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(40, 40).addBox(-1.5f, -1.5f, 0.0f, 3.0f, 3.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 13.0f, 12.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(52, 40).addBox(-0.5f, -4.5f, -3.0f, 1.0f, 4.5f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-2.5f, 11.0f, 8.5f, -0.3f, 0.0f, -0.4f));
        body.addOrReplaceChild("c12", CubeListBuilder.create().texOffs(62, 40).addBox(-0.5f, -4.5f, -3.0f, 1.0f, 4.5f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(2.5f, 11.0f, 8.5f, -0.3f, 0.0f, 0.4f));
        paint.addOrReplaceChild("c13", CubeListBuilder.create().texOffs(72, 40).addBox(-0.5f, -2.0f, -2.0f, 1.0f, 2.0f, 2.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(-2.5f, 11.0f, 8.5f, -0.3f, 0.0f, -0.4f));
        paint.addOrReplaceChild("c14", CubeListBuilder.create().texOffs(78, 40).addBox(-0.5f, -2.0f, -2.0f, 1.0f, 2.0f, 2.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(2.5f, 11.0f, 8.5f, -0.3f, 0.0f, 0.4f));
        return LayerDefinition.create(mesh, 128, 128);
    }

    public static LayerDefinition createAbrams() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-3.0f, -5.0f, 0.0f, 3.0f, 5.0f, 32.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-5.0f, 24.0f, -16.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(70, 0).addBox(0.0f, -5.0f, 0.0f, 3.0f, 5.0f, 32.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(5.0f, 24.0f, -16.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(140, 0).addBox(-7.0f, -4.0f, -16.0f, 14.0f, 4.0f, 32.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(0, 37).addBox(-7.0f, -2.0f, -4.0f, 14.0f, 2.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, -16.0f, 0.5f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(36, 37).addBox(-6.0f, -4.0f, -8.0f, 12.0f, 4.0f, 15.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 16.0f, 2.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(90, 37).addBox(-2.5f, -2.0f, -2.0f, 5.0f, 2.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 16.0f, -7.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(108, 37).addBox(-0.8f, -0.8f, -20.0f, 1.6f, 1.6f, 20.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 14.0f, -8.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(152, 37).addBox(-1.2f, -1.2f, -2.0f, 2.4f, 2.4f, 2.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 14.2f, -27.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(162, 37).addBox(-1.5f, -2.0f, -1.5f, 3.0f, 2.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 12.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(174, 37).addBox(-0.3f, -0.3f, -4.0f, 0.6f, 0.6f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(3.0f, 11.0f, 3.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(184, 37).addBox(-0.2f, -6.0f, -0.2f, 0.4f, 6.0f, 0.4f, CubeDeformation.NONE), PartPose.offsetAndRotation(-4.0f, 12.0f, 8.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(188, 37).addBox(-6.0f, -1.0f, -4.0f, 4.0f, 1.0f, 4.0f, new CubeDeformation(0.05f)), PartPose.offsetAndRotation(0.0f, 12.05f, 6.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 256, 128);
    }

    public static LayerDefinition createHumvee() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-7.0f, -5.0f, -14.0f, 14.0f, 5.0f, 28.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(84, 0).addBox(-7.0f, -2.0f, -4.0f, 14.0f, 2.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 15.0f, -12.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(124, 0).addBox(-6.0f, -6.0f, -6.0f, 12.0f, 6.0f, 14.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 15.0f, 3.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(176, 0).addBox(-2.0f, -2.0f, -2.0f, 4.0f, 2.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 9.0f, 3.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(192, 0).addBox(-0.4f, -0.4f, -6.0f, 0.8f, 0.8f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 8.0f, 1.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(206, 0).addBox(-6.0f, -1.0f, 0.0f, 12.0f, 2.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 18.0f, -14.5f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(232, 0).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, -9.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(0, 33).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, -9.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(18, 33).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, 9.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(36, 33).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, 9.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(54, 33).addBox(-3.0f, -1.0f, -2.0f, 6.0f, 1.0f, 3.0f, new CubeDeformation(0.04f)), PartPose.offsetAndRotation(0.0f, 13.05f, -12.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 256, 128);
    }

    public static LayerDefinition createApc() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-7.0f, -8.0f, -17.0f, 14.0f, 8.0f, 34.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(96, 0).addBox(-7.0f, -3.0f, -6.0f, 14.0f, 3.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 14.0f, -14.0f, 0.6f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(136, 0).addBox(-3.5f, -3.0f, -3.5f, 7.0f, 3.0f, 7.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 12.0f, 2.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(164, 0).addBox(-0.6f, -0.6f, -9.0f, 1.2f, 1.2f, 9.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 10.5f, -1.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(186, 0).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, -12.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(204, 0).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, -12.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(222, 0).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, -4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(0, 42).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, -4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(18, 42).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(36, 42).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, 4.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(54, 42).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-7.0f, 21.0f, 12.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(72, 42).addBox(-1.5f, -3.0f, -3.0f, 3.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(7.0f, 21.0f, 12.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c12", CubeListBuilder.create().texOffs(90, 42).addBox(-2.0f, -1.0f, -2.0f, 4.0f, 1.0f, 4.0f, new CubeDeformation(0.04f)), PartPose.offsetAndRotation(0.0f, 12.05f, 11.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 256, 128);
    }

    public static LayerDefinition createTrainLoco() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-8.0f, -12.0f, -12.0f, 16.0f, 12.0f, 34.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(100, 0).addBox(-8.0f, -9.0f, -6.0f, 16.0f, 9.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, -12.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(144, 0).addBox(-7.0f, -6.0f, -6.0f, 14.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, -18.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(184, 0).addBox(-5.0f, -4.0f, -4.0f, 10.0f, 4.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, -24.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(212, 0).addBox(-2.0f, 0.0f, 0.0f, 4.0f, 1.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 18.0f, -28.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(0, 46).addBox(-8.0f, -2.0f, -12.0f, 16.0f, 2.0f, 34.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(0.0f, 15.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(100, 46).addBox(-7.0f, -2.0f, -6.0f, 14.0f, 2.0f, 6.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(0.0f, 17.0f, -18.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(140, 46).addBox(-7.0f, -1.0f, -12.0f, 14.0f, 1.0f, 34.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 9.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(236, 46).addBox(-0.5f, -3.0f, -0.5f, 1.0f, 3.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 8.0f, 8.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(240, 46).addBox(-3.0f, -0.5f, -0.5f, 6.0f, 1.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 5.0f, 8.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(0, 82).addBox(-6.0f, -3.0f, -4.0f, 12.0f, 3.0f, 8.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 24.0f, -6.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(40, 82).addBox(-6.0f, -3.0f, -4.0f, 12.0f, 3.0f, 8.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 24.0f, 14.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 256, 128);
    }

    public static LayerDefinition createTrainCoach() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-8.0f, -12.0f, -19.0f, 16.0f, 12.0f, 38.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(108, 0).addBox(-8.0f, -2.0f, -19.0f, 16.0f, 2.0f, 38.0f, new CubeDeformation(0.06f)), PartPose.offsetAndRotation(0.0f, 15.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(0, 50).addBox(-7.0f, -1.0f, -19.0f, 14.0f, 1.0f, 38.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 9.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(104, 50).addBox(-6.0f, -3.0f, -4.0f, 12.0f, 3.0f, 8.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 24.0f, -12.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(144, 50).addBox(-6.0f, -3.0f, -4.0f, 12.0f, 3.0f, 8.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 24.0f, 12.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 256, 128);
    }

    public static LayerDefinition createMissile() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-1.5f, -1.5f, -10.0f, 3.0f, 3.0f, 20.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 24.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(46, 0).addBox(-1.0f, -1.0f, -3.0f, 2.0f, 2.0f, 3.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 24.0f, -10.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(0, 23).addBox(-0.5f, -3.5f, -3.0f, 1.0f, 7.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 24.0f, 7.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(10, 23).addBox(-3.5f, -0.5f, -3.0f, 7.0f, 1.0f, 4.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 24.0f, 7.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(32, 23).addBox(-1.0f, -1.0f, 0.0f, 2.0f, 2.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 24.0f, 10.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 64, 64);
    }

    public static LayerDefinition createCarrier() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-8.0f, -6.0f, -26.0f, 16.0f, 6.0f, 52.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 25.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(136, 0).addBox(-6.0f, -6.0f, -6.0f, 12.0f, 6.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 25.0f, -26.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(0, 58).addBox(-11.0f, -1.0f, -30.0f, 22.0f, 1.0f, 58.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(160, 58).addBox(-10.0f, -1.0f, -10.0f, 8.0f, 1.0f, 14.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, -14.0f, 0.0f, 0.35f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(204, 58).addBox(-2.0f, -7.0f, -6.0f, 4.0f, 7.0f, 12.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 19.0f, 6.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(236, 58).addBox(-0.5f, -4.0f, -0.5f, 1.0f, 4.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(8.0f, 12.0f, 6.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(240, 58).addBox(-1.5f, -0.6f, -2.5f, 3.0f, 0.6f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-4.0f, 19.0f, -18.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(0, 117).addBox(-3.0f, -0.3f, -0.5f, 6.0f, 0.6f, 1.5f, CubeDeformation.NONE), PartPose.offsetAndRotation(-4.0f, 19.0f, -18.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(16, 117).addBox(-1.5f, -0.6f, -2.5f, 3.0f, 0.6f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(2.0f, 19.0f, -8.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(32, 117).addBox(-3.0f, -0.3f, -0.5f, 6.0f, 0.6f, 1.5f, CubeDeformation.NONE), PartPose.offsetAndRotation(2.0f, 19.0f, -8.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(48, 117).addBox(-1.5f, -0.6f, -2.5f, 3.0f, 0.6f, 5.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-5.0f, 19.0f, 14.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(64, 117).addBox(-3.0f, -0.3f, -0.5f, 6.0f, 0.6f, 1.5f, CubeDeformation.NONE), PartPose.offsetAndRotation(-5.0f, 19.0f, 14.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c12", CubeListBuilder.create().texOffs(80, 117).addBox(-2.0f, -2.0f, -6.0f, 4.0f, 2.0f, 12.0f, new CubeDeformation(0.05f)), PartPose.offsetAndRotation(8.0f, 14.0f, 6.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c13", CubeListBuilder.create().texOffs(112, 117).addBox(-8.0f, -1.0f, -26.0f, 16.0f, 1.0f, 52.0f, new CubeDeformation(0.08f)), PartPose.offsetAndRotation(0.0f, 21.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 256, 256);
    }

    public static LayerDefinition createDrone() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
        PartDefinition body = root.addOrReplaceChild("body", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition paint = root.addOrReplaceChild("paint", CubeListBuilder.create(), PartPose.ZERO);
        PartDefinition spin = root.addOrReplaceChild("spin", CubeListBuilder.create(), PartPose.ZERO);
        body.addOrReplaceChild("c0", CubeListBuilder.create().texOffs(0, 0).addBox(-3.0f, -2.0f, -3.0f, 6.0f, 2.0f, 6.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c1", CubeListBuilder.create().texOffs(24, 0).addBox(-8.0f, -0.5f, -0.5f, 16.0f, 1.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, 0.0f, 0.0f, 0.785f, 0.0f));
        body.addOrReplaceChild("c2", CubeListBuilder.create().texOffs(0, 8).addBox(-8.0f, -0.5f, -0.5f, 16.0f, 1.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 20.0f, 0.0f, 0.0f, -0.785f, 0.0f));
        body.addOrReplaceChild("c3", CubeListBuilder.create().texOffs(34, 8).addBox(-0.8f, -1.4f, -0.8f, 1.6f, 1.4f, 1.6f, CubeDeformation.NONE), PartPose.offsetAndRotation(-5.6f, 20.0f, -5.6f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c4", CubeListBuilder.create().texOffs(42, 8).addBox(-0.8f, -1.4f, -0.8f, 1.6f, 1.4f, 1.6f, CubeDeformation.NONE), PartPose.offsetAndRotation(-5.6f, 20.0f, 5.6f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c5", CubeListBuilder.create().texOffs(50, 8).addBox(-0.8f, -1.4f, -0.8f, 1.6f, 1.4f, 1.6f, CubeDeformation.NONE), PartPose.offsetAndRotation(5.6f, 20.0f, -5.6f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c6", CubeListBuilder.create().texOffs(0, 12).addBox(-0.8f, -1.4f, -0.8f, 1.6f, 1.4f, 1.6f, CubeDeformation.NONE), PartPose.offsetAndRotation(5.6f, 20.0f, 5.6f, 0.0f, 0.0f, 0.0f));
        spin.addOrReplaceChild("c7", CubeListBuilder.create().texOffs(8, 12).addBox(-3.0f, -0.2f, -0.5f, 6.0f, 0.4f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-5.6f, 18.4f, -5.6f, 0.0f, 0.0f, 0.0f));
        spin.addOrReplaceChild("c8", CubeListBuilder.create().texOffs(22, 12).addBox(-3.0f, -0.2f, -0.5f, 6.0f, 0.4f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(-5.6f, 18.4f, 5.6f, 0.0f, 0.0f, 0.0f));
        spin.addOrReplaceChild("c9", CubeListBuilder.create().texOffs(36, 12).addBox(-3.0f, -0.2f, -0.5f, 6.0f, 0.4f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(5.6f, 18.4f, -5.6f, 0.0f, 0.0f, 0.0f));
        spin.addOrReplaceChild("c10", CubeListBuilder.create().texOffs(50, 12).addBox(-3.0f, -0.2f, -0.5f, 6.0f, 0.4f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(5.6f, 18.4f, 5.6f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c11", CubeListBuilder.create().texOffs(0, 16).addBox(-1.2f, -1.2f, -1.2f, 2.4f, 2.4f, 2.4f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 22.4f, -1.5f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c12", CubeListBuilder.create().texOffs(12, 16).addBox(-2.5f, 0.0f, -0.5f, 1.0f, 3.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, -2.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c13", CubeListBuilder.create().texOffs(16, 16).addBox(1.5f, 0.0f, -0.5f, 1.0f, 3.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, -2.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c14", CubeListBuilder.create().texOffs(20, 16).addBox(-2.5f, 0.0f, -0.5f, 1.0f, 3.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, 2.0f, 0.0f, 0.0f, 0.0f));
        body.addOrReplaceChild("c15", CubeListBuilder.create().texOffs(24, 16).addBox(1.5f, 0.0f, -0.5f, 1.0f, 3.0f, 1.0f, CubeDeformation.NONE), PartPose.offsetAndRotation(0.0f, 21.0f, 2.0f, 0.0f, 0.0f, 0.0f));
        paint.addOrReplaceChild("c16", CubeListBuilder.create().texOffs(28, 16).addBox(-2.0f, -0.6f, -2.0f, 4.0f, 0.6f, 4.0f, new CubeDeformation(0.02f)), PartPose.offsetAndRotation(0.0f, 19.0f, 0.0f, 0.0f, 0.0f, 0.0f));
        return LayerDefinition.create(mesh, 64, 64);
    }

}
