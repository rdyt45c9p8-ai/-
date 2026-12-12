package com.kobito.kingdom.client;

import com.kobito.kingdom.entity.ShipEntity;
import net.minecraft.client.renderer.entity.EntityRendererProvider;

/** 船：貨物船・漁船・軍艦（マイクラのボートとはちがう見た目） */
public class ShipRenderer extends VehicleRenderer<ShipEntity> {
    public ShipRenderer(EntityRendererProvider.Context ctx) {
        super(ctx, 0.6f, "cargo_ship", "fishing_boat", "warship", "carrier");
    }

    @Override
    protected String modelName(ShipEntity e) {
        return e.lookName();
    }

    @Override
    protected int paintColor(ShipEntity e) {
        return e.getColor();
    }

    @Override
    protected float scale(ShipEntity e) {
        return 0.75f;
    }

    @Override
    protected float yOffset(ShipEntity e) {
        return 0.25f; // 船の底を少し水にしずめる
    }
}
