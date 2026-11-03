# 03 · 细节层级（Level of Detail, LOD）

> 远处物体只占几个像素，却还在画完整网格——LOD 按距离/屏幕占比换成更省的版本。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/level-of-detail/

## 要解决什么

- 远景道具/植被的三角面与顶点开销。
- 大场景同屏面数爆掉，GPU 顶点阶段吃满。
- 视距边缘的物体只需要轮廓，不需要细节。

## 参数起点

| 档位 | 面数占比 | 切换（以屏幕占比或距离为准） |
| --- | --- | --- |
| L0 近 | 100% | 通常 < 15–20% 屏高 |
| L1 中 | ~30% | 中距离 |
| L2 远 | ~10% | 只保留轮廓 |
| 迟滞带 | 每档 ±10% | 防止在阈值上反复跳级 |

判定优先用**投影后尺寸**（包围球半径 / 距离 × 焦距），比纯距离更贴合不同 FOV 与分辨率。

## 实现骨架

```js
const coverage = projectedRadius(object, camera) // 像素或 NDC
if (coverage > t0) level = 0
else if (coverage > t1) level = 1
else level = 2
// 迟滞：只有超过阈值 ±band 才换档
if (Math.abs(coverage - thresholds[level]) < band) keep(level)
setVisibleMesh(object, level)
object.animation.enabled = level <= 1   // 被隐藏的档位别继续 CPU 更新
```

## 坑

- **换档闪烁（popping）**：没有迟滞带，或各档轮廓差太多；加迟滞带并让轮廓对齐。
- **隐藏的档位还在跑动画/骨骼**：省的是 GPU，CPU 反而没省；关掉被隐藏级别的更新。
- **阴影没跟着换**：远处用 L2 渲染但阴影仍用 L0，等于白省；阴影投射也要分档。
- **只在编辑器里测**：真实视距与相机运动下再确认阈值，静止截图看不出跳变。

## 自检

- 绕着物体慢慢后退，换档处没有明显"轮廓变形"与闪烁。
- 换档时帧时间下降、且 CPU 侧动画时间同步下降。
- 阴影里也看不到跳变。

## 相关概念

[04 视锥剔除](04-frustum-culling.md) · [29 绘制调用](29-draw-calls.md) · [28 帧预算](28-frame-budget.md) · [34 区块流式加载](34-chunk-streaming.md)
