package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.BuildingType;
import com.kobito.kingdom.nation.Nation;
import com.kobito.kingdom.nation.NationManager;
import com.kobito.kingdom.registry.ModItems;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.ai.goal.AvoidEntityGoal;
import net.minecraft.world.entity.ai.goal.PanicGoal;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;

/** 商人：市場でくらす。プレイヤーがエメラルドを持って話しかけると、品物と交換してくれる */
public class MerchantEntity extends KobitoEntity {

    public MerchantEntity(EntityType<? extends MerchantEntity> type, Level level) {
        super(type, level);
    }

    private ItemStack randomGoods() {
        return switch (getRandom().nextInt(10)) {
            case 0 -> new ItemStack(Items.BREAD, 4);
            case 1 -> new ItemStack(Items.COOKED_BEEF, 3);
            case 2 -> new ItemStack(Items.IRON_INGOT, 3);
            case 3 -> new ItemStack(Items.GOLDEN_APPLE, 1);
            case 4 -> new ItemStack(Items.ARROW, 16);
            case 5 -> new ItemStack(Items.CAKE, 1);
            case 6 -> new ItemStack(ModItems.GRENADE.get(), 3);
            case 7 -> new ItemStack(Items.FIREWORK_ROCKET, 4);
            case 8 -> new ItemStack(Items.EXPERIENCE_BOTTLE, 4);
            default -> new ItemStack(ModItems.KOBITO_GUN.get(), 1);
        };
    }

    @Override
    protected void addWorkGoals() {
        this.goalSelector.addGoal(1, new PanicGoal(this, 1.3));
        this.goalSelector.addGoal(2, new AvoidEntityGoal<>(this, SoldierEntity.class, 10.0f, 0.9, 1.25, this::isEnemy));
        this.goalSelector.addGoal(3, new AvoidEntityGoal<>(this, Monster.class, 8.0f, 0.9, 1.25));
    }

    @Override
    protected void setupEquipment(int color) {
        setItemSlot(EquipmentSlot.MAINHAND, new ItemStack(Items.EMERALD));
    }

    @Override
    public BlockPos homePos(Nation n) {
        Nation.Building m = n.nearestBuilding(BuildingType.MARKET, blockPosition());
        return m != null ? m.center() : n.corePos;
    }

    @Override
    protected double homeRadius() {
        return 8.0;
    }

    @Override
    protected String getTitle() {
        return "商人";
    }

    @Override
    protected String greeting(@Nullable Nation nation) {
        return "いらっしゃい！ エメラルドを持って話しかけてくれたら、いい品物と交換するよ！";
    }

    @Override
    protected boolean isGift(ItemStack stack) {
        return !stack.is(Items.EMERALD) && super.isGift(stack);
    }

    @Override
    protected InteractionResult mobInteract(Player player, InteractionHand hand) {
        ItemStack held = player.getItemInHand(hand);
        if (hand != InteractionHand.MAIN_HAND || !held.is(Items.EMERALD)) return super.mobInteract(player, hand);
        if (!level().isClientSide && level() instanceof ServerLevel sl) {
            if (!player.getAbilities().instabuild) held.shrink(1);
            ItemStack goods = randomGoods();
            Component goodsName = goods.getHoverName();
            if (!player.getInventory().add(goods)) player.drop(goods, false);
            Nation n = getNation();
            if (n != null) {
                n.money += 8;
                NationManager.get(sl).setDirty();
            }
            player.sendSystemMessage(Component.literal("<" + kobitoName + "> まいどあり！ ").append(goodsName)
                    .append(" ×" + goods.getCount() + " をどうぞ！")
                    .withStyle(Style.EMPTY.withColor(n == null ? 0xFFFFFF : n.color)));
            playSound(SoundEvents.VILLAGER_YES, 1.0f, 1.4f);
            sl.sendParticles(ParticleTypes.HAPPY_VILLAGER, getX(), getY() + 1.0, getZ(), 6, 0.3, 0.3, 0.3, 0.0);
            swing(InteractionHand.MAIN_HAND);
        }
        return InteractionResult.sidedSuccess(level().isClientSide);
    }
}
