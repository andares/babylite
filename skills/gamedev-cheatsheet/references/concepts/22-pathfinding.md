# 22 · A* 寻路（A\* Pathfinding）

> 每次展开 `f = g + h` 最小的格子：`g` 是已走代价，`h` 是到终点的估计。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/pathfinding/

## 要解决什么

- 单位需要绕开障碍走到目标，而不是直线撞墙。
- 地图是网格/路点图，需要一条"最短"路线。
- 大量单位同时寻路，需要预算控制。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 开集 | 二叉堆（按 f） | 线性扫描在几百格上就会慢 |
| 启发函数 | 四向 Manhattan；八向 octile | 必须 ≤ 真实剩余代价（不高估） |
| 平手 | f 相同则取更小 h | 少展开，路径更直 |
| 终点条件 | **弹出**终点时结束 | 不是塞入时，否则可能不是最优 |
| 预算 | 每帧 N 次展开 / 时间片 | 大地图配 [32 时间分片](32-time-slicing.md) |

## 实现骨架

```js
open.push(start, h(start))
while (open.size > 0) {
  const cur = open.popLowest()               // 按 f
  if (cur === goal) return rebuild(cur)      // 用 parent 链回溯
  for (const next of neighbors(cur)) {
    const g = cost[cur] + stepCost(cur, next)
    if (g < cost[next] ?? Infinity) {
      cost[next] = g
      parent[next] = cur
      open.push(next, g + heuristic(next, goal))
    }
  }
}
return null
```

## 坑

- **启发函数高估**（例如用欧氏距离做四向网格还乘系数）：快是快，但路径不再最短。
- **八向允许切角**：单位"贴着墙角穿过"，视觉上像穿墙；要禁止斜穿两侧都是障碍的角。
- **每次寻路都重建全部数据结构**：数组重分配造成 GC；复用 open/closed 容器。
- **路径跟随用直线插值**：会切角撞墙，需要路径平滑 + 转向或避障。
- **全量同时寻路**：100 个单位同帧寻路直接爆帧，排队 + 预算。

## 自检

- 简单迷宫中最短路径长度与手算一致。
- 无路可走时返回失败且不死循环。
- 100 单位同时寻路时帧时间可控（有时间片）。

## 相关概念

[25 转向行为](25-steering-behaviors.md) · [30 空间划分](30-spatial-partitioning.md) · [32 时间分片](32-time-slicing.md)
