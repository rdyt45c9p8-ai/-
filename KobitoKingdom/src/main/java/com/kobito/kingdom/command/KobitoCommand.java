package com.kobito.kingdom.command;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import com.mojang.brigadier.arguments.IntegerArgumentType;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraftforge.event.RegisterCommandsEvent;

/**
 * /kobito list            … 国の一覧
 * /kobito info <国ID>     … 国のくわしい情報
 * /kobito war <国ID> <国ID>   … 戦争させる（OPのみ）
 * /kobito peace <国ID> <国ID> … 平和にする（OPのみ）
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
                                                IntegerArgumentType.getInteger(ctx, "nation2")))))));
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
