package com.kobito.kingdom.entity;

import com.kobito.kingdom.registry.ModEntities;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.projectile.ThrowableItemProjectile;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.EntityHitResult;
import net.minecraft.world.phys.HitResult;

/** 銃の弾。まっすぐ飛んで、当たるとダメージ。味方の小人には当たらない */
public class BulletEntity extends ThrowableItemProjectile {
    private float damage = 4.0f;
    /** 撃った国（同じ国の小人には当たらない） */
    private int nationId = -1;

    public BulletEntity(EntityType<? extends BulletEntity> type, Level level) {
        super(type, level);
    }

    public BulletEntity(Level level, LivingEntity shooter, float damage) {
        super(ModEntities.BULLET.get(), shooter, level);
        this.damage = damage;
        if (shooter instanceof KobitoEntity k) this.nationId = k.getNationId();
    }

    /** 軍事基地の機関銃から撃つ弾 */
    public BulletEntity(Level level, double x, double y, double z, int nationId, float damage) {
        super(ModEntities.BULLET.get(), x, y, z, level);
        this.damage = damage;
        this.nationId = nationId;
    }

    @Override
    protected Item getDefaultItem() {
        return Items.IRON_NUGGET;
    }

    @Override
    protected float getGravity() {
        return 0.0f;
    }

    @Override
    public void tick() {
        super.tick();
        if (!level().isClientSide && tickCount > 40) discard();
    }

    @Override
    protected boolean canHitEntity(Entity target) {
        if (!super.canHitEntity(target)) return false;
        Entity owner = getOwner();
        // 同じ国の小人や、撃った人が乗っている乗り物には当たらない
        if (target instanceof KobitoEntity t && nationId >= 0 && nationId == t.getNationId()) return false;
        if (target instanceof ArmyVehicleEntity v && nationId >= 0 && nationId == v.getNationId()) return false;
        return owner == null || !owner.isPassengerOfSameVehicle(target);
    }

    @Override
    protected void onHitEntity(EntityHitResult hit) {
        super.onHitEntity(hit);
        Entity target = hit.getEntity();
        target.hurt(damageSources().thrown(this, getOwner()), damage);
        target.invulnerableTime = 0; // 連続で当たるように
    }

    @Override
    protected void onHit(HitResult result) {
        super.onHit(result);
        if (level() instanceof ServerLevel sl) {
            sl.sendParticles(ParticleTypes.CRIT, getX(), getY(), getZ(), 4, 0.05, 0.05, 0.05, 0.1);
            discard();
        }
    }

    @Override
    public void addAdditionalSaveData(CompoundTag tag) {
        super.addAdditionalSaveData(tag);
        tag.putFloat("Damage", damage);
        tag.putInt("NationId", nationId);
    }

    @Override
    public void readAdditionalSaveData(CompoundTag tag) {
        super.readAdditionalSaveData(tag);
        if (tag.contains("Damage")) damage = tag.getFloat("Damage");
        if (tag.contains("NationId")) nationId = tag.getInt("NationId");
    }
}
