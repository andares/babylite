# 纹理过滤（Texture Filtering）

> 纹理像素与屏幕像素对不上时，GPU 如何挑颜色：最近邻保硬边，线性混合求平滑。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/texture-filtering/

## 要解决什么

纹理分辨率很少和屏幕上的显示尺寸一一对应：放大时要选用哪个纹素，缩小时要从多个纹素采样。
过滤模式决定结果——`NEAREST`（point）取最近的一个纹素，边缘保持锐利；`LINEAR` 混合最近的
4 个纹素，过渡平滑。像素画要硬边，照片/手绘/渐变要平滑，得按纹理分别选。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 像素画 | `NEAREST`（mag + min）+ 关闭 mipmap | 任何线性过滤都会让像素发糊 |
| 照片 / 手绘 / 3D 表面 | `LINEAR`；缩小同时配 mipmap 用 `LINEAR_MIPMAP_LINEAR` | 放大与缩小是两个独立设置 |
| 放大过滤 (mag) | 像素画 `NEAREST`；其它 `LINEAR` | 纹理画得比自身尺寸大时生效 |
| 缩小过滤 (min) | 像素画 `NEAREST`；其它 `LINEAR_MIPMAP_LINEAR` | 纹理画得比自身尺寸小时生效 |
| 像素画缩放倍率 | 整数倍 `floor(screenHeight / gameHeight)` | 非整数倍会让像素忽大忽小、移动时闪烁 |
| 各向异性 | 斜视地面 4–8×（和 mipmap 配合） | 见 [Mipmap](mipmaps.md) |

## 实现骨架

```js
// 像素画：硬边，不生成 mipmap
sprite.magFilter = NEAREST
sprite.minFilter = NEAREST
sprite.generateMipmaps = false

// 照片 / 绘制表面：平滑，缩小用三线性 mipmap
wall.magFilter = LINEAR
wall.minFilter = LINEAR_MIPMAP_LINEAR

// 像素画用整数倍放大
const scale = Math.floor(screenHeight / gameHeight)
```

## 坑

- **默认是线性**：导入的像素画直接发糊，要逐纹理把过滤模式改回 `NEAREST`。
- **非整数倍缩放 + `NEAREST`**：像素大小不均，精灵移动时闪烁；用整数倍缩放，或先渲染到小分辨率再整体放大。
- **以为过滤能代替 mipmap**：线性过滤本身治不了远处纹理闪烁，要开 mipmap（必要时加各向异性）。
- **全局一刀切**：UI、像素画、3D 表面可以各自用不同过滤。

## 自检

- 像素画放大后边缘依旧硬朗，不出现模糊色块。
- 远处表面不闪烁、不爬行（mipmap 生效）。
- 像素精灵移动时没有忽宽忽窄的抖动。
- 斜视地面仍够清晰（各向异性配合）。

## 相关概念

[Mipmap](mipmaps.md) · [纹理图集](texture-atlas.md) · [精灵表动画](sprite-sheet-animation.md)
