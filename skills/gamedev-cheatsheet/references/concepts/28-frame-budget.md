# 28 · 帧预算（Frame Budget）

> 60 fps 每帧 16.67 ms；输入、逻辑、物理、渲染、提交都要在这段时间里分完。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/frame-budget/

## 要解决什么

- "掉帧"但说不清是谁慢：逻辑？物理？渲染提交？GPU？
- 优化凭感觉，改完不确定有没有用。
- 平均 FPS 看着还行，实际一卡一卡（长帧）。

## 参数起点

| 目标 | 预算 | 说明 |
| --- | --- | --- |
| 60 fps | 16.67 ms | 手机游戏通常按 33.3 ms（30 fps）设计再争取 16.67 |
| 120 fps | 8.33 ms | VR/高刷 |
| 分桶 | 输入 / 逻辑 / 物理 / 渲染提交 / GPU | 至少这五桶 |
| 看哪个数 | **p95 / p99 帧时间** | 平均 FPS 会掩盖尖峰 |
| 余量 | 留 10–20% | 战斗峰值与后台任务 |

## 实现骨架

```js
const marks = {}
let t = performance.now()
updateInput()
marks.input = performance.now() - t; t = performance.now()
updateLogic()
marks.logic = performance.now() - t; t = performance.now()
stepPhysics()
marks.physics = performance.now() - t; t = performance.now()
submitRender()
marks.renderSubmit = performance.now() - t

recordFrame(performance.now() - frameStart, marks)   // 记录 p95/p99
```

## 坑

- **只看平均 FPS**：60 fps 平均但每 2 s 卡一次 80 ms，体验依然是"卡"。
- **把 CPU 提交时间当 GPU 时间**：`submitRender()` 很快但 GPU 已经排队 40 ms；需要用 GPU 计时器/帧捕获。
- **在空场景测**：最坏场景（最多单位 + 最多特效）才是有意义的数字。
- **优化没做 A/B**：同一场景、同一设备、同一视角，改前改后各测一轮。
- **忽略内存/GC**：帧时间尖峰常常是 GC，分桶里看不出来，要单独看分配。

## 自检

- 有一张分系统耗时表，且能在改动后重跑对比。
- p99 帧时间在目标预算内（或已知在什么场景超）。
- 能指出"当前最大的一项是哪个"，而不是"感觉渲染慢"。

## 相关概念

[29 绘制调用](29-draw-calls.md) · [31 过度绘制](31-overdraw.md) · [32 时间分片](32-time-slicing.md) · [checklists/frame-budget.md](../checklists/frame-budget.md)
