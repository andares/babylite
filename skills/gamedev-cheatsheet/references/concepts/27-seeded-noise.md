# 27 · 种子噪声（Seeded Noise）

> 用带种子的伪随机 + 平滑噪声（Perlin/simplex）生成世界：同一个 seed 永远重建出同一个世界。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/seeded-noise/

## 要解决什么

- 存档只需存一个 seed，就能重建整个世界。
- 地形/纹理/关卡布局需要"随机但有结构"，而不是雪花噪点。
- 需要可复现（联机、回放、测试用例）。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| PRNG | mulberry32 / xoshiro 等 | 不要用 `Math.random()` |
| 噪声 | 2D value / Perlin / simplex | 相邻坐标取值相关 |
| 八度 | 3–5 层 | 每层频率 ×2、振幅 ×0.5 |
| 种子存储 | 存档里存 seed（+ 算法版本） | 换算法要能识别旧档 |
| 采样方式 | 按**坐标**取噪声 | 不要依赖"调用顺序"的随机流 |

## 实现骨架

```js
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function fbm(seed, x, octaves = 4) {
  let sum = 0, freq = 1, amp = 1
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(seed, x * freq) * amp
    freq *= 2
    amp *= 0.5
  }
  return sum
}
```

## 坑

- **共享一条顺序随机流**：多插一次 `rand()`，后面整片地图全变；坐标采样（`noise(seed, x, y)`）避免这种耦合。
- **用 `Math.random` 做局部细节**：主体地形可复现，草/矿石不可复现，读档后世界变样。
- **不记算法版本**：改了八度数或哈希函数，老存档的地形全变。
- **浮点坐标当整数种子**：不同平台舍入不同；网格坐标用整数。
- **噪声不归一化**：需要 0–1 的地方直接 sum 会越界。

## 自检

- 同 seed 生成两次，逐字节/逐块一致。
- 换 seed 只改变形状，不改变分布范围。
- 读档后地形、植被、矿石位置与存档前一致。

## 相关概念

[34 区块流式加载](34-chunk-streaming.md) · [12 屏幕抖动](12-screen-shake.md) · [23 粒子系统](23-particle-system.md)
