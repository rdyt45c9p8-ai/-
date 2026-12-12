package com.kobito.kingdom.nation;

/** 大工が建てる建物の種類 */
public enum BuildingType {
    /** 家：ミニチュアの一軒家・戸建て・マンション・ビル・タワマン（3×3の土地） */
    HOUSE("家", "🏠", 3, 30, 6),
    /** 市場：税金がふえて、商人がやってくる */
    MARKET("市場", "🛒", 5, 40, 6),
    /** 見張り塔：てっぺんから敵やモンスターを撃つ */
    TOWER("見張り塔", "🗼", 3, 35, 12),
    /** 学校：国民を集めるのに必要な食料がへり、税金がふえる */
    SCHOOL("学校", "🏫", 7, 50, 9),
    /** 病院：医者がやってきて、近くの小人のケガが早く治る */
    HOSPITAL("病院", "🏥", 5, 45, 6),
    /** お城：首都HPが150になり、住める国民もふえる */
    CASTLE("お城", "🏯", 7, 80, 10),
    /** 公園：噴水と木。国民の機嫌がよくなり、ほかの国と仲よくなりやすい */
    PARK("公園", "🌳", 3, 25, 4),
    /** 駅：線路があると電車が走る */
    STATION("駅", "🚉", 3, 40, 4),
    /** 工場：資源とお金を作る。王様は右クリックで資源を受け取れる */
    FACTORY("工場", "🏭", 3, 50, 5);

    public final String label;
    public final String icon;
    /** 何ブロック四方か */
    public final int size;
    /** 建てるのにかかるお金 */
    public final int cost;
    /** 上にどれだけ空きが必要か */
    public final int height;

    BuildingType(String label, String icon, int size, int cost, int height) {
        this.label = label;
        this.icon = icon;
        this.size = size;
        this.cost = cost;
        this.height = height;
    }

    /** 1つの国に建てられる数 */
    public int max() {
        return switch (this) {
            case HOUSE -> HouseBuilder.MAX_HOUSES;
            case MARKET -> 2;
            case TOWER -> 3;
            case PARK -> 2;
            default -> 1;
        };
    }

    @org.jetbrains.annotations.Nullable
    public static BuildingType parse(String name) {
        for (BuildingType t : values()) if (t.name().equalsIgnoreCase(name)) return t;
        return null;
    }

    public static BuildingType byName(String name) {
        for (BuildingType t : values()) if (t.name().equalsIgnoreCase(name)) return t;
        return HOUSE;
    }
}
