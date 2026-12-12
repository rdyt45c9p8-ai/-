package com.kobito.kingdom.block;

import net.minecraft.util.StringRepresentable;

/** 城壁のパーツ */
public enum WallPart implements StringRepresentable {
    WALL_X("wall_x"), WALL_Z("wall_z"), TOWER("tower"), GATE_X("gate_x"), GATE_Z("gate_z");

    private final String id;

    WallPart(String id) {
        this.id = id;
    }

    public boolean isGate() {
        return this == GATE_X || this == GATE_Z;
    }

    @Override
    public String getSerializedName() {
        return id;
    }
}
