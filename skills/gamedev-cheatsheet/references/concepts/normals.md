# 法线（Normals）

> 垂直于表面、指向外侧的**单位向量**。光照拿它和光方向做点积，玩法代码拿它判断地面与反弹。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/normals/

## 要解决什么

- 光照：`dot(N, L)` 决定明暗。
- 地面判定：法线朝上的分量够不够大，决定"这算不算能站的斜坡"。
- 反弹：把速度沿法线镜像。
- 贴花/弹孔朝向：让装饰面贴合表面。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 可走斜坡 | `dot(N, up) ≥ 0.7` | 约 45°；0.5 ≈ 60°，按玩法调 |
| 反弹 | `v' = v - 2·(v·N)·N` | 完全弹性；要衰减就再乘恢复系数 |
| 法线来源 | 命中/碰撞回调的**世界法线** | 局部法线要先转到世界空间 |
| 精度 | 用前 `normalize()` | 插值后的法线长度会略小于 1 |

## 实现骨架

```js
const n = normalize(hit.worldNormal)
const walkable = dot(n, worldUp) >= Math.cos(maxSlopeRadians) // 45° → 0.707
const bounced  = velocity.sub(n.scale(2 * dot(velocity, n))).scale(restitution)
const decalQuat = quaternionFromUp(n)   // 贴花/脚印贴合表面
```

## 坑

- **把位置当法线**：法线经常和位置数值相近，混用会让光照/反弹全错。
- **非均匀缩放**：`scale(2, 1, 2)` 之后直接用模型矩阵变换法线会歪，必须用**逆转置矩阵**，变换后重新归一化。
- **平面着色 vs 平滑法线**：低模靠平滑法线"假装圆"，改描边/硬边时要确认法线来源。
- **只看法线的 Y 分量**：世界坐标系 Y 轴不一定朝上（有些引擎 Z 向上），写死 `n.y` 会出错。

## 自检

- 站在 44° 斜坡上能走、46° 会滑（或按你设定的阈值）。
- 小球落地后反弹方向关于法线对称，且不陷入地面。
- 光照在平面与曲面交界处没有黑边/亮边。

## 相关概念

[射线检测](raycasting.md) · [片元着色器](fragment-shader.md) · [深度打架](z-fighting.md) · [四元数](quaternions.md)
