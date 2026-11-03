# 34 · 区块流式加载（Chunk Streaming）

> 大世界切成固定尺寸的块，只保留玩家附近的块；加载/卸载半径分开（迟滞）避免边界反复加载。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/chunk-streaming/

## 要解决什么

- 开放世界一次性加载全部内容，内存与加载时间都不可接受。
- 玩家在区块边界来回走，导致同一块被反复卸载/加载（卡顿）。
- 内存中 98 块里其实只需要 8–14 块。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 块尺寸 | 32×32 格（按玩法与视距） | 太小块管理开销大，太大加载尖峰 |
| 加载半径 | 2 块 | 略大于可见范围 |
| 卸载半径 | 3 块（> 加载半径） | 迟滞带，防边界抖动 |
| 异步 | 后台线程/任务加载数据，主线程只做激活 | 激活也可能造成尖峰 |
| 激活预算 | 每帧 N 个对象或 M 毫秒 | 大批对象一次性创建会卡 |
| 复用 | 块对象来自池 | 见 [19](19-object-pooling.md) |

## 实现骨架

```js
const cx = Math.floor(player.x / chunkSize)
const cy = Math.floor(player.y / chunkSize)

for (let dy = -loadRadius; dy <= loadRadius; dy++)
  for (let dx = -loadRadius; dx <= loadRadius; dx++)
    requestLoad(cx + dx, cy + dy)          // 不在内存才真正加载

for (const chunk of loaded) {
  const d = chunkDistance(chunk, cx, cy)
  if (d > unloadRadius) requestUnload(chunk)  // 迟滞：> 加载半径
}
```

## 坑

- **加载/卸载半径相同**：站在边界上反复加载卸载，帧时间规律性抖动。
- **卸载有未完成引用的块**：邻居 AI/存档/物理还在引用，直接崩或数据丢失；引用计数或延迟卸载。
- **异步加载但不限激活量**：数据在后台就绪，主线程一次性实例化上千对象仍然卡。
- **块内种子不一致**：块内容由全局随机流生成，重新加载后内容变了；用 `(seed, chunkX, chunkY)` 派生。
- **不考虑传送/快速移动**：飞行/传送会瞬间需要几十块，得限速或分帧。

## 自检

- 沿区块边界来回走 30 s，无重复加载/卸载日志。
- 快速移动时帧时间尖峰在预算内（激活有配额）。
- 卸载后重新加载，块内容与之前完全一致（同 seed 派生）。

## 相关概念

[27 种子噪声](27-seeded-noise.md) · [19 对象池](19-object-pooling.md) · [32 时间分片](32-time-slicing.md) · [03 LOD](03-level-of-detail.md)
