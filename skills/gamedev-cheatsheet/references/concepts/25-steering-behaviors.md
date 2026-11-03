# 25 · 转向行为（Steering Behaviors）

> 每帧算一个"期望速度"，把差值（转向力）加到速度上，并限制加速度与最大速度。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/steering-behaviors/

## 要解决什么

- 单位追目标时全速冲过、来回翻转、贴到同一点。
- 一群单位挤在一起，没有排队或保持距离的感觉。
- 需要在没有完整寻路的情况下做局部避让。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 最大速度 | 由单位类型定 | 先限速，再限加速度 |
| 最大转向力 | ~4 × maxSpeed / s | 越大越"急"，越小越"重" |
| 到达减速半径 | ~4 个单位宽度 | 进入半径后期望速度按距离比例下降 |
| 分离距离 | ~2 个单位宽度 | 距离越近推力越大 |
| 组合 | 各行为加权求和后 clamp | 权重决定"想追"还是"想散" |

## 实现骨架

```js
function seek(target) {
  const desired = normalize(target.sub(position)).scale(maxSpeed)
  return clampLength(desired.sub(velocity), maxForce)   // 转向力
}

function arrive(target, slowingRadius) {
  const toTarget = target.sub(position)
  const d = toTarget.length()
  const speed = maxSpeed * Math.min(1, d / slowingRadius)
  return clampLength(toTarget.normalize().scale(speed).sub(velocity), maxForce)
}

velocity = clampLength(velocity.add(steering.scale(dt)), maxSpeed)
position.addScaledVector(velocity, dt)
```

## 坑

- **只限速度不限加速度**：单位瞬间转向，看起来像瞬移。
- **不做 arrive**：目标处反复过冲，画面像抽搐。
- **分离力和吸引力争斗**：权重不调会出现"抖动的小团体"。
- **拿转向替代寻路**：遇到凹形障碍会被卡住（局部最小），需要 A* 或导航网格配合。
- **帧率相关的转向**：`steering * dt` 忘了乘，帧率越高转得越快。

## 自检

- 单位接近目标时平滑减速并停住，不来回摆。
- 群体移动时保持间距，不挤成一点。
- 在走廊/门口这类狭窄处不会剧烈抖动。

## 相关概念

[22 寻路](22-pathfinding.md) · [16 加速度与摩擦](16-acceleration-and-friction.md) · [30 空间划分](30-spatial-partitioning.md)
