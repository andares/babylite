# 24 · 固定步长（Fixed Timestep）

> 物理/模拟按恒定 1/60 s 推进，渲染按实际帧长画，并在两次物理状态之间插值。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/fixed-timestep/

## 要解决什么

- 可变 `dt` 下积分误差不稳，弹簧/堆叠物体在长帧时"炸开"。
- 同一次操作在不同帧率下结果不同（回放、联机、可重复性）。
- 物理与渲染耦合，掉帧直接改变物理行为。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 步长 | 1/60 s（0.0166） | 快速物体会更小（1/120） |
| 帧时长上限 | 0.25 s | 防止切后台后疯狂追帧 |
| 追帧预算 | 每帧最多 N 步（如 5） | 超了要丢时间或降速，策略显式 |
| 渲染插值 | `alpha = accumulator / step` | 在 `previous` 与 `current` 之间插值 |
| 确定性 | 固定步长是前提，不是保证 | 浮点、迭代顺序、平台差异仍会破坏 |

## 实现骨架

```js
accumulator += Math.min(frameSeconds, 0.25)
let steps = 0
while (accumulator >= step && steps < maxSteps) {
  previous = current.slice()
  current = simulate(current, step)
  accumulator -= step
  steps++
}

const alpha = accumulator / step
render(lerp(previous, current, alpha))
```

## 坑

- **物理按渲染帧跑**：`dt` 一变，弹跳高度/堆叠稳定性全变。
- **while 不设上限**：卡了一次之后每帧都追不上，进入"死亡螺旋"。
- **不插值**：固定 60 Hz 物理配 144 Hz 渲染，画面卡顿感（抖动）。
- **把 UI/相机也塞进固定步**：UI 动效会掉到 60 Hz，且输入延迟变大。
- **以为固定步长 = 完全确定性**：跨平台仍需定长浮点/定点方案。

## 自检

- 帧率剧烈波动时，同一操作的物理结果一致。
- 144 Hz 屏幕上物体移动平滑、无台阶感。
- 长时间卡顿后不会连续追帧导致更卡。

## 相关概念

[09 Delta Time](09-delta-time.md) · [26 隧穿](26-tunneling.md) · [28 帧预算](28-frame-budget.md)
