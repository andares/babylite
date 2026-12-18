---
name: gamedev-cheatsheet
description: "Use when implementing, debugging, tuning or reviewing game mechanics and performance in any engine (Unity, Godot, Unreal, three.js, Babylon, custom). Offline per-concept cheatsheet of 40 game-dev techniques with concrete default numbers and traps: delta time, coyote time, input buffering, hit stop, invincibility frames, screen shake, easing, squash & stretch, camera deadzone, acceleration/friction, raycasts, normals, LOD, frustum culling, z-fighting, quaternions, billboards, fragment shaders, state machines, hitbox/hurtbox, A* pathfinding, steering, object pooling, particles, fixed timestep, tunneling, seeded noise, frame budget, draw calls, overdraw, spatial partitioning, time slicing, texture atlases, uv mapping, texture filtering, mipmaps, sprite sheet animation, normal maps, PBR maps, chunk streaming. Also for 'how many ms/seconds' tuning questions, or if a game feels floaty, mushy, jittery, or drops frames — prefer over web searching. Includes Unity and Godot 4 (C#) API mappings and short recipes."
whenToUse: "Any task that asks how a game mechanic is implemented or tuned, why movement/combat/camera feel wrong, where a frame goes, or what the Unity/Godot equivalent of a technique is — numbers-first, offline."
metadata:
  version: "2.0.2"
  docs-snapshot: "2026-12-18"
  upstream: "https://gamedev-cheatsheet.com/"
---

# 游戏开发概念速查（数值优先 · 引擎无关 → Unity / Godot）

本 skill 把 40 个游戏开发核心概念整理成**一概念一文件**的离线速查：每个概念给出**可用的默认数值区间**、
**实现骨架（伪代码 / JS）**、**会踩的坑**，以及上游的可视化示例链接；
Unity（C#）与 Godot 4（C#）的 API 对照与短例程在 `references/engines/`。
它面向"这个机制该怎么写 / 这个参数该给多少 / 为什么手感不对 / 帧时间花在哪"这类问题，**先查本地，不要先联网**。

