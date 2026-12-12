package com.kobito.kingdom.item;

import com.kobito.kingdom.entity.SoldierEntity;
import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResultHolder;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.List;

/**
 * 集合の笛：右クリックで、近くにいる自分の国の兵士が集まってきて、2分間まもってくれる。
 * スニークしながら右クリックで、兵士を国へ帰す。
 */
public class RallyHornItem extends Item {
    public static final int RANGE = 48, GUARD_TICKS = 2400;

    public RallyHornItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (player instanceof ServerPlayer p) {
            p.getCooldowns().addCooldown(this, 60);
            NationManager mgr = NationManager.get(p.serverLevel());
            Nation n = mgr.playerNation(p, true);
            if (n == null) {
                p.sendSystemMessage(Component.literal("近くに、あなたの国がありません。").withStyle(ChatFormatting.RED));
                return InteractionResultHolder.fail(stack);
            }
            p.level().playSound(null, p.blockPosition(), SoundEvents.GOAT_HORN_SOUND_VARIANTS.get(p.isShiftKeyDown() ? 3 : 0).value(),
                    SoundSource.PLAYERS, 2.0f, 1.0f);
            List<SoldierEntity> soldiers = p.level().getEntitiesOfClass(SoldierEntity.class, p.getBoundingBox().inflate(RANGE),
                    s -> s.isAlive() && s.getNationId() == n.id);
            int count = 0;
            if (p.isShiftKeyDown()) {
                for (SoldierEntity s : soldiers) {
                    if (s.guardedPlayer() == p) {
                        s.guard(p, 0);
                        count++;
                    }
                }
                p.sendSystemMessage(Component.literal("🎺 兵士" + count + "人を国へ帰しました。").withStyle(ChatFormatting.GRAY));
            } else {
                for (SoldierEntity s : soldiers) {
                    s.guard(p, GUARD_TICKS);
                    count++;
                }
                p.sendSystemMessage(Component.literal(count == 0 ? "🎺 近く（" + RANGE + "ブロック）に " + n.name + " の兵士がいません。"
                        : "🎺 " + n.name + " の兵士" + count + "人が集まってきます！ 2分間あなたを守ります。")
                        .withStyle(count == 0 ? ChatFormatting.GRAY : ChatFormatting.GREEN));
            }
        }
        return InteractionResultHolder.sidedSuccess(stack, level.isClientSide);
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.literal("右クリック：近くの自分の国の兵士を集める（2分間まもってくれる）").withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("スニーク＋右クリック：兵士を国へ帰す").withStyle(ChatFormatting.GRAY));
    }
}
