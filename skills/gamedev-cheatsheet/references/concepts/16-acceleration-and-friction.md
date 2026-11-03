# 16 · 加速度与摩擦（Acceleration and Friction）

> 让速度逐帧靠近目标速度，而不是一帧就设成最大；松手/反向时按不同速率减速。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/acceleration-and-friction/

## 要解决什么

- 角色移动像"开关"，起步/停止都没有重量。
- 转身是瞬间镜像，缺乏惯性。
- 空中与地面用同一套加速，跳跃失去操作空间。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 到满速时间 | 0.1–0.2 s | 平台跳跃普遍偏快 |
| 松手停止 | ~0.1 s | 太慢会觉得"滑冰" |
| 反向减速 | 2× 停止速率 | 转身手感干脆 |
| 空中 | 地面速率的 50%（或更低） | 保留空中微调但不失控 |
| 单位 | 单位/秒² | 所有速率都乘 `dt` |

## 实现骨架

```js
const target = inputAxis * maxSpeed
let rate = inputAxis !== 0 ? accel : decel
if (target * velocity.x < 0) rate = reversalRate   // 输入与当前速度相反
velocity.x = moveTowards(velocity.x, target, rate * dt)
```

`moveTowards(v, target, maxDelta)` = 朝目标最多走 `maxDelta`，不会过冲；
比 `lerp(v, target, k)` 更可控（后者永远到不了目标，且速率随帧率变）。

## 坑

- **把引擎的 damping 当摩擦**：很多引擎的 friction/damping 是"每秒保留百分比"，与"每秒减多少"不是一回事。
- **地面与空中同一套参数**：空中能瞬间反向，跳跃就变成"空中悬停"。
- **速率写死成每帧值**：帧率一变加速度就变。
- **忽略斜坡/外力**：下坡时目标速度不该由输入独占，重力分量要参与。
- **只用 lerp 系数**：低帧率下加速变慢，且永远差一点到不了满速。

## 自检

- 从静止到满速的时长与设定一致（30/144 fps 对比）。
- 反向输入时先减速再反向，没有瞬间镜像。
- 空中控制明显弱于地面，但不会完全失控。

## 相关概念

[09 Delta Time](09-delta-time.md) · [10 土狼时间](10-coyote-time.md) · [25 转向行为](25-steering-behaviors.md) · [24 固定步长](24-fixed-timestep.md)
