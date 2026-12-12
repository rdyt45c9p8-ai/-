package com.kobito.kingdom.entity;

import com.kobito.kingdom.registry.ModItems;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundAddEntityPacket;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.MoverType;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.Vec3;
import org.jetbrains.annotations.Nullable;

/**
 * カメラドローン：右クリックで乗ると、見ている方向へ空を飛べる。空から自分の国のジオラマをながめられる。
 * 前後左右キーで移動、ジャンプで上昇、スプリント（ダッシュ）キーで下降、スニークで降りる。
 * 降りるとゆっくり落ちる効果がつくので、落ちてもけがをしない。
 */
public class DroneEntity extends Entity {
    private static final double SPEED = 0.45;

    public DroneEntity(EntityType<? extends DroneEntity> type, Level level) {
        super(type, level);
        this.setNoGravity(true);
    }

    @Override
    protected void defineSynchedData() {
    }

    @Override
    public InteractionResult interact(Player player, InteractionHand hand) {
        if (player.isSecondaryUseActive()) {
            // スニーク＋右クリックで、ドローンをしまう
            if (!level().isClientSide && !isVehicle()) {
                ItemStack item = new ItemStack(ModItems.CAMERA_DRONE.get());
                if (!player.getInventory().add(item)) spawnAtLocation(item);
                discard();
            }
            return InteractionResult.sidedSuccess(level().isClientSide);
        }
        if (!isVehicle()) {
            if (!level().isClientSide) player.startRiding(this);
            return InteractionResult.sidedSuccess(level().isClientSide);
        }
        return InteractionResult.PASS;
    }

    @Override
    public boolean hurt(DamageSource source, float amount) {
        if (isInvulnerableTo(source) || level().isClientSide || isRemoved()) return false;
        if (source.getEntity() instanceof Player p && !isVehicle()) {
            if (!p.getAbilities().instabuild) spawnAtLocation(new ItemStack(ModItems.CAMERA_DRONE.get()));
            discard();
            return true;
        }
        return false;
    }

    @Nullable
    @Override
    public LivingEntity getControllingPassenger() {
        return getFirstPassenger() instanceof Player p ? p : null;
    }

    @Override
    public void tick() {
        super.tick();
        LivingEntity rider = getControllingPassenger();
        if (rider instanceof Player p && isControlledByLocalInstance()) {
            float[] in = com.kobito.kingdom.client.DroneInput.read(p);   // 前後, 左右, 上下
            float yaw = p.getYRot() * ((float) Math.PI / 180f);
            Vec3 fwd = new Vec3(-Math.sin(yaw), 0, Math.cos(yaw));
            Vec3 side = new Vec3(Math.cos(yaw), 0, Math.sin(yaw));
            Vec3 want = fwd.scale(in[0]).add(side.scale(in[1])).scale(SPEED).add(0, in[2] * SPEED * 0.8, 0);
            setDeltaMovement(getDeltaMovement().scale(0.6).add(want.scale(0.4)));
            setYRot(p.getYRot());
            move(MoverType.SELF, getDeltaMovement());
        } else if (rider == null && !level().isClientSide) {
            // だれも乗っていないときは、その場でゆっくり止まる
            setDeltaMovement(getDeltaMovement().scale(0.8));
            if (getDeltaMovement().lengthSqr() > 1e-4) move(MoverType.SELF, getDeltaMovement());
        }
        if (level().isClientSide && isVehicle() && tickCount % 3 == 0) {
            level().addParticle(net.minecraft.core.particles.ParticleTypes.CLOUD, getX(), getY() - 0.1, getZ(), 0, -0.05, 0);
        }
        if (!level().isClientSide && isVehicle() && tickCount % 40 == 0) {
            level().playSound(null, getX(), getY(), getZ(), SoundEvents.BEE_LOOP, SoundSource.NEUTRAL, 0.3f, 1.8f);
        }
    }

    /** 乗っている人の位置（ドローンの少し上） */
    @Override
    public double getPassengersRidingOffset() {
        return 0.2;
    }

    /** 降りたら、ゆっくり落ちる効果をつける */
    @Override
    protected void removePassenger(Entity passenger) {
        super.removePassenger(passenger);
        if (!level().isClientSide && passenger instanceof LivingEntity le) {
            le.addEffect(new MobEffectInstance(MobEffects.SLOW_FALLING, 400, 0, false, false, true));
            le.fallDistance = 0;
        }
    }

    @Override
    public boolean isPickable() {
        return !isRemoved();
    }

    @Override
    public boolean canBeCollidedWith() {
        return false;
    }

    @Override
    public boolean isPushable() {
        return false;
    }

    @Override
    public ItemStack getPickResult() {
        return new ItemStack(ModItems.CAMERA_DRONE.get());
    }

    @Override
    protected void readAdditionalSaveData(CompoundTag tag) {
    }

    @Override
    protected void addAdditionalSaveData(CompoundTag tag) {
    }

    @Override
    public Packet<ClientGamePacketListener> getAddEntityPacket() {
        return new ClientboundAddEntityPacket(this);
    }
}
