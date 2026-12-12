package com.kobito.kingdom.event;

import com.kobito.kingdom.entity.KobitoEntity;
import net.minecraft.world.entity.ai.goal.target.NearestAttackableTargetGoal;
import net.minecraft.world.entity.monster.AbstractIllager;
import net.minecraft.world.entity.monster.AbstractSkeleton;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraftforge.event.entity.EntityJoinLevelEvent;

/** マイクラ全体のできごと：ゾンビ・ガイコツ・盗賊（略奪者）が小人を襲うようにする */
public class WorldEvents {

    public static void onJoin(EntityJoinLevelEvent event) {
        if (event.getLevel().isClientSide()) return;
        if (event.getEntity() instanceof Monster m
                && (m instanceof Zombie || m instanceof AbstractSkeleton || m instanceof AbstractIllager)) {
            m.targetSelector.addGoal(3, new NearestAttackableTargetGoal<>(m, KobitoEntity.class, 10, true, false,
                    e -> e instanceof KobitoEntity k && k.getNationId() >= 0));
        }
    }
}
