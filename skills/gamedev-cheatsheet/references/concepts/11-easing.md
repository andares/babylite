# 11 · 缓动（Easing）

> 把 0→1 的线性进度映射成曲线：减速入场、过冲回弹、原地弹一下。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/easing/

## 要解决什么

- 菜单滑入、相机平移、血条/数字变化生硬。
- UI 动效"太机械"，需要起步慢/收尾慢的重量感。
- 按钮/奖励需要轻微过冲（overshoot）来强调。

## 参数起点

| 曲线 | 用途 | 备注 |
| --- | --- | --- |
| `easeOutCubic` | UI 入场、相机移动 | `1-(1-t)³`，收尾柔和 |
| `easeInOutQuad/Cubic` | 两点之间往复 | 起止都平滑 |
| `easeOutBack` | 弹窗/奖励出现 | 会轻微过冲，别用于有界的值 |
| 时长 | UI 移动 ~0.3 s；相机 0.4–0.6 s | 超过 0.5 s 的 UI 会觉得拖 |
| 进度 | `t = clamp(elapsed / duration, 0, 1)` | 用累计时间，不要用剩余量反复 lerp |

## 实现骨架

```js
const t = clamp(elapsed / duration, 0, 1)
const eased = 1 - Math.pow(1 - t, 3)          // easeOutCubic
position = lerp(start, target, eased)
if (t >= 1) done()
```

**目标会动的场合别用缓动**：那是"有明确起点/终点/时长"的工具；
追击、跟随、物理响应应该用速度或临界阻尼（见 [09](09-delta-time.md) 的 `1 - exp(-k·dt)`）。

## 坑

- **每帧重设起点**：用"当前位置→目标"再算 `t`，等价于指数趋近，曲线完全走样。
- **有界数值用过冲曲线**：血量、进度条、透明度出现 1.02 或 -0.03。
- **缓动叠加在已有平滑上**：双层平滑会显得钝，二选一。
- **duration 受帧率影响**：用时间算 `t`，不要用帧计数。
- **打断时不记录**：动画中途切目标，要从当前值重新起算，别跳回起点。

## 自检

- 同一动效在 30 / 144 fps 下时长与形状一致。
- 中途打断再继续，没有跳变。
- 过冲曲线只出现在允许过冲的对象上。

## 相关概念

[09 Delta Time](09-delta-time.md) · [13 挤压拉伸](13-squash-and-stretch.md) · [14 相机死区](14-camera-deadzone.md)
