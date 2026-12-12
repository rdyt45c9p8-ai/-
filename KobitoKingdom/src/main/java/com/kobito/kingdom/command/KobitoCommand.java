package com.kobito.kingdom.command;

import com.kobito.kingdom.block.NationCoreBlock;
import com.kobito.kingdom.block.NationCoreBlockEntity;
import com.kobito.kingdom.entity.KobitoEntity;
import com.kobito.kingdom.registry.ModBlocks;
import net.minecraft.commands.arguments.coordinates.ColumnPosArgument;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ColumnPos;
import net.minecraft.world.level.levelgen.Heightmap;
import com.kobito.kingdom.block.MiniKind;
import com.kobito.kingdom.nation.BuildingType;
import java.util.stream.Stream;
import com.kobito.kingdom.nation.HouseBuilder;
import com.mojang.brigadier.arguments.StringArgumentType;
import net.minecraft.commands.SharedSuggestionProvider;
import java.util.Arrays;
import java.util.Locale;
import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import com.mojang.brigadier.arguments.IntegerArgumentType;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import com.kobito.kingdom.registry.ModEntities;
import net.minecraftforge.event.RegisterCommandsEvent;

/**
 * /kobito list            … 国の一覧
 * /kobito info <国ID>     … 国のくわしい情報
 * /kobito war <国ID> <国ID>   … 戦争させる（OPのみ）
 * /kobito peace <国ID> <国ID> … 平和にする（OPのみ）
 * /kobito house <国ID>        … すぐに次の建物を建て始める（OPのみ）
 * /kobito build <国ID> <種類>  … 好きな建物を建てさせる（OPのみ）
 * /kobito ally <国ID> <国ID>  … 同盟を結ばせる（OPのみ）
 * /kobito event <国ID> <harvest|festival|bandits> … できごとを起こす（OPのみ）
 * /kobito found <x> <z>       … その場所に建国する（OPのみ）
 */
public class KobitoCommand {

