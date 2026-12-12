package com.kobito.kingdom.block;

import net.minecraft.util.StringRepresentable;

/** ミニチュアの家の種類（ジオラマのような小さな建物） */
public enum MiniKind implements StringRepresentable {
    /** 一軒家：1ブロック */
    SMALL_HOUSE("small_house", "一軒家", "🏠", 1, 2, 20),
    /** 2階建ての戸建て：2ブロック */
    TWO_STORY("two_story", "戸建て", "🏡", 2, 3, 30),
    /** マンション：2ブロック */
    APARTMENT("apartment", "マンション", "🏬", 2, 5, 40),
    /** ビル：3ブロック */
    OFFICE("office", "ビル", "🏢", 3, 4, 45),
    /** タワーマンション：4ブロック */
    TOWER_MANSION("tower_mansion", "タワマン", "🏙", 4, 8, 60);

    private final String id;
    public final String label;
    public final String icon;
    /** 高さ（ブロック） */
    public final int height;
    /** 住める国民の数 */
    public final int capacity;
    /** 建てるのにかかるお金 */
    public final int cost;

    MiniKind(String id, String label, String icon, int height, int capacity, int cost) {
        this.id = id;
        this.label = label;
        this.icon = icon;
        this.height = height;
        this.capacity = capacity;
        this.cost = cost;
    }

    @Override
    public String getSerializedName() {
        return id;
    }

    public static MiniKind byId(int i) {
        MiniKind[] v = values();
        return v[Math.max(0, Math.min(v.length - 1, i))];
    }

    @org.jetbrains.annotations.Nullable
    public static MiniKind parse(String name) {
        for (MiniKind k : values()) if (k.id.equalsIgnoreCase(name)) return k;
        return null;
    }
}
