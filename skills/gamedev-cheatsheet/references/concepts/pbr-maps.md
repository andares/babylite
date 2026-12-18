# PBR 贴图（PBR Maps）

> 用多张图分别表达表面的基础色、粗糙度、金属度与法线细节，使材质在不同光照下保持一致。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/pbr-maps/

## 要解决什么

传统做法把阴影、高光都画进一张颜色贴图，换个光照就显得脏。PBR 把表面拆成几个独立问题：
albedo 是基础色（不画光照）、roughness 决定哑光还是抛光、metallic 决定是不是金属、
normal 补细小凹凸。拆开之后，同一套贴图从洞穴搬到大太阳下都合理。

## 参数起点

| 贴图 | 起点 / 范围 | 说明 |
| --- | --- | --- |
| albedo | sRGB；不含烘焙阴影与高光 | 画进 albedo 的明暗会被二次光照，显脏 |
| roughness | 线性；0 抛光 – 1 哑光（白=粗糙） | 与 smoothness 互为倒数，确认引擎要哪种 |
| metallic | 线性；几乎总是 0 或 1 | 中间值只用于漆面与裸露金属的过渡边缘 |
| normal | 线性数据 | 见 [法线贴图](normal-map.md) |
| 环境贴图 | prefiltered environment map | 金属需要环境来反射；没有环境会发黑 |
| AO / 打包 | 常见 ORM：R=AO、G=Roughness、B=Metallic | 引擎常把灰度图压进一张纹理省内存 |

## 实现骨架

```js
material.albedo    = sample(albedoMap, uv).rgb        // sRGB 基础色
material.normal    = unpack(sample(normalMap, uv))    // 线性数据
material.roughness = sample(ormMap, uv).g             // 0 抛光 → 1 哑光
material.metallic  = sample(ormMap, uv).b             // 0 或 1
// ORM 打包：R = AO, G = Roughness, B = Metallic
scene.environment  = prefilteredEnvironmentMap
```

## 坑

- **albedo 里画了阴影/高光**：被光照再乘一次，结果发脏、发假。
- **metallic 给了中间值**：除漆面剥落边缘外应保持 0 或 1。
- **没有环境贴图**：金属没有可反射的环境，渲染出来几乎全黑。
- **roughness 与 smoothness 搞反**：两者互为倒数，先看引擎期望哪一种。
- **颜色空间混用**：albedo 按 sRGB，roughness / metallic / normal 都按线性数据。

## 自检

- 把材质搬到明暗不同的环境里，观感仍合理。
- 金属区域能反射环境，非金属区域没有金属反射感。
- albedo 贴图上没有烘焙阴影。
- roughness 方向正确（白色=哑光）；颜色空间设置正确。

## 相关概念

[法线贴图](normal-map.md) · [片元着色器](fragment-shader.md) · [UV 映射](uv-mapping.md)
