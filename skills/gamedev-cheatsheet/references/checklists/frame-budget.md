# 帧预算清单（Frame Budget Checklist）

用于回答"为什么掉帧 / 16.67 ms 花在哪 / 改完怎么验收"。概念细节见
[frame-budget](../concepts/frame-budget.md)。

## 1. 先把预算写下来

| 目标 | 每帧预算 | 典型平台 |
| --- | --- | --- |
| 30 fps | 33.3 ms | 低端移动端的最低可接受线 |
| 60 fps | 16.67 ms | 桌面/主流移动 |
| 90–120 fps | 11.1 / 8.33 ms | VR、高刷 |

按**最弱目标设备**定预算，并留 10–20% 余量给战斗峰值与后台任务。

## 2. 分桶测量（缺一不可）

- [ ] 输入采集
- [ ] 游戏逻辑 / AI 决策
- [ ] 物理步进（是否固定步长？）
- [ ] 渲染提交（culling、排序、材质切换）
- [ ] GPU 执行（用 GPU 计时器或帧捕获，不要用 CPU 提交时间代替）
- [ ] 内存分配 / GC（尖峰常常在这里，分桶里看不见）

记录 **p50 / p95 / p99**，不要只看平均 FPS。60 fps 平均但每 2 s 卡 80 ms，玩家感受就是卡。

## 3. 找最大项，一次只改一处

排查顺序（从最常见到最不常见）：

1. **透明过度绘制** → [overdraw](../concepts/overdraw.md)：开过度绘制视图看层数。
2. **绘制调用过多** → [draw-calls](../concepts/draw-calls.md)：看批次/实例化/材质切换。
3. **碰撞成对检测** → [spatial-partitioning](../concepts/spatial-partitioning.md)：候选对数量。
4. **AI 同帧决策** → [time-slicing](../concepts/time-slicing.md)：决策耗时是否尖峰。
5. **远处高模** → [level-of-detail](../concepts/level-of-detail.md)：面数与投影尺寸。
6. **加载/激活** → [chunk-streaming](../concepts/chunk-streaming.md)：主线程激活配额。
7. **GC**：对象创建/销毁频次 → [object-pooling](../concepts/object-pooling.md)。

## 4. 验收

- [ ] 同一场景、同一视角、同一设备，改前改后各测一轮
- [ ] p99 帧时间在预算内（或明确记录在哪个场景超）
- [ ] 最坏场景（单位最多 + 特效最密）通过，而不是空场景
- [ ] 修掉的优化没有把问题转移到另一桶（例如把 CPU 开销换成 GPU）
