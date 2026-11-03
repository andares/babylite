# 01 · 射线检测（Raycasting）

> 从一点沿一个方向发一条**没有厚度**的线，返回最近命中：命中点、距离、表面法线。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/raycasting/

## 要解决什么

- 即时命中武器（hitscan）：扣扳机当场判定，不生成飞行物。
- 鼠标/触摸点选单位、地面探针（脚下是否还有地）、视线遮挡（能不能看见目标）。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 方向 | 单位向量 | 未归一化时 `maxDistance` 的物理含义就错了 |
| 最大距离 | 按玩法给（枪 100 单位） | 永远给有限值，别用无穷远 |
| 层掩码 | 排除射手自身与触发器层 | 否则第一帧就打到自己或空气墙 |
| 命中信息 | `point` / `normal` / `distance` / `collider` | 特效放 `point`，朝向用 `normal` |

## 实现骨架

```js
const dir = normalize(target).sub(origin)
const hit = world.raycast(origin, dir, maxDistance, mask)
if (hit) {
  spawnImpact(hit.point, hit.normal)   // 贴花 / 火花
  applyDamage(hit.collider, damage)    // 射线只是查询，伤害是你加的
}
```

需要"有一定宽度"的检测（角色钻过缝隙、子弹有半径）时换 **shape cast**（球/胶囊扫掠），
它返回的是"能放到多近"，不是一条线穿过了什么。

## 坑

- **方向没归一化**：`maxDistance` 变成"沿方向向量的多少倍"，不同目标距离表现不一致。
- **不排除自己**：射线起点在碰撞体内部时，第一命中就是自己。
- **每帧重新算一堆射线**：视线判断这类可降频（每 3–5 帧一次），不必每帧全量。
- **把射线当物理**：射线不会推动刚体，也不会自动触发伤害/音效，语义要自己补。
- **薄目标漏检**：射线对"面"有效，对极薄的衣角可能擦过；重要判定配合 shapecast。

## 自检

- 朝脚下发射，能返回地面法线且 `distance` 与场景尺度吻合。
- 朝自己发射，不会命中自己。
- 目标在最大距离之外时返回空，且不会"打穿"整张地图。

## 相关概念

[02 法线](02-normals.md) · [26 隧穿](26-tunneling.md) · [21 命中框](21-hitbox-hurtbox.md) · [30 空间划分](30-spatial-partitioning.md)
