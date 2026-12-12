package com.kobito.kingdom.item;

import com.kobito.kingdom.entity.BulletEntity;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResultHolder;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.Vec3;

/** M4A1：兵士が持っている銃。プレイヤーも右クリックで撃てる（弾はいらない）。持つと両手でかまえる */
public class KobitoGunItem extends Item {
    public static final float PLAYER_DAMAGE = 5.0f;

    public KobitoGunItem(Properties properties) {
        super(properties);
    }

    /** プレイヤーが持ったときも、両手でかまえるポーズにする */
    @Override
    public void initializeClient(java.util.function.Consumer<net.minecraftforge.client.extensions.common.IClientItemExtensions> consumer) {
        consumer.accept(new net.minecraftforge.client.extensions.common.IClientItemExtensions() {
            @Override
            public net.minecraft.client.model.HumanoidModel.ArmPose getArmPose(LivingEntity entity, InteractionHand hand, ItemStack stack) {
                return net.minecraft.client.model.HumanoidModel.ArmPose.CROSSBOW_HOLD;
            }
        });
    }

    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (!level.isClientSide) {
            Vec3 look = player.getLookAngle();
            shoot(level, player, look.x, look.y, look.z, PLAYER_DAMAGE, 0.5f);
            stack.hurtAndBreak(1, player, p -> p.broadcastBreakEvent(hand));
        }
        player.getCooldowns().addCooldown(this, 8);
        return InteractionResultHolder.sidedSuccess(stack, level.isClientSide);
    }

    /** 弾を1発撃つ（プレイヤーも兵士もこれを使う） */
    public static void shoot(Level level, LivingEntity shooter, double dx, double dy, double dz, float damage, float inaccuracy) {
        BulletEntity bullet = new BulletEntity(level, shooter, damage);
        bullet.setPos(shooter.getX(), shooter.getEyeY() - 0.1, shooter.getZ());
        bullet.shoot(dx, dy, dz, 2.6f, inaccuracy);
        level.addFreshEntity(bullet);
        level.playSound(null, shooter.getX(), shooter.getY(), shooter.getZ(),
                SoundEvents.FIREWORK_ROCKET_BLAST, SoundSource.HOSTILE, 0.7f, 1.6f + level.random.nextFloat() * 0.3f);
        if (level instanceof ServerLevel sl) {
            Vec3 dir = new Vec3(dx, dy, dz).normalize().scale(0.6);
            sl.sendParticles(ParticleTypes.SMOKE, shooter.getX() + dir.x, shooter.getEyeY() - 0.1 + dir.y,
                    shooter.getZ() + dir.z, 3, 0.03, 0.03, 0.03, 0.01);
        }
    }
}
