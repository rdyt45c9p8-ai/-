package com.kobito.kingdom.network;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.network.NetworkEvent;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

/** 国の地図（ミニマップ）のデータ：近くの国の名前・色・首都・領地・あなたとの関係 */
public class MapDataPacket {
    /** 関係：0 自分の国　1 同盟国　2 戦争中　3 そのほか */
    public record Entry(int id, String name, int color, int cx, int cz, int x0, int z0, int x1, int z1, int relation) {
    }

    public final int myNation;
    public final List<Entry> entries;

    public MapDataPacket(int myNation, List<Entry> entries) {
        this.myNation = myNation;
        this.entries = entries;
    }

    /** プレイヤーのまわり512ブロックの国 */
    public static MapDataPacket of(ServerPlayer p) {
        NationManager mgr = NationManager.get(p.serverLevel());
        Nation mine = mgr.playerNation(p, false);
        if (mine != null && !mine.isOwner(p)) mine = null;
        List<Entry> list = new ArrayList<>();
        for (Nation n : mgr.all()) {
            if (!n.isIn(p.level()) || n.corePos.distSqr(p.blockPosition()) > 512 * 512) continue;
            int rel = mine == null ? 3 : n.id == mine.id ? 0 : mine.isAlliedWith(n.id) ? 1 : mine.isAtWarWith(n.id) ? 2 : 3;
            list.add(new Entry(n.id, n.name, n.color, n.corePos.getX(), n.corePos.getZ(), n.tMinX(), n.tMinZ(), n.tMaxX(), n.tMaxZ(), rel));
        }
        return new MapDataPacket(mine == null ? -1 : mine.id, list);
    }

    public void encode(FriendlyByteBuf buf) {
        buf.writeInt(myNation);
        buf.writeVarInt(entries.size());
        for (Entry e : entries) {
            buf.writeInt(e.id());
            buf.writeUtf(e.name(), 64);
            buf.writeInt(e.color());
            buf.writeInt(e.cx());
            buf.writeInt(e.cz());
            buf.writeInt(e.x0());
            buf.writeInt(e.z0());
            buf.writeInt(e.x1());
            buf.writeInt(e.z1());
            buf.writeByte(e.relation());
        }
    }

    public static MapDataPacket decode(FriendlyByteBuf buf) {
        int my = buf.readInt();
        int n = Math.min(buf.readVarInt(), 256);
        List<Entry> list = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            list.add(new Entry(buf.readInt(), buf.readUtf(64), buf.readInt(), buf.readInt(), buf.readInt(),
                    buf.readInt(), buf.readInt(), buf.readInt(), buf.readInt(), buf.readByte()));
        }
        return new MapDataPacket(my, list);
    }

    public void handle(Supplier<NetworkEvent.Context> ctx) {
        DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () -> com.kobito.kingdom.client.MinimapOverlay.receive(this));
        ctx.get().setPacketHandled(true);
    }
}
