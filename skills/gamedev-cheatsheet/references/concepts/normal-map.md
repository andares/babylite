# 法线贴图（Normal Map）

> 用一张 RGBA 图逐像素存"表面朝向"，让低模表面看起来有砖缝、划痕、木纹等细小起伏（几何轮廓不变）。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/normal-map/

## 要解决什么

砖缝、木纹、接缝、划痕、布料纹理这些细节如果都做成几何体，面数会暴涨。法线贴图让每个像素
存一个方向（看上去偏蓝紫色），光照用它计算明暗，于是平坦的低模表面也能呈现凹凸。它只改变
光照结果，不改变轮廓——需要剪影变化的地方还是得用真几何。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 坐标空间 | 切线空间（tangent space） | 贴图 RGB 从 0–1 还原到 -1..1，再按 tangent / bitangent / 法线转到世界空间 |
| 颜色空间 | **线性数据**（不是 sRGB） | 按颜色空间读会让方向全错 |
| 生成方式 | 高模烘焙到低模，或由高度图生成 | 适合太小的细节，不值得建模 |
| 绿通道约定 | OpenGL 与 DirectX 相反 | 凹凸看起来"反了"（像是凹进去）就翻转绿通道 |
| 适用范围 | 砖缝、木纹、划痕、布纹等细节 | 不改剪影；轮廓处效果消失 |

## 实现骨架

```js
const stored = sample(normalMap, uv).rgb
const tangentNormal = normalize(stored * 2 - 1)   // 0..1 还原到 -1..1
// 从表面切线坐标系转到世界空间
const normal = normalize(
  tangent * tangentNormal.x +
  bitangent * tangentNormal.y +
  surfaceNormal * tangentNormal.z,
)
const lit = Math.max(dot(normal, directionToLight), 0)
```

## 坑

- **当 sRGB 颜色读**：方向被非线性扭曲，光照发虚/发错；法线贴图必须按线性数据加载。
- **绿通道约定不一致**：OpenGL / DirectX 的贴图绿通道相反，凹凸方向看起来反了时翻转 G。
- **指望改变轮廓**：法线贴图只改光照，侧面看仍是平的。
- **掠射角与轮廓处失效**：这些角度能看出表面没真的突起，别把关键剪影交给法线贴图。

## 自检

- 凹凸方向正确（凸起不是凹陷）。
- 光源绕行时，明暗变化自然，没有整体发蓝/发灰。
- 贴图按线性数据加载（关 sRGB）。
- 剪影/轮廓不依赖法线贴图。

## 相关概念

[法线](normals.md) · [PBR 贴图](pbr-maps.md) · [UV 映射](uv-mapping.md)
