# 23 · 粒子系统（Particle System）

> 一个发射器 + 一小组参数（速率、寿命、方向散布、速度、重力、阻力）生出大量短命精灵。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/particle-system/

## 要解决什么

- 火花、烟、雨、彩带、命中碎屑——同一套代码换参数复用。
- 希望"发射量"稳定，不随帧率变化。
- 粒子一多就掉帧或内存抖动。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 发射率 | 个/秒（如 60） | 用 `spawnBudget += rate * dt` 累积 |
| 寿命 | 区间（如 0.4–0.8 s） | 每颗粒子随机取，避免整齐消失 |
| 初始速度 | 区间 + 方向锥角 | 锥角用 `randomInsideCone` |
| 重力/阻力 | 重力 m/s²；阻力按 `v *= exp(-k·dt)` | 阻力别用每帧百分比 |
| 大小/透明度 | 曲线随生命进度 | `t = age / life` |
| 上限 | 活跃粒子上限 + 池 | 保证最坏情况预算 |

## 实现骨架

```js
spawnBudget += rate * dt
while (spawnBudget >= 1) {
  const p = pool.acquire()
  if (!p) break
  p.reset(origin, randomDir(cone), rand(minSpeed, maxSpeed), rand(minLife, maxLife))
  spawnBudget -= 1
}

for (const p of active) {
  p.velocity.y -= gravity * dt
  p.velocity.scale(Math.exp(-drag * dt))
  p.position.addScaledVector(p.velocity, dt)
  p.age += dt
  p.size = sizeCurve(p.age / p.life)
  if (p.age >= p.life) pool.release(p)
}
```

## 坑

- **按帧生成固定数量**：帧率越高粒子越密，低帧率下又太稀。
- **不做上限**：叠三四个特效就上千粒子，直接卡死；上限 + 池 + 质量档位。
- **忽略过度绘制**：大尺寸半透明粒子是填充率杀手（见 [31](31-overdraw.md)）。
- **粒子参与碰撞/物理**：通常不需要，按需才做（否则成本翻倍）。
- **寿命用帧计数**：暂停/时间缩放时行为异常。

## 自检

- 30 与 144 fps 下发射密度一致（同时间内的粒子数）。
- 最坏情况下活跃粒子数触及上限但帧时间可控。
- 暂停游戏时粒子冻结，恢复后继续。

## 相关概念

[19 对象池](19-object-pooling.md) · [31 过度绘制](31-overdraw.md) · [06 广告牌](06-billboarding.md) · [13 挤压拉伸](13-squash-and-stretch.md)
