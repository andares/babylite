# 性能复查清单（Performance Review）

上线前按顺序过一遍。顺序不是随便排的：**先做能一眼看出问题的**，再动结构。
数值与原理见 [frame-budget](../concepts/frame-budget.md) 及各概念文件。

## 0. 建立基线

- [ ] 固定测试场景（最多单位 + 最多特效 + 最远视距）
- [ ] 固定设备与分辨率，记录 p50 / p95 / p99 帧时间
- [ ] 记录分桶耗时：输入 / 逻辑 / 物理 / 提交 / GPU / GC
- [ ] 保存截图或抓帧，便于改后对比

## 1. 透明与填充率

- [ ] 打开过度绘制视图，最亮处不超过 ~4–8 层 → [overdraw](../concepts/overdraw.md)
- [ ] 粒子/烟雾有叠层上限与质量档位 → [particle-system](../concepts/particle-system.md)
- [ ] 精灵四边形裁紧到可见像素
- [ ] 重特效走半分辨率再合成

## 2. 提交与批次

- [ ] draw call 数量在目标平台参考线内 → [draw-calls](../concepts/draw-calls.md)
- [ ] 重复物体走实例化，静态同材质走合批
- [ ] 精灵共用图集，图集内边距 ≥ 2 px 且边缘外扩 → [texture-atlas](../concepts/texture-atlas.md)
- [ ] 需要缩小的 3D 纹理已开 mipmap + 三线性；地面/道路各向异性 4–8× → [mipmaps](../concepts/mipmaps.md)
- [ ] 像素画用 Nearest 并整数倍缩放；照片/3D 表面用 Linear → [texture-filtering](../concepts/texture-filtering.md)
- [ ] 材质实例数量受控（避免每个物体一份）

## 3. 剔除与 LOD

- [ ] 视锥剔除生效，包围体随动画更新 → [frustum-culling](../concepts/frustum-culling.md)
- [ ] 远处物体有 2–3 档 LOD + 迟滞带 → [level-of-detail](../concepts/level-of-detail.md)
- [ ] 被隐藏的 LOD 级别已停止动画/CPU 更新
- [ ] 阴影投射也按 LOD 分档

## 4. 模拟与 AI

- [ ] 碰撞走 broad phase（网格/树），候选对接近线性 → [spatial-partitioning](../concepts/spatial-partitioning.md)
- [ ] 昂贵 AI 决策分桶，紧急行为单独通道 → [time-slicing](../concepts/time-slicing.md)
- [ ] 物理固定步长 + 追帧上限 → [fixed-timestep](../concepts/fixed-timestep.md)
- [ ] 高速物体有扫掠/CCD → [tunneling](../concepts/tunneling.md)

## 5. 内存与加载

- [ ] 战斗峰值无 GC 尖峰，热点对象来自池 → [object-pooling](../concepts/object-pooling.md)
- [ ] 大世界按块流式加载，卸载半径 > 加载半径 → [chunk-streaming](../concepts/chunk-streaming.md)
- [ ] 主线程激活有配额，后台加载不直接实例化
- [ ] 图集/纹理不超过目标机型最大纹理尺寸

## 6. 收尾

- [ ] 每个改动都有改前/改后数字，而不只是"感觉快了"
- [ ] 没有把瓶颈从 CPU 挪到 GPU（或反之）而没察觉
- [ ] 低端机质量档位下仍可玩（分辨率缩放/特效开关）
- [ ] 记录本次结论，供下次复查对照