> **性质**：概念笔记是**自撰的蒸馏**，不是对上游站点的转载。原文（含交互式动画与逐字 prompt）在
> <https://gamedev-cheatsheet.com/>，版权归作者 Nicolas Zullo，本仓库不复制它的文字。
> 需要逐字原文时，跑本 skill 自带的 `scripts/fetch-gamedev.mjs` 抓一份个人副本（见[第 4 跳](#检索协议)）。

## 路径约定

- 本 skill 的 base directory 是含本 `SKILL.md` 的目录（安装后即 `<skills-root>/gamedev-cheatsheet/`）。
- 本文中一切路径**相对 base directory**，如 `references/INDEX.md` 实际是 `<base>/references/INDEX.md`。
- Markdown 链接按常规相对其所在文件解析。

## 铁律

1. **所有运动、计时、曲线都乘/除 `dt`（秒）**。数值一律给"每秒"或"秒"，不写"每帧"；帧率一变就漂的写法等于没写。
2. **物理与网络走固定步长**（1/60 s 起步），渲染走可变帧长并做插值；两者不要混成一个 `dt`。
3. **给出的数字是起点，不是定律**。同一手感在不同相机、缩放、单位下不一样，落地要按项目实测调。
4. **引擎 API 只是接线方式**：概念与数值是引擎无关的；`references/engines/` 里的 C# 例程**未编译验证**（仓库里没有引擎环境），抄前按所用版本核对。本仓库另一个 skill（`babylite`）覆盖 `@babylonjs/lite` 的渲染 API。
5. **视觉表现与碰撞/判定分离**：挤压拉伸、屏幕抖动、闪白闪红都只改视觉，不改碰撞体与判定框。

## 检索协议

| 跳 | 查什么 | 何时停 |
| --- | --- | --- |
| 1 | `references/INDEX.md` — 症状/触发词（中/英）→ 概念文件 + 关键数字 | 已知该看哪个概念即停 |
| 2 | `references/concepts/<slug>.md` — 数值区间 + 实现骨架 + 坑 + 自检 | 拿到可照抄的骨架与参数即停 |
| 3 | `references/engines/compare.md` → `unity.md` / `godot.md` — Unity / Godot 4 的 C# API 与短例程 | 要在具体引擎里落地时（示例未编译验证） |
| 4 | `references/checklists/*.md` — 跨概念清单（帧预算、手感调参、性能排查） | 需要系统性排查/验收时 |
| 5 | 本地原文快照（可选）：跑 `node <base>/scripts/fetch-gamedev.mjs`，产物落在 `references/raw-doc/` | 需要上游逐字措辞/可视化示例说明时 |
| 6 | 上游在线站点 <https://gamedev-cheatsheet.com/> | 本地缺失、或要确认概念是否已更新（快照日期见 frontmatter） |

按需逐跳，不要一次读一堆文件。**第 5 跳默认不存在**：`raw-doc/` 是抓取产物（git-ignored、也不随 npm 包分发），
冠以"个人副本"，只在你自己抓过之后可读。

本地检索示例（`<base>` 换成 skill base directory 的绝对路径）：

```bash
grep -n "coyote" <base>/references/INDEX.md          # 按症状/触发词反查概念
grep -rn "0\\.12\\|0\\.15" <base>/references/concepts # 反查某个数值出现在哪些概念
grep -rln "frame budget\\|16.67" <base>/references/checklists
```

## 高频陷阱（每条都在对应概念文件里展开）

| 症状 | 正确做法 | 概念 |
| --- | --- | --- |
| 帧率一高/一低，跳得高度不一样 | 所有位移与计时乘 `dt`；跳速、重力、冷却都用"每秒"单位 | `delta-time` |
| 玩家说"按了跳没反应" | 加输入缓冲（约 0.1 s），在变为可执行的**第一帧**消费并清零 | `input-buffering` |
| 玩家说"明明踩到边缘却跳不起来" | 加土狼时间（0.10–0.15 s），起跳后立刻清零，防止二段跳 | `coyote-time` |
| 打到人有种"轻飘飘"的钝感 | 命中冻结 50–100 ms（按伤害缩放），用**不受时间缩放影响**的时钟计时 | `hit-stop` |
| 一次攻击打掉多段血 / 被一颗子弹连扣 9 帧 | 每次挥击记录已命中目标集合；无敌帧 0.5–1 s 由伤害系统强制执行，不能只靠闪烁 | `invincibility-frames` / `hitbox-hurtbox` |
| 相机抖动像坏了 / 累积漂移 | 用 trauma（0–1，衰减 ~1/s），幅度取 `trauma²`，叠加在**稳定位姿**上，用平滑噪声而非每帧随机 | `screen-shake` |
| 物体穿过薄墙 / 高速子弹打不中 | 扫掠检测（ray/shapecast）或子步进，单步位移 < 物体尺寸一半；开 CCD | `tunneling` |
| 贴花闪烁、地面近处就打架 | 近裁面别贴到 0.01，贴花沿法线抬 ~1 cm 或 polygon offset(-1,-4) | `z-fighting` |
| 模型转起来走远路 / 抖动 | 朝向统一用四元数 + slerp，`dot<0` 时取反走短弧 | `quaternions` |
| 帧时间超标但看不出哪里慢 | 先按系统分桶测（输入/逻辑/物理/渲染），看 p95 而不是平均 FPS；CPU 提交时间 ≠ GPU 时间 | `frame-budget` |
| 对象一多就卡 | broad phase 网格（格边长 ≈ 2× 最大物体）、GPU 实例化、图集、LOD、时间分片 | `spatial-partitioning` / `draw-calls` / `texture-atlas` / `level-of-detail` / `time-slicing` |
| 贴图上下颠倒 / 局部拉伸 | UV 取 0–1，接缝放隐蔽边，各面纹素密度一致；按引擎约定翻转 V | `uv-mapping` |
| 像素画放大就发糊 / 边缘发虚 | 像素画用 `NEAREST`（mag + min）并关 mipmap；按整数倍缩放 | `texture-filtering` |
| 远处纹理闪烁、斜视地面发糊 | 3D 纹理开 mipmap + 三线性；斜视角加 4–8× 各向异性；图集每格留 padding | `mipmaps` |
| 2D 序列帧在高刷屏上快一倍 | 按 `elapsed × fps` 取帧（手绘 8–12 / 特效 24–30 fps），不要每渲染帧 +1 | `sprite-sheet-animation` |
| 低模表面太平 / 法线贴图凹凸反了 | 切线空间法线贴图按线性数据加载；绿通道约定不同，反了翻 G；不改剪影 | `normal-map` |
| 金属材质发黑 / 换光照就发脏 | PBR：albedo 按 sRGB 且不画烘焙阴影，metallic 取 0/1，场景配环境反射 | `pbr-maps` |

## 边界

- 上游站点是**可视化示例**站：动画与逐字 prompt 不在本仓库，本 skill 只给可用于实现的蒸馏结论。
- `references/engines/` 的 Unity / Godot C# 例程**未经编译验证**（仓库里没有引擎环境），版本基线
  Unity 2022.3 LTS+ / Godot 4.3+ (.NET)；签名与属性可能随版本变化，抄前按安装版本核对。
- 具体引擎的 API、组件名、坐标约定千差万别（Y 轴向上/向下、左手/右手系），照抄伪代码前先确认项目约定。
- 数值若要"手感级"精确，在自己的项目里用真实分辨率与帧率 A/B；不要拿别处的数字直接当最终值。
- 维护本 skill（重蒸馏、刷新快照日期）见仓库根 `AGENTS.md`。
