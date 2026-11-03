# 29 · 绘制调用（Draw Calls）

> 每次"同一个网格 + 同一个材质"的提交算一批；换网格、换材质、换贴图都会断批。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/draw-calls/

## 要解决什么

- 同屏几百个相同箱子，CPU 提交开销压过 GPU。
- 明明面数不高，却在移动端掉帧（提交/状态切换瓶颈）。
- 静态场景被拆成大量小物件，每个都有自己的材质实例。

## 参数起点

| 手段 | 适用 | 代价 |
| --- | --- | --- |
| GPU 实例化 | 同网格 + 同材质，数百份 | 每实例需变换缓冲；逐实例数据要打包 |
| 静态合批 | 不动、同材质的场景物件 | 失去单体剔除与单体交互 |
| 纹理图集 | 精灵/UI/小道具 | 见 [33](33-texture-atlas.md) |
| 合并材质 | 把多个材质合成一个（通道打包） | 前期制作成本 |
| 参考线 | 移动端数百批、桌面数千批 | 数字随平台差异很大，以实测为准 |

## 实现骨架

```js
// 实例化：一份网格 + 一份材质 + N 个变换
for (const instance of visibleInstances) transforms.push(instance.worldMatrix)
instanceBuffer.upload(transforms)
drawInstanced(mesh, material, transforms.length)

// 静态合批：把同材质的静态网格烘成一个
const merged = mergeStaticByMaterial(staticMeshes)
```

## 坑

- **合批与剔除冲突**：把整个关卡合成一个网格，视锥剔除就失效了；按空间分组合并。
- **每实例一个材质实例**：颜色/参数微调导致断批；用实例属性（per-instance color）替代。
- **省了 draw call 但没省其他**：三角面、着色器复杂度、透明过度绘制都不受影响。
- **透明物体排序**：合批后无法单独排序，半透明会出现错误遮挡。
- **阴影 pass 再来一遍**：阴影投射物体同样要考虑合批/实例化。

## 自检

- 场景统计里 draw call 数从数百降到个位/十位数。
- 帧时间随之下降（若没降，瓶颈在别处）。
- 剔除仍有效（远处的合批组能被整组跳过）。

## 相关概念

[33 纹理图集](33-texture-atlas.md) · [04 视锥剔除](04-frustum-culling.md) · [28 帧预算](28-frame-budget.md) · [31 过度绘制](31-overdraw.md)
