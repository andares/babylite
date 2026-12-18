# 片元着色器（Fragment Shader）

> GPU 为表面上每个覆盖到的像素跑一次的小程序，输出该像素的颜色。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/fragment-shader/

## 要解决什么

- 程序化表面图案（条纹、噪波、扫描线）、溶解、描边、色调处理。
- 全屏效果（暗角、色差、热浪）与逐像素可控的外观。
- 不想为每种外观多画一张贴图时。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 输入 | `uv`（0–1）、`time`、世界/视空间位置 | 除 uv 外都从 uniform/varying 传入 |
| 可调项 | 速度、缩放、颜色 A/B | 暴露成 uniform，别写死在着色器里 |
| 抗锯齿 | `fwidth()` / `smoothstep()` | 硬 `step()` 边缘会锯齿 |
| 成本 | 覆盖像素数 × 每像素指令数 × 叠层数 | 全屏时按百万像素算 |

## 实现骨架

```glsl
// fragment
vec2 uv = vUv;
float wave = 0.5 + 0.5 * sin(uv.x * uScale + uTime * uSpeed);
vec3 color = mix(uColorA, uColorB, smoothstep(0.48, 0.52, wave));
fragColor = vec4(color, 1.0);
```

半透明时注意**预乘 alpha 与混合模式**要和渲染管线一致，否则叠层会发白/发黑。

## 坑

- **"看起来便宜"不等于便宜**：全屏 + 半透明叠 8 层，成本是普通物体的几十倍（见 [过度绘制](overdraw.md)）。
- **`discard` 被当成省算力**：它反而打断早期深度优化，某些 GPU 上更慢。
- **时间参数不取模**：`uTime` 长时间运行后浮点精度下降，图案开始抖动；循环动画对周期取模。
- **uv 与分辨率耦合**：竖屏/超宽屏下图案被拉伸，要么按宽高比校正，要么用屏幕比例 uniform。
- **在不同精度下写死阈值**：移动端 `mediump` 下 0.001 级比较会失效。

## 自检

- 在最低目标机型上开满屏效果，帧时间仍达标。
- 缩放窗口/改分辨率后图案不被拉伸。
- 边缘在高对比背景下没有锯齿闪烁。

## 相关概念

[法线](normals.md) · [过度绘制](overdraw.md) · [纹理图集](texture-atlas.md)
