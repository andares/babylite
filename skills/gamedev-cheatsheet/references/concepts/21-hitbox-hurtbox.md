# 21 · 命中框与受击框（Hitbox / Hurtbox）

> hitbox 是"能打到哪"，只在攻击有效帧开启；hurtbox 是"哪里会被打到"，一直在。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/hitbox-hurtbox/

## 要解决什么

- 攻击判定与精灵图形不贴合，打不到"看着能打到"的人。
- 一次挥击对同一目标扣多段血。
- 蹲下/闪避时应该打空，但判定框没变。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 攻击有效帧 | 前摇之后、后摇之前（如 4–8 帧） | 动画事件驱动的开关 |
| 判定形状 | 胶囊/矩形，手工摆放 | 比精灵包围盒准确得多 |
| 单次命中集 | 每次挥击一份 `hitTargets` 集合 | 每挥一次清空，不是每帧 |
| 受击框 | 随姿态变化（蹲/闪/受击） | 与动画同步更新 |
| 调试可视化 | 开发期常开 | 判定问题 90% 靠看一眼就能定位 |

## 实现骨架

```js
if (attack.isActive) {
  for (const target of overlaps(attack.hitbox, world.hurtboxes)) {
    if (attack.hitTargets.has(target)) continue
    applyHit(target)
    attack.hitTargets.add(target)
  }
}
// 新的挥击开始时：attack.hitTargets.clear()
```

## 坑

- **用精灵包围盒当判定**：空白区域也算命中，手感"莫名其妙"。
- **每帧清空命中集**：同一次挥击在多帧内重复命中（尤其身体重叠时）。
- **hitbox 常开**：站着不动也在输出伤害。
- **受击框不随动画更新**：角色蹲下但 hurtbox 还是站姿，视觉与判定不符。
- **判定与物理耦合**：把伤害写进碰撞回调里，遇到触发器/踩踏/穿过时行为不可控。

## 自检

- 逐帧可视化：有效帧才有 hitbox，命中后该目标不再被同一挥击命中。
- 蹲下/翻滚时攻击从上方掠过（hurtbox 已更新）。
- 精灵与判定框的偏差在可接受范围内。

## 相关概念

[18 无敌帧](18-invincibility-frames.md) · [17 命中冻结](17-hit-stop.md) · [01 射线检测](01-raycasting.md) · [30 空间划分](30-spatial-partitioning.md)
