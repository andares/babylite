# Mipmap（多级渐远纹理）

> 为纹理预生成逐级减半的小副本（256 → 128 → … → 1×1），远处的表面按屏幕像素覆盖量选合适尺寸采样。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/mipmaps/

## 要解决什么

远距离表面在屏幕上只剩几个像素，却仍从高分辨率纹理里稀疏取点，结果就是闪烁和爬行
（相机一动纹理像在"沸腾"）。Mipmap 预先存好整条金字塔；GPU 按像素足迹选层级，
远看用小的那一级，采样稳定。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 层级链 | 每级边长减半，直到 1×1 | 总显存约为原图的 4/3（多约 1/3） |
| 过滤 | `LINEAR_MIPMAP_LINEAR`（三线性） | 在两个相邻层级间混合，层级切换不出现分界线 |
| 各向异性 | 4×–8×（地面、道路等斜视角） | 浅视角仅靠 mipmap 会偏糊 |
| 层级选择 | `log2(max(texelsPerPixelX, texelsPerPixelY))` | GPU 自动计算 |
| 不需要 mipmap | UI、始终按原生尺寸绘制的 2D 精灵 | 开了反而糊 |
| 2 的幂 | 老旧平台常要求尺寸如 256 / 1024 | 按目标平台确认 |

## 实现骨架

```js
texture.generateMipmaps = true
texture.minFilter = LINEAR_MIPMAP_LINEAR   // 三线性
texture.anisotropy = Math.min(8, maxAnisotropy)

// GPU 按屏幕一个像素覆盖多少纹素选层级
const level = Math.log2(Math.max(texelsPerPixelX, texelsPerPixelY))

// 256 → 128 → 64 → … → 1；总显存 ≈ 原图 × 4/3
const memory = baseBytes * 4 / 3
```

## 坑

- **只开 mipmap 不开各向异性**：掠射角下的地面会发糊，因为层级是按最被压缩的方向选的。
- **图集用了 mipmap 却没留边**：低层级会把相邻精灵平均到一起，每格至少要留 padding（建议 ≥ 2 px）。
- **非 2 的幂纹理**：部分老平台不生成 mipmap 或缺层级。
- **给 UI / 原生尺寸像素画开 mipmap**：反而变糊。

## 自检

- 相机移动时远处纹理不闪烁、不爬行。
- 斜视地面清晰度可接受（各向异性已开）。
- 图集相邻格之间没有颜色互相渗入。
- 显存预算里已计入 ~33% 的 mipmap 开销。

## 相关概念

[纹理过滤](texture-filtering.md) · [细节层级](level-of-detail.md) · [纹理图集](texture-atlas.md)
