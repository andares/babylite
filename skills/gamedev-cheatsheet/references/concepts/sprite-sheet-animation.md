# 精灵表动画（Sprite Sheet Animation）

> 把一段动画的各帧排进同一张图的网格里，运行时每帧只换 UV 矩形，像翻页动画书一样播放。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/sprite-sheet-animation/

## 要解决什么

2D 角色、爆炸特效、动态 UI 图标常用序列帧表现。把全部帧放进一张精灵表（sprite sheet）后，
换帧只是改 UV 区域，不产生额外 draw call。按时间推进帧索引，画面才会在 60 / 120 / 144 Hz
屏幕上保持同样的播放速度。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 帧率 | 手绘 / 像素角色 8–12 fps；平滑特效 24–30 fps | 这是动画帧率，不是渲染帧率 |
| 驱动方式 | `floor(elapsed * fps) % frameCount` | 用累计时间算帧索引，不要每渲染帧 +1 |
| 网格换算 | 例：4 列 × 2 行共 8 帧 | `col = frame % cols`，`row = floor(frame / cols)` |
| 帧间距 padding | 每帧外留 1–2 px | 线性过滤 / mipmap 时防止取到邻格像素 |
| 一次性动画 | 播到末帧停住并上报完成 | 循环动画才对帧数取模 |

## 实现骨架

```js
elapsed += dt
const frame = Math.floor(elapsed * framesPerSecond) % frameCount
const col = frame % columns
const row = Math.floor(frame / columns)
const uvMin = [col / columns, row / rows]
const uvMax = [(col + 1) / columns, (row + 1) / rows]
drawQuad(sheet, uvMin, uvMax)
```

## 坑

- **每个渲染帧推进一帧**：120 Hz 屏幕上动画快一倍；必须按 `elapsed` 时间算。
- **线性过滤 / mipmap 渗到邻格**：格子边缘吃到旁边帧的颜色，给每帧留 1–2 px padding。
- **一次性动画没有停住**：攻击/受击动画播完要停在末帧并发出结束事件，不能继续循环。
- **把所有动画按同一帧率播**：不同特效可配置不同 fps（8–12 vs 24–30）。

## 自检

- 30 / 60 / 120 Hz 下动画播放速度一致。
- 帧边缘没有相邻格的像素渗出。
- 一次性动画播完停住且回调只触发一次。
- 换帧不增加 draw call（共用同一张纹理）。

## 相关概念

[纹理图集](texture-atlas.md) · [Delta Time](delta-time.md) · [纹理过滤](texture-filtering.md)
