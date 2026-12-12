package com.kobito.kingdom.client;

import com.kobito.kingdom.KobitoKingdom;
import com.kobito.kingdom.entity.KobitoEntity;
import com.kobito.kingdom.item.NationMapItem;
import com.kobito.kingdom.network.MapDataPacket;
import com.kobito.kingdom.registry.ModBlocks;
import com.kobito.kingdom.registry.ModItems;
import com.mojang.blaze3d.platform.NativeImage;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.core.BlockPos;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.level.material.MapColor;
import net.minecraftforge.client.gui.overlay.ForgeGui;
import net.minecraftforge.client.gui.overlay.IGuiOverlay;

/** 国の地図（ミニマップ）：画面の右上に、まわりの地形・領地・首都・小人を小さく描く */
public class MinimapOverlay implements IGuiOverlay {
    public static final MinimapOverlay INSTANCE = new MinimapOverlay();
    private static final int SIZE = 96;
    private static final ResourceLocation TEX = new ResourceLocation(KobitoKingdom.MODID, "dynamic/minimap");

    private static MapDataPacket data;
    private DynamicTexture texture;
    private long lastDraw = -100;
    private int lastX, lastZ, lastZoom;

    public static void receive(MapDataPacket packet) {
        data = packet;
    }

    /** 持ち物の中の国の地図（なければ空） */
    private static ItemStack findMap(LocalPlayer p) {
        for (ItemStack s : p.getInventory().items) if (s.is(ModItems.NATION_MAP.get())) return s;
        for (ItemStack s : p.getInventory().offhand) if (s.is(ModItems.NATION_MAP.get())) return s;
        return ItemStack.EMPTY;
    }

    @Override
    public void render(ForgeGui gui, GuiGraphics g, float partialTick, int width, int height) {
        Minecraft mc = Minecraft.getInstance();
        LocalPlayer p = mc.player;
        ClientLevel level = mc.level;
        if (p == null || level == null || mc.options.hideGui || mc.options.renderDebug) return;
        ItemStack map = findMap(p);
        if (map.isEmpty() || NationMapItem.hidden(map)) return;
        int zoom = NationMapItem.zoom(map);
        int px = Mth.floor(p.getX()), pz = Mth.floor(p.getZ());
        int x = width - SIZE - 6, y = 6;

        if (texture == null) {
            texture = new DynamicTexture(SIZE, SIZE, true);
            mc.getTextureManager().register(TEX, texture);
        }
        long now = level.getGameTime();
        // 軽くする工夫：地形の絵をつくりなおすのは、多くても0.25秒に1回。
        // そのあいだに動いたぶんは、絵をずらして見せる
        boolean moved = Math.abs(px - lastX) >= zoom || Math.abs(pz - lastZ) >= zoom;
        if (zoom != lastZoom || now - lastDraw >= 40 || (moved && now - lastDraw >= 5) || now < lastDraw) {
            drawTerrain(level, texture.getPixels(), px, pz, zoom);
            texture.upload();
            lastDraw = now;
            lastX = px;
            lastZ = pz;
            lastZoom = zoom;
        }

        // わく
        g.fill(x - 2, y - 2, x + SIZE + 2, y + SIZE + 2, 0xFF3B2A1A);
        g.fill(x - 1, y - 1, x + SIZE + 1, y + SIZE + 1, 0xFFD8C08A);
        g.enableScissor(x, y, x + SIZE, y + SIZE);
        g.blit(TEX, x - Math.floorDiv(px - lastX, zoom), y - Math.floorDiv(pz - lastZ, zoom), 0, 0, SIZE, SIZE, SIZE, SIZE);
        // 領地と首都
        String here = null;
        if (data != null) {
            for (MapDataPacket.Entry e : data.entries) {
                int col = switch (e.relation()) {
                    case 0 -> 0xFF40FF60;
                    case 1 -> 0xFF40D0FF;
                    case 2 -> 0xFFFF3030;
                    default -> 0xFF000000 | e.color();
                };
                int sx0 = sx(x, e.x0(), px, zoom), sz0 = sx(y, e.z0(), pz, zoom);
                int sx1 = sx(x, e.x1() + 1, px, zoom), sz1 = sx(y, e.z1() + 1, pz, zoom);
                g.fill(sx0, sz0, sx1, sz0 + 1, col);
                g.fill(sx0, sz1 - 1, sx1, sz1, col);
                g.fill(sx0, sz0, sx0 + 1, sz1, col);
                g.fill(sx1 - 1, sz0, sx1, sz1, col);
                if (px >= e.x0() && px <= e.x1() && pz >= e.z0() && pz <= e.z1()) here = e.name();
            }
            for (MapDataPacket.Entry e : data.entries) {
                int cx = sx(x, e.cx(), px, zoom), cz = sx(y, e.cz(), pz, zoom);
                g.fill(cx - 3, cz - 3, cx + 3, cz + 3, 0xFFFFFFFF);
                g.fill(cx - 2, cz - 2, cx + 2, cz + 2, 0xFF000000 | e.color());
                g.pose().pushPose();
                g.pose().translate(cx, cz - 9, 0);
                g.pose().scale(0.5f, 0.5f, 1f);
                g.drawCenteredString(mc.font, e.name(), 0, 0, 0xFFFFFF);
                g.pose().popPose();
            }
        }
        // 小人と乗り物
        int range = SIZE / 2 * zoom;
        for (Entity en : level.entitiesForRendering()) {
            if (en == p || Math.abs(en.getX() - p.getX()) > range || Math.abs(en.getZ() - p.getZ()) > range) continue;
            int ex = sx(x, Mth.floor(en.getX()), px, zoom), ez = sx(y, Mth.floor(en.getZ()), pz, zoom);
            if (en instanceof KobitoEntity k) {
                int rel = relation(k.getNationId());
                int col = rel == 0 ? 0xFF30FF30 : rel == 1 ? 0xFF40D0FF : rel == 2 ? 0xFFFF2020 : 0xFFF0E060;
                g.fill(ex, ez, ex + 2, ez + 2, col);
            } else if (en instanceof net.minecraft.world.entity.player.Player) {
                g.fill(ex - 1, ez - 1, ex + 2, ez + 2, 0xFFFFFFFF);
            } else if (en.getType().getDescriptionId().startsWith("entity." + KobitoKingdom.MODID)) {
                g.fill(ex, ez, ex + 2, ez + 2, 0xFFFFFFFF);
            }
        }
        // 自分（向きの矢印）
        int c = x + SIZE / 2, d = y + SIZE / 2;
        float yaw = p.getYRot() * ((float) Math.PI / 180f);
        double fx = -Math.sin(yaw), fz = Math.cos(yaw);
        for (int i = 0; i <= 5; i++) {
            int ax = c + (int) Math.round(fx * i), az = d + (int) Math.round(fz * i);
            g.fill(ax - (i < 2 ? 1 : 0), az - (i < 2 ? 1 : 0), ax + 1, az + 1, 0xFFFF2020);
        }
        g.fill(c - 2, d - 2, c + 2, d + 2, 0xFFFFFFFF);
        g.disableScissor();
        // 下の文字
        String label = (here == null ? "領地の外" : here) + "  " + px + ", " + pz;
        g.pose().pushPose();
        g.pose().translate(x + SIZE / 2f, y + SIZE + 4, 0);
        g.pose().scale(0.6f, 0.6f, 1f);
        g.drawCenteredString(mc.font, label, 0, 0, 0xFFFFFF);
        g.pose().popPose();
    }

