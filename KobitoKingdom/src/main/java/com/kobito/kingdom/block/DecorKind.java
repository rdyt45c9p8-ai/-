package com.kobito.kingdom.block;

import net.minecraft.util.StringRepresentable;

/** ジオラマの飾り（木・街灯など） */
public enum DecorKind implements StringRepresentable {
    TREE("tree", "木"),
    PINE("pine", "松の木"),
    SAKURA("sakura", "桜の木"),
    STREET_LAMP("street_lamp", "街灯"),
    BENCH("bench", "ベンチ"),
    FLOWERBED("flowerbed", "花だん"),
    FOUNTAIN("fountain", "噴水"),
    HEDGE("hedge", "生けがき");

    private final String id;
    public final String label;

    DecorKind(String id, String label) {
        this.id = id;
        this.label = label;
    }

    @Override
    public String getSerializedName() {
        return id;
    }
}
