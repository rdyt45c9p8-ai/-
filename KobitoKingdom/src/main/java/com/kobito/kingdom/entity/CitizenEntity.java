package com.kobito.kingdom.entity;

import com.kobito.kingdom.nation.Nation;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.ai.goal.AvoidEntityGoal;
import net.minecraft.world.entity.ai.goal.PanicGoal;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;

/** 市民：国でくらして税金（お金）をおさめる */
public class CitizenEntity extends KobitoEntity {
    private static final String[] LINES = {
            "今日もいい天気だね！",
            "税金はちゃんとおさめてるよ。",
            "大統領は元気かな？",
            "となりの国とは仲よくしたいなあ。",
            "空港ができたら飛行機に乗ってみたい！"
    };

    public CitizenEntity(EntityType<? extends CitizenEntity> type, Level level) {
        super(type, level);
    }

    @Override
    protected void addWorkGoals() {
        this.goalSelector.addGoal(1, new PanicGoal(this, 1.3));
        this.goalSelector.addGoal(2, new AvoidEntityGoal<>(this, SoldierEntity.class, 10.0f, 0.9, 1.25, this::isEnemy));
        this.goalSelector.addGoal(3, new AvoidEntityGoal<>(this, Monster.class, 8.0f, 0.9, 1.25));
    }

    @Override
    protected String getTitle() {
        return "市民";
    }

    @Override
    protected String greeting(@Nullable Nation nation) {
        if (nation != null && nation.atWar()) return "戦争なんて早く終わってほしいよ…";
        return LINES[getRandom().nextInt(LINES.length)];
    }
}
