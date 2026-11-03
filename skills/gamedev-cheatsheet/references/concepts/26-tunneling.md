# 26 · 隧穿（Tunneling）

> 物体一帧走的距离超过障碍厚度时，逐帧重叠检测在"墙前"和"墙后"都没看到它，于是直接穿过去。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/tunneling/

## 要解决什么

- 高速子弹/投射物穿过薄墙、地板、敌人。
- 帧率下降时移动物体突然"漏检"。
- 快速近战/冲刺穿过碰撞体。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 扫掠检测 | 从上一位置到新位置做 ray/shapecast | 点用 ray，有体积用球/胶囊 |
| 子步进 | 单步位移 < 物体尺寸的 1/2 | 步数 = ceil(位移 / 半径) |
| CCD | 高速刚体开启连续碰撞检测 | 引擎支持就优先用它 |
| 安全位置 | 命中点回退一个小 epsilon | 防止下一帧仍在墙内 |

## 实现骨架

```js
const next = position.addScaledVector(velocity, dt)
const hit = sweepShape(shape, position, next)   // 或 raycast + 半径
if (hit) {
  position.copy(hit.point.sub(hit.normal.scale(epsilon)))
  resolveImpact(hit)
} else {
  position.copy(next)
}
```

## 坑

- **提高渲染帧率当作修复**：物理采样率没变，低帧率机器上照旧穿。
- **只对子弹开 CCD**：玩家冲刺/快速平台同样会穿，按"速度 × 步长 vs 最小碰撞体厚度"统一判断。
- **子步进后不处理多次命中**：一步内撞两次只处理一次，出现"穿一半"。
- **扫掠用错形状**：点投射物用 ray 没问题，但角色/球体必须用体积扫掠，否则会切角穿缝。
- **穿透后仍施加伤害**：穿过去的目标不应再被判定命中。

## 自检

- 把子弹速度拉到 10× 最大速度，仍打中 1 cm 厚的墙。
- 掉到 10 fps 时也不穿地板。
- 撞墙后停在表面外，不嵌入、不抖动。

## 相关概念

[01 射线检测](01-raycasting.md) · [24 固定步长](24-fixed-timestep.md) · [21 命中框](21-hitbox-hurtbox.md)
