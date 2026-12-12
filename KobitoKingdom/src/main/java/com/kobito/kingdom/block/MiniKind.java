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
    TOWER_MANSION("tower_mansion", "タワマン", "🏙", 4, 8, 60),
    /** 市場：屋台がならぶ（1ブロック） */
    MARKET("market", "市場", "🛒", 1, 0, 40),
    /** 見張り塔：石の塔（3ブロック） */
    WATCH_TOWER("watch_tower", "見張り塔", "🗼", 3, 0, 35),
    /** 学校：時計台のある校舎（2ブロック） */
    SCHOOL("school", "学校", "🏫", 2, 0, 50),
    /** 病院：赤十字とヘリポート（2ブロック） */
    HOSPITAL("hospital", "病院", "🏥", 2, 0, 45),
    /** お城：石垣の上の天守（3ブロック） */
    CASTLE("castle", "お城", "🏯", 3, 0, 80),
    /** 公園：噴水・木・ベンチ（1ブロック） */
    PARK("park", "公園", "🌳", 1, 0, 25),
    /** 駅：線路とホームと駅舎（1ブロック） */
    STATION("station", "駅", "🚉", 1, 0, 40),
    /** 工場：のこぎり屋根と紅白のえんとつ（2ブロック） */
    FACTORY("factory", "工場", "🏭", 2, 0, 50);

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

    /** 住むための家か（市場・学校などはfalse） */
    public boolean isHome() {
        return ordinal() <= TOWER_MANSION.ordinal();
    }

    /** 国が建てる建物の種類 */
    public com.kobito.kingdom.nation.BuildingType buildingType() {
        return switch (this) {
            case MARKET -> com.kobito.kingdom.nation.BuildingType.MARKET;
            case WATCH_TOWER -> com.kobito.kingdom.nation.BuildingType.TOWER;
            case SCHOOL -> com.kobito.kingdom.nation.BuildingType.SCHOOL;
            case HOSPITAL -> com.kobito.kingdom.nation.BuildingType.HOSPITAL;
            case CASTLE -> com.kobito.kingdom.nation.BuildingType.CASTLE;
            case PARK -> com.kobito.kingdom.nation.BuildingType.PARK;
            case STATION -> com.kobito.kingdom.nation.BuildingType.STATION;
            case FACTORY -> com.kobito.kingdom.nation.BuildingType.FACTORY;
            default -> com.kobito.kingdom.nation.BuildingType.HOUSE;
        };
    }

    /** 家いがいの建物のミニチュア（家ならnull） */
    @org.jetbrains.annotations.Nullable
    public static MiniKind of(com.kobito.kingdom.nation.BuildingType type) {
        return switch (type) {
            case MARKET -> MARKET;
            case TOWER -> WATCH_TOWER;
            case SCHOOL -> SCHOOL;
            case HOSPITAL -> HOSPITAL;
            case CASTLE -> CASTLE;
            case PARK -> PARK;
            case STATION -> STATION;
            case FACTORY -> FACTORY;
            default -> null;
        };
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
