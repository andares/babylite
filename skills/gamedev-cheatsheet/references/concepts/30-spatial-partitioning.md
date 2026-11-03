# 30 · 空间划分（Spatial Partitioning）

> 用网格/树把"两两检测"变成"只测附近"，碰撞从 O(n²) 降到接近 O(n)。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/spatial-partitioning/

## 要解决什么

- 对象数量一多，碰撞/邻近查询的成对检测爆炸（48 个对象 1128 对；1000 个约 50 万对）。
- 弹幕、单位、掉落物同时存在时 CPU 被扫掠吃满。
- 需要"附近有哪些敌人/子弹"这类查询。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 网格边长 | ≈ 2 × 最大物体尺寸 | 太小物体跨多格，太大单格过挤 |
| 重建频率 | 每帧重建（动态）或增量更新 | 上千动态物体时重建也可能贵 |
| 查询范围 | 邻格 3×3（2D）/ 3×3×3（3D） | 取决于查询半径与格边长 |
| 候选去重 | 每对只测一次 | 跨格物体否则会重复计数 |
| 结构选择 | 均匀网格（分布均匀）/ 四叉树、BVH（分布不均） | 先做网格，不够再上树 |

## 实现骨架

```js
grid.clear()
for (const o of objects) {
  const cell = floor(o.position / cellSize)
  grid.add(cell, o)
}

for (const cell of cellsOverlapping(queryBounds)) {
  for (const candidate of grid.get(cell)) {
    if (seen(candidate)) continue
    markSeen(candidate)
    exactTest(query, candidate)     // 窄相位：网格只是粗筛
  }
}
```

## 坑

- **把网格当碰撞检测**：格内对象仍需精确形状测试，否则会"隔空命中"。
- **跨格物体只注册一格**：靠近边界时漏检；注册到所有覆盖的格子。
- **重复配对**：A-B 与 B-A 各测一次，结果双倍（伤害翻倍）；按 id 去重。
- **格子尺寸写死**：物体尺寸变化很大时效率骤降；按最大物体/查询半径定。
- **对静态物体每帧重建**：静态内容建一次，动态内容单独维护。

## 自检

- 相同场景下候选对数量从 O(n²) 降到接近 O(n)。
- 边界/跨格物体不漏检、不重复命中。
- 对象数量翻倍时帧时间近似线性增长。

## 相关概念

[21 命中框](21-hitbox-hurtbox.md) · [25 转向行为](25-steering-behaviors.md) · [04 视锥剔除](04-frustum-culling.md)