    private static int relation(int nationId) {
        if (data == null || nationId < 0) return 3;
        for (MapDataPacket.Entry e : data.entries) if (e.id() == nationId) return e.relation();
        return 3;
    }

    /** ワールドの座標 → 画面の座標 */
    private static int sx(int origin, int world, int center, int zoom) {
        return origin + SIZE / 2 + Math.floorDiv(world - center, zoom);
    }

    private static void drawTerrain(ClientLevel level, NativeImage img, int px, int pz, int zoom) {
        BlockPos.MutableBlockPos m = new BlockPos.MutableBlockPos();
        for (int i = 0; i < SIZE; i++) {
            int prevH = Integer.MIN_VALUE;
            for (int j = 0; j < SIZE; j++) {
                int wx = px + (i - SIZE / 2) * zoom, wz = pz + (j - SIZE / 2) * zoom;
                if (!level.hasChunk(wx >> 4, wz >> 4)) {
                    img.setPixelRGBA(i, j, 0xFF201810);
                    prevH = Integer.MIN_VALUE;
                    continue;
                }
                int h = level.getHeight(Heightmap.Types.WORLD_SURFACE, wx, wz) - 1;
                m.set(wx, h, wz);
                BlockState s = level.getBlockState(m);
                int abgr;
                if (s.is(ModBlocks.MINI_BUILDING.get()) || s.is(ModBlocks.NATION_CORE.get()) || s.is(ModBlocks.AIRPORT.get())
                        || s.is(ModBlocks.MILITARY_BASE.get()) || s.is(ModBlocks.HARBOR.get())) {
                    abgr = 0xFF60A0F0;   // 建物（オレンジ）
                } else if (s.is(ModBlocks.MINI_WALL.get())) {
                    abgr = 0xFF707880;
                } else if (s.is(Blocks.SMOOTH_STONE) || s.is(Blocks.SMOOTH_STONE_SLAB)) {
                    abgr = 0xFF505050;   // 道路
                } else if (s.getBlock() instanceof net.minecraft.world.level.block.BaseRailBlock) {
                    abgr = 0xFF3060A0;
                } else {
                    MapColor mc = s.getMapColor(level, m);
                    if (mc == MapColor.NONE) {
                        m.setY(h - 1);
                        mc = level.getBlockState(m).getMapColor(level, m);
                    }
                    MapColor.Brightness b = prevH == Integer.MIN_VALUE || h == prevH ? MapColor.Brightness.NORMAL
                            : h > prevH ? MapColor.Brightness.HIGH : MapColor.Brightness.LOW;
                    abgr = mc == MapColor.NONE ? 0xFF000000 : mc.calculateRGBColor(b);
                }
                img.setPixelRGBA(i, j, abgr);
                prevH = h;
            }
        }
    }
}
