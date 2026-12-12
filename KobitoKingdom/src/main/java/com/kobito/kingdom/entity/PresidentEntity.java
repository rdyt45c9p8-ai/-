package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.AvoidEntityGoal;
import net.minecraft.world.entity.ai.goal.PanicGoal;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;

/** 大統領：国のリーダー。戦争や平和を決める。右クリックで国の状況がわかる */
public class PresidentEntity extends KobitoEntity {

    public PresidentEntity(EntityType<? extends PresidentEntity> type, Level level) {
        super(type, level);
    }

    public static AttributeSupplier.Builder createPresidentAttributes() {
        return KobitoEntity.createAttributes()
                .add(Attributes.MAX_HEALTH, 20.0)
                .add(Attributes.MOVEMENT_SPEED, 0.25);
    }

    @Override
    protected void addWorkGoals() {
        this.goalSelector.addGoal(1, new PanicGoal(this, 1.3));
        this.goalSelector.addGoal(2, new AvoidEntityGoal<>(this, SoldierEntity.class, 12.0f, 0.9, 1.3, this::isEnemy));
        this.goalSelector.addGoal(3, new AvoidEntityGoal<>(this, Monster.class, 8.0f, 0.9, 1.3));
    }

    @Override
    protected void setupEquipment(int color) {
        setItemSlot(EquipmentSlot.HEAD, new ItemStack(Items.GOLDEN_HELMET)); // 王冠のかわり
    }

    @Override
    protected double homeRadius() {
        return 7.0;
    }

    /** お城があれば、お城に住む */
    @Override
    public BlockPos homePos(Nation n) {
        Nation.Building castle = n.nearestBuilding(com.kobito.kingdom.nation.BuildingType.CASTLE, blockPosition());
        return castle != null ? castle.center() : n.corePos;
    }

    @Override
    protected String getTitle() {
        return "大統領";
    }

    @Override
    protected String greeting(@Nullable Nation nation) {
        return "わが国へようこそ！";
    }

    @Override
    protected InteractionResult mobInteract(Player player, InteractionHand hand) {
        if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
        if (player.getItemInHand(hand).getItem() instanceof com.kobito.kingdom.item.DiplomacyLetterItem) return InteractionResult.PASS;
        if (getNationId() >= 0 && isGift(player.getItemInHand(hand))) return super.mobInteract(player, hand);
        if (!level().isClientSide && level() instanceof ServerLevel sl) {
            Nation n = getNation();
            if (n == null) {
                player.sendSystemMessage(Component.literal("<" + kobitoName + "> 国を失ってしまった…"));
            } else {
                String speech = n.atWar() ? "わが国はいま戦争中だ！ 兵士たちががんばっている！" : "わが国は平和で豊かだ！";
                player.sendSystemMessage(Component.literal("<大統領 " + kobitoName + "> " + speech)
                        .withStyle(ChatFormatting.YELLOW));
                n.report(NationManager.get(sl)).forEach(player::sendSystemMessage);
            }
        }
        return InteractionResult.sidedSuccess(level().isClientSide);
    }

    @Override
    public void die(DamageSource source) {
        if (!level().isClientSide && level() instanceof ServerLevel sl) {
            Nation n = getNation();
            if (n != null) {
                NationManager.broadcast(sl.getServer(), Component.literal("📢 ")
                        .append(n.displayName())
                        .append(Component.literal(" の大統領 " + kobitoName + " が倒れました！ まもなく選挙が行われます。")
                                .withStyle(ChatFormatting.YELLOW)));
            }
        }
        super.die(source);
    }
}
