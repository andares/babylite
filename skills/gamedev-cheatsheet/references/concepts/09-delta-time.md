# 09 · Delta Time（帧间隔）

> 上一帧花了多少**秒**。所有速度乘它，游戏在 30 fps 与 240 fps 下才是同一个游戏。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/delta-time/

## 要解决什么

- 帧率变化时速度、跳跃高度、计时器全部漂移。
- 高刷新率下动画变快、低帧率下变慢。
- 用固定 lerp 系数做平滑，结果随帧率不同。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 速度单位 | 单位/秒 | 位移 = `velocity * dt` |
| dt | 秒（`frameMs / 1000`） | 别混用毫秒与秒 |
| dt 上限 | ~0.05 s | 一次长帧不能让人瞬移；也避免物理爆炸 |
| 指数平滑 | `1 - exp(-k * dt)` | 替代固定系数 `lerp(a, b, 0.1)` |
| 计时器 | `timer -= dt`，夹到 0 | 冷却、无敌帧、爆发窗口统一 |

## 实现骨架

```js
const dt = Math.min(frameSeconds, 0.05)
position.addScaledVector(velocity, dt)
cooldown = Math.max(0, cooldown - dt)

// 平滑跟随：k 越大越"硬"
const t = 1 - Math.exp(-k * dt)
camera.position.lerp(target, t)
```

被 clamp 掉的时间是**真的丢了**：需要"补时间"的模拟（物理、连招计时）走固定步长累加器（见 [24](24-fixed-timestep.md)）。

## 坑

- **乘了两次 dt**：加速度 `a * dt * dt` 与位移 `v * dt` 混淆，或把已经积分的量再乘一次。
- **每帧减固定值**：冷却、无敌帧、抖动衰减按帧递减，帧率一变全错。
- **dt 不设上限**：切后台回来一次 2 s 的 dt，角色直接穿过整张地图。
- **把毫秒当秒**：重力 9.8 与 9800 的差一个 1000 倍，症状是"物体像火箭"或"像月球"。
- **暂停/时间缩放时用同一个 dt**：UI、菜单、受击冻结计时要用不受缩放影响的时钟。

## 自检

- 锁 30 / 60 / 144 fps 各跑一遍，跳跃高度与移动距离一致（误差 < 1–2%）。
- 切后台 5 s 回来，角色没有穿墙/瞬移。
- 冷却显示的秒数与实际一致。

## 相关概念

[24 固定步长](24-fixed-timestep.md) · [16 加速度与摩擦](16-acceleration-and-friction.md) · [11 缓动](11-easing.md) · [28 帧预算](28-frame-budget.md)
