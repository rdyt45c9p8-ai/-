package com.kobito.kingdom.command;

import com.kobito.kingdom.block.NationCoreBlock;
import com.kobito.kingdom.block.NationCoreBlockEntity;
import com.kobito.kingdom.entity.KobitoEntity;
import com.kobito.kingdom.registry.ModBlocks;
import net.minecraft.commands.arguments.coordinates.ColumnPosArgument;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ColumnPos;
import net.minecraft.world.level.levelgen.Heightmap;
import com.kobito.kingdom.nation.HouseBuilder;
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
 * /kobito house <国ID>        … すぐに家を建て始める（OPのみ）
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
                                .executes(ctx -> house(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "nation"))))));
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
            String status = n.atWar() ? " ⚔戦争中" : " 🕊平和";
            Component line = Component.literal("ID " + n.id + ": ").append(n.displayName())
                    .append(" 人口" + n.population() + "人 食料" + n.food + " お金" + n.money + status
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

    private static int house(CommandSourceStack src, int id) {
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
            src.sendFailure(Component.literal("その国はもう家を建てています。"));
            return 0;
        }
        if (n.houses.size() >= HouseBuilder.MAX_HOUSES) {
            src.sendFailure(Component.literal("その国の家はもういっぱいです（" + HouseBuilder.MAX_HOUSES + "軒まで）。"));
            return 0;
        }
        if (!HouseBuilder.startProject(level, n, mgr, false)) {
            src.sendFailure(Component.literal("首都から" + HouseBuilder.MIN_DIST + "〜" + HouseBuilder.MAX_DIST
                    + "ブロックのところに、家を建てられる場所（5×5で、でこぼこが1段まで、木・建物・水がない）が見つかりませんでした。"));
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