    public static void register(RegisterCommandsEvent event) {
        event.getDispatcher().register(Commands.literal("kobito")
                .then(Commands.literal("list").executes(ctx -> list(ctx.getSource())))
                .then(Commands.literal("info")
                        .then(Commands.argument("nation", IntegerArgumentType.integer(1))
                                .executes(ctx -> info(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "nation")))))
                .then(Commands.literal("war").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("nation1", IntegerArgumentType.integer(1))
                                .then(Commands.argument("nation2", IntegerArgumentType.integer(1))
                                        .executes(ctx -> war(ctx.getSource(),
                                                IntegerArgumentType.getInteger(ctx, "nation1"),
                                                IntegerArgumentType.getInteger(ctx, "nation2"))))))
                .then(Commands.literal("peace").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("nation1", IntegerArgumentType.integer(1))
                                .then(Commands.argument("nation2", IntegerArgumentType.integer(1))
                                        .executes(ctx -> peace(ctx.getSource(),
                                                IntegerArgumentType.getInteger(ctx, "nation1"),
                                                IntegerArgumentType.getInteger(ctx, "nation2"))))))
                .then(Commands.literal("found").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("pos", ColumnPosArgument.columnPos())
                                .executes(ctx -> found(ctx.getSource(), ColumnPosArgument.getColumnPos(ctx, "pos")))))
                .then(Commands.literal("house").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("nation", IntegerArgumentType.integer(1))
                                .executes(ctx -> house(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "nation"), null, null))))
                .then(Commands.literal("build").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("nation", IntegerArgumentType.integer(1))
                                .then(Commands.argument("type", StringArgumentType.word())
                                        .suggests((ctx, b) -> SharedSuggestionProvider.suggest(Stream.concat(
                                                Arrays.stream(BuildingType.values()).map(t -> t.name().toLowerCase(Locale.ROOT)),
                                                Arrays.stream(MiniKind.values()).filter(MiniKind::isHome).map(MiniKind::getSerializedName)), b))
                                        .executes(ctx -> {
                                            String name = StringArgumentType.getString(ctx, "type");
                                            MiniKind kind = MiniKind.parse(name);
                                            BuildingType t = kind != null ? kind.buildingType() : BuildingType.parse(name);
                                            if (kind != null && !kind.isHome()) kind = null;
                                            if (t == null) {
                                                ctx.getSource().sendFailure(Component.literal("建物の種類は house / market / tower / school / hospital / castle、"
                                                        + "家の種類は small_house（一軒家）/ two_story（戸建て）/ apartment（マンション）/ office（ビル）/ tower_mansion（タワマン）です。"));
                                                return 0;
                                            }
                                            return house(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "nation"), t, kind);
                                        }))))
                .then(Commands.literal("ally").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("nation1", IntegerArgumentType.integer(1))
                                .then(Commands.argument("nation2", IntegerArgumentType.integer(1))
                                        .executes(ctx -> ally(ctx.getSource(),
                                                IntegerArgumentType.getInteger(ctx, "nation1"),
                                                IntegerArgumentType.getInteger(ctx, "nation2"))))))
                .then(Commands.literal("event").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("nation", IntegerArgumentType.integer(1))
                                .then(Commands.argument("kind", StringArgumentType.word())
                                        .suggests((ctx, b) -> SharedSuggestionProvider.suggest(new String[]{"harvest", "festival", "bandits"}, b))
                                        .executes(ctx -> event(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "nation"),
                                                StringArgumentType.getString(ctx, "kind"))))))
                .then(Commands.literal("claim").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("nation", IntegerArgumentType.integer(1))
                                .executes(ctx -> {
                                    net.minecraft.server.level.ServerPlayer pl = ctx.getSource().getPlayerOrException();
                                    NationManager mgr = NationManager.get(ctx.getSource().getLevel());
                                    Nation n = mgr.getNation(IntegerArgumentType.getInteger(ctx, "nation"));
                                    if (n == null) {
                                        ctx.getSource().sendFailure(Component.literal("その国はありません。"));
                                        return 0;
                                    }
                                    n.setOwner(pl);
                                    mgr.setDirty();
                                    ctx.getSource().sendSuccess(() -> Component.literal("🤴 " + pl.getGameProfile().getName() + " さんが " + n.name + " の王様になりました。"), true);
                                    return 1;
                                })))
                .then(Commands.literal("rank").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("nation", IntegerArgumentType.integer(1))
                                .then(Commands.argument("rank", IntegerArgumentType.integer(0, 3))
                                        .executes(ctx -> rank(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "nation"),
                                                IntegerArgumentType.getInteger(ctx, "rank"))))))
                .then(Commands.literal("money").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("nation", IntegerArgumentType.integer(1))
                                .then(Commands.argument("amount", IntegerArgumentType.integer(0, 1000000))
                                        .executes(ctx -> money(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "nation"),
                                                IntegerArgumentType.getInteger(ctx, "amount"))))))
                .then(Commands.literal("missile").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("nation", IntegerArgumentType.integer(1))
                                .executes(ctx -> missile(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "nation"))))));
    }

    /** 国のお金を決める */
    private static int money(CommandSourceStack src, int id, int amount) {
        NationManager mgr = mgr(src);
        Nation n = mgr.getNation(id);
        if (n == null) {
            src.sendFailure(Component.literal("ID " + id + " の国はありません。"));
            return 0;
        }
        n.money = amount;
        mgr.setDirty();
        src.sendSuccess(() -> n.displayName().copy().append(" のお金を " + amount + " コインにしました。"), true);
        return 1;
    }

    /** 戦争中の国の軍事基地から、すぐにミサイルを撃たせる */
    private static int missile(CommandSourceStack src, int id) {
        NationManager mgr = mgr(src);
        Nation n = mgr.getNation(id);
        if (n == null) {
            src.sendFailure(Component.literal("ID " + id + " の国はありません。"));
            return 0;
        }
        if (n.bases.isEmpty() || !n.atWar()) {
            src.sendFailure(Component.literal(n.name + " は軍事基地がないか、戦争をしていません。"));
            return 0;
        }
        n.missileCooldown = 0;
        n.money = Math.max(n.money, 15);
        for (int e : n.enemies) n.warTicks.put(e, Math.max(3600, n.warTicks.getOrDefault(e, 0)));
        net.minecraft.server.level.ServerLevel sl = NationManager.levelOf(src.getServer(), n);
        if (sl != null) com.kobito.kingdom.entity.MissileEntity.tryLaunch(sl, n, mgr);
        return 1;
    }

    /** 国のランクを変える（0:村 1:町 2:都市 3:大国）。都市以上にすると道路と車がすぐ見られる */
    private static int rank(CommandSourceStack src, int id, int rank) {
        NationManager mgr = mgr(src);
        Nation n = mgr.getNation(id);
        if (n == null) {
            src.sendFailure(Component.literal("ID " + id + " の国はありません。"));
            return 0;
        }
        n.rank = rank;
        n.roadTodo = 1;
        mgr.setDirty();
        src.sendSuccess(() -> n.displayName().copy().append(" のランクを【" + n.rankName() + "】にしました。"
                + (rank >= com.kobito.kingdom.nation.RoadPlanner.ROAD_RANK ? "大工が道路をつくりはじめます。" : "")), true);
        return 1;
    }

    private static NationManager mgr(CommandSourceStack src) {
        return NationManager.get(src.getServer().overworld());
    }

    private static int list(CommandSourceStack src) {
        NationManager mgr = mgr(src);
        if (mgr.all().isEmpty()) {
            src.sendSuccess(() -> Component.literal("まだ国がありません。「建国の旗」を置いてみよう！"), false);
            return 0;
        }
        src.sendSuccess(() -> Component.literal("===== 小人の国 一覧 ====="), false);
        for (Nation n : mgr.all()) {
            String status = (n.atWar() ? " ⚔戦争中" : " 🕊平和") + (n.allies.isEmpty() ? "" : " 🤝同盟" + n.allies);
            Component line = Component.literal("ID " + n.id + ": ").append(n.displayName())
                    .append("【" + n.rankName() + "】 建物" + n.buildings.size() + " 人口" + n.population() + "人 食料" + n.food + " お金" + n.money + status
                            + " (首都 " + n.corePos.getX() + ", " + n.corePos.getY() + ", " + n.corePos.getZ() + ")");
            src.sendSuccess(() -> line, false);
        }
        return mgr.all().size();
    }

    private static int info(CommandSourceStack src, int id) {
        NationManager mgr = mgr(src);
        Nation n = mgr.getNation(id);
        if (n == null) {
            src.sendFailure(Component.literal("ID " + id + " の国はありません。"));
            return 0;
        }
        for (Component c : n.report(mgr)) src.sendSuccess(() -> c, false);
        return 1;
    }

    private static int war(CommandSourceStack src, int a, int b) {
        NationManager mgr = mgr(src);
        Nation na = mgr.getNation(a), nb = mgr.getNation(b);
        if (na == null || nb == null || a == b) {
            src.sendFailure(Component.literal("国のIDが正しくありません。/kobito list で確認してね。"));
            return 0;
        }
        mgr.declareWar(src.getServer(), na, nb);
        return 1;
    }

    private static int found(CommandSourceStack src, ColumnPos col) {
        ServerLevel level = src.getLevel();
        BlockPos pos = level.getHeightmapPos(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, new BlockPos(col.x(), 0, col.z()));
        level.setBlock(pos, ModBlocks.NATION_CORE.get().defaultBlockState(), 3);
        if (!(level.getBlockEntity(pos) instanceof NationCoreBlockEntity be)) {
            src.sendFailure(Component.literal("建国の旗を置けませんでした。"));
            return 0;
        }
        Nation n = NationCoreBlock.found(level, pos, be, null);
        src.sendSuccess(() -> Component.literal("ID " + n.id + " の国をつくりました。"), true);
        return n.id;
    }

    private static int ally(CommandSourceStack src, int a, int b) {
        NationManager mgr = mgr(src);
        Nation na = mgr.getNation(a), nb = mgr.getNation(b);
        if (na == null || nb == null || a == b) {
            src.sendFailure(Component.literal("国のIDが正しくありません。/kobito list で確認してね。"));
            return 0;
        }
        if (na.isAlliedWith(b)) {
            src.sendFailure(Component.literal("その2つの国はもう同盟国です。"));
            return 0;
        }
        if (na.isAtWarWith(b)) mgr.makePeace(src.getServer(), na, nb, "同盟を結ぶことになったからです。");
        mgr.formAlliance(src.getServer(), na, nb);
        return 1;
    }

    private static int event(CommandSourceStack src, int id, String kind) {
        NationManager mgr = mgr(src);
        Nation n = mgr.getNation(id);
        if (n == null) {
            src.sendFailure(Component.literal("ID " + id + " の国はありません。"));
            return 0;
        }
        ServerLevel level = NationManager.levelOf(src.getServer(), n);
        if (level == null) return 0;
        switch (kind.toLowerCase(Locale.ROOT)) {
            case "harvest" -> NationCoreBlockEntity.harvest(level, n);
            case "festival" -> NationCoreBlockEntity.festival(level, n);
            case "bandits" -> {
                if (NationCoreBlockEntity.bandits(level, n) == 0) {
                    src.sendFailure(Component.literal("盗賊を出せませんでした（首都のまわりが読み込まれていません）。"));
                    return 0;
                }
            }
            default -> {
                src.sendFailure(Component.literal("できごとの種類は harvest（豊作）/ festival（お祭り）/ bandits（盗賊）です。"));
                return 0;
            }
        }
        mgr.setDirty();
        return 1;
    }

    private static int house(CommandSourceStack src, int id, BuildingType type, MiniKind kind) {
        NationManager mgr = mgr(src);
        Nation n = mgr.getNation(id);
        if (n == null) {
            src.sendFailure(Component.literal("ID " + id + " の国はありません。"));
            return 0;
        }
        ServerLevel level = null;
        for (ServerLevel l : src.getServer().getAllLevels()) if (n.isIn(l)) level = l;
        if (level == null) return 0;
        if (n.buildSite != null) {
            src.sendFailure(Component.literal("その国はいま" + n.buildLabel() + "を建てています。"));
            return 0;
        }
        if (type == null) type = HouseBuilder.chooseNext(n);
        if (type == null) {
            src.sendFailure(Component.literal("その国にはもう建物がいっぱいあります。"));
            return 0;
        }
        if (n.count(type) >= type.max()) {
            src.sendFailure(Component.literal("その国の" + type.label + "はもういっぱいです（" + type.max() + "つまで）。"));
            return 0;
        }
        if (!HouseBuilder.startProject(level, n, mgr, type, kind, false)) {
            String label = kind != null ? kind.label : HouseBuilder.labelOf(n, type);
            src.sendFailure(Component.literal("首都から" + HouseBuilder.MIN_DIST + "〜" + HouseBuilder.MAX_DIST
                    + "ブロックのところに、" + label + "を建てられる場所（3×3で、でこぼこが2段まで、水や建物がない）が見つかりませんでした。"));
            return 0;
        }
        if (n.builders == 0) KobitoEntity.spawnFor(ModEntities.BUILDER.get(), level, n);
        return 1;
    }

    private static int peace(CommandSourceStack src, int a, int b) {
        NationManager mgr = mgr(src);
        Nation na = mgr.getNation(a), nb = mgr.getNation(b);
        if (na == null || nb == null || !na.isAtWarWith(b)) {
            src.sendFailure(Component.literal("その2つの国は戦争していません。"));
            return 0;
        }
        mgr.makePeace(src.getServer(), na, nb, "話し合いで解決しました。");
        return 1;
    }
}
