# 12 · 屏幕抖动（Screen Shake）

> 用一个 0–1 的 trauma 值统一驱动抖动：命中加 trauma，时间衰减，幅度按 `trauma²` 取。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/screen-shake/

## 要解决什么

- 打击/爆炸缺少冲击力，画面"不痛"。
- 每帧随机偏移造成抽搐、抖动过频、相机永久漂移。
- 轻重攻击需要不同强度，但又不能各写一套逻辑。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| trauma 范围 | 0–1 | 上限夹住，避免叠加爆表 |
| 每次命中 | +0.3（轻）～ +0.6（重） | 由伤害/爆炸半径映射 |
| 衰减 | ~1 / s | 约 1 s 回到平稳 |
| 幅度 | `maxOffset * trauma²` | 平方让轻击只抖几像素、重击才明显 |
| 噪声 | 平滑噪声（Perlin/simplex），采样时间 | 不要每帧取新随机数 |
| 频率 | ~10–20 Hz | 太高像故障，太低像晃动 |

## 实现骨架

```js
trauma = clamp(trauma + impact, 0, 1)
trauma = max(0, trauma - decayPerSecond * dt)
const amp = maxOffset * trauma * trauma
cameraOffset.x = noise(t * freq) * amp
cameraOffset.y = noise(t * freq + 100) * amp
cameraOffset.roll = noise(t * freq + 200) * maxRoll * amp
// 最终位姿 = 稳定跟随位姿 + cameraOffset（每帧重算，不累加）
```

## 坑

- **把抖动写进相机基座**：偏移累加进跟随位置，松手后相机永久歪掉。必须"基座位姿 + 偏移"。
- **每帧 `random()`**：白噪声没有连续性，看起来是抽搐而不是震动。
- **幅度用 raw trauma**：轻击也明显，重击不够；用平方拉开层次。
- **抖动影响射线/瞄准**：抖的是视觉相机，玩法射线要用未抖的基座。
- **没有强度设置**：晕动症玩家无法关闭；提供 0–100% 滑杆并记住设置。

## 自检

- 连续轻击只产生轻微位移，重击明显，1 s 内回正。
- 停止命中后相机偏移归零，跟随位置不受影响。
- 降低抖动设置到 0 时画面完全稳定。

## 相关概念

[17 命中冻结](17-hit-stop.md) · [14 相机死区](14-camera-deadzone.md) · [27 种子噪声](27-seeded-noise.md)
