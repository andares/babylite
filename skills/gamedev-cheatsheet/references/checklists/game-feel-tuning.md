# 手感调参清单（Game Feel Tuning）

一组可以一次定下来的默认值。**全部是起点**：按项目分辨率、单位、镜头再实测微调。
概念细节见 [../INDEX.md](../INDEX.md) 与各概念文件。

## 移动与跳跃

| 参数 | 起点 | 文件 |
| --- | --- | --- |
| 满速时间（地面） | 0.1–0.2 s | [acceleration-and-friction](../concepts/acceleration-and-friction.md) |
| 松手停止 | ~0.1 s | [acceleration-and-friction](../concepts/acceleration-and-friction.md) |
| 反向减速 | 2× 停止速率 | [acceleration-and-friction](../concepts/acceleration-and-friction.md) |
| 空中控制 | 地面的 50% | [acceleration-and-friction](../concepts/acceleration-and-friction.md) |
| 土狼时间 | 0.10–0.15 s（0.12） | [coyote-time](../concepts/coyote-time.md) |
| 输入缓冲 | ~0.1 s | [input-buffering](../concepts/input-buffering.md) |
| 跳跃高度差容错 | 起跳后仍可微调的水平位移 ≥ 1 个身位 | — |

## 战斗反馈

| 参数 | 起点 | 文件 |
| --- | --- | --- |
| 命中冻结 | 50–100 ms（重击 120） | [hit-stop](../concepts/hit-stop.md) |
| 受击无敌 | 0.5–1 s（0.75） | [invincibility-frames](../concepts/invincibility-frames.md) |
| 无敌闪烁 | ~10 Hz，仅视觉 | [invincibility-frames](../concepts/invincibility-frames.md) |
| 击退 | 沿伤害源方向，立刻拉开重叠 | [invincibility-frames](../concepts/invincibility-frames.md) |
| 屏幕抖动 trauma | 每次 +0.3–0.6，衰减 ~1/s，幅度 `trauma²` | [screen-shake](../concepts/screen-shake.md) |
| 攻击有效帧 | 前摇后 3–5 帧内，单次挥击只命中一次 | [hitbox-hurtbox](../concepts/hitbox-hurtbox.md) |

## 相机

| 参数 | 起点 | 文件 |
| --- | --- | --- |
| 死区 | 屏宽 ~1/4 | [camera-deadzone](../concepts/camera-deadzone.md) |
| 跟随平滑 | `1 - exp(-k·dt)`，k ≈ 8–12 | [delta-time](../concepts/delta-time.md) |
| 相机移动缓动 | 0.4–0.6 s | [easing](../concepts/easing.md) |
| 抖动基座 | 视觉偏移叠在稳定位姿上，不累加 | [screen-shake](../concepts/screen-shake.md) |

## 表现与 UI

| 参数 | 起点 | 文件 |
| --- | --- | --- |
| UI 移动 | ~0.3 s，easeOutCubic | [easing](../concepts/easing.md) |
| 弹窗/奖励 | easeOutBack，允许轻微过冲 | [easing](../concepts/easing.md) |
| 挤压回弹 | 0.1–0.15 s 回到 1.0 | [squash-and-stretch](../concepts/squash-and-stretch.md) |
| 拉伸上限 | 1.2–1.3 倍，另一轴取倒数 | [squash-and-stretch](../concepts/squash-and-stretch.md) |
| 广告牌缩放补偿 | 远处至少保持可读像素 | [billboarding](../concepts/billboarding.md) |

## 验收方式

- [ ] 30 / 60 / 144 fps 下所有时长与位移一致
- [ ] 连续快速输入 10 次，无吞输入、无重复触发
- [ ] 剧烈战斗时相机不漂移、不抖成故障
- [ ] 提供"关闭屏幕抖动/降低闪烁"的无障碍选项
