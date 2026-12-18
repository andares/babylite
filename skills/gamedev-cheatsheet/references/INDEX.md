# 游戏开发概念索引（第 1 跳）

> 用法见 [README.md](README.md)。想的是"**我要解决的现象**"，就在这里查行：
> 行内给关键数字与要点，点概念文件看实现骨架与坑（第 2 跳）。
> 路径相对本文件所在目录；"上游"列是原站对应页，供查交互式示例与逐字说明。

## 3D & 渲染

| 症状 / 触发词（中 · EN） | 概念 | 关键数字 · 一句话 | 上游 |
| --- | --- | --- | --- |
| 射线检测 / 打枪判定 / 鼠标点选 / 视线遮挡 · raycast, hitscan, picking, line of sight | [raycasting](concepts/raycasting.md) | `normalize(dir)` + 有限 `maxDistance` + 层掩码排除自己；射线无厚度，要体积用 shapecast | https://gamedev-cheatsheet.com/concepts/raycasting/ |
| 光照发黑发亮 / 斜坡算不算地面 / 反弹方向 · normals, dot product, slope | [normals](concepts/normals.md) | 可走地面 `dot(N, up) ≥ 0.7`（≈45°）；反弹 `v - 2(v·N)N`；非均匀缩放用逆转置矩阵 | https://gamedev-cheatsheet.com/concepts/normals/ |
| 远处模型白烧三角面 / LOD 频繁跳级 · level of detail, LOD popping | [level-of-detail](concepts/level-of-detail.md) | 三档约 100% / 30% / 10% 面数 + 10% 迟滞带；被隐藏的档位要停掉动画与 CPU 更新 | https://gamedev-cheatsheet.com/concepts/level-of-detail/ |
| 相机外的东西还在渲染 / 视锥剔除 · frustum culling, offscreen | [frustum-culling](concepts/frustum-culling.md) | 由 view·projection 提 6 个平面，测包围球；包围体要保守，动画/程序化几何后要更新 | https://gamedev-cheatsheet.com/concepts/frustum-culling/ |
| 屏幕特效 / 溶解 / 描边 / 全屏波光 · fragment shader, GLSL, WGSL | [fragment-shader](concepts/fragment-shader.md) | 成本 ≈ 像素覆盖次数 × 着色器复杂度；`fwidth` 做抗锯齿；`discard` 不省算力 | https://gamedev-cheatsheet.com/concepts/fragment-shader/ |
| 血条 / 伤害数字 / 名字牌 / 远景树 · billboard, face camera, sprite label | [billboarding](concepts/billboarding.md) | 世界旋转 = 相机旋转；竖直物体只绕 Y 轴；注意父级变换与四边形朝向轴 | https://gamedev-cheatsheet.com/concepts/billboarding/ |
| 转向走远路 / 万向锁 / 角度插值抖动 · quaternion, slerp, euler | [quaternions](concepts/quaternions.md) | 单位四元数 + slerp；`dot(a,b) < 0` 时取反走短弧；Euler 只用于显示/输入 | https://gamedev-cheatsheet.com/concepts/quaternions/ |
| 贴花闪烁 / 两个面抢像素 / 远处深度打架 · z-fighting, depth precision | [z-fighting](concepts/z-fighting.md) | 近裁面 0.1 起、远裁面按视距收紧；贴花抬 ~1 cm 或 polygon offset(-1, -4) | https://gamedev-cheatsheet.com/concepts/z-fighting/ |
| 贴图错位 / 上下颠倒 / 局部拉伸 · UV mapping, unwrap, UV island | [uv-mapping](concepts/uv-mapping.md) | UV 取 0–1；接缝放隐蔽边；各面纹素密度一致；UV 岛间留几像素 padding | https://gamedev-cheatsheet.com/concepts/uv-mapping/ |
| 像素画发糊 / 边缘发虚 · texture filtering, nearest, bilinear, point | [texture-filtering](concepts/texture-filtering.md) | 像素画 `NEAREST` + 关 mipmap；照片/3D 用 `LINEAR`；整数倍缩放；过滤 ≠ mipmap | https://gamedev-cheatsheet.com/concepts/texture-filtering/ |
| 远处纹理闪烁 / 爬行 · mipmaps, trilinear, anisotropic | [mipmaps](concepts/mipmaps.md) | 逐级减半至 1×1（显存 +1/3）；三线性过滤；斜视地面 4–8× 各向异性；图集留 padding | https://gamedev-cheatsheet.com/concepts/mipmaps/ |
| 低模加凹凸细节 · normal map, tangent space, bump | [normal-map](concepts/normal-map.md) | 切线空间；按线性数据加载；凹凸反向就翻绿通道；不改变剪影 | https://gamedev-cheatsheet.com/concepts/normal-map/ |
| 材质换光照就不对 / 金属发黑 · PBR, albedo, roughness, metallic, ORM | [pbr-maps](concepts/pbr-maps.md) | albedo sRGB 且无烘焙阴影；metallic 通常 0/1；需环境反射；ORM 打包 R/G/B | https://gamedev-cheatsheet.com/concepts/pbr-maps/ |
| 2D 序列帧 / 帧动画 · sprite sheet, frame animation | [sprite-sheet-animation](concepts/sprite-sheet-animation.md) | 按 `elapsed × fps` 取帧（手绘 8–12 / 特效 24–30 fps），不按渲染帧；每帧留 1–2 px padding | https://gamedev-cheatsheet.com/concepts/sprite-sheet-animation/ |

## Game feel（手感）

| 症状 / 触发词（中 · EN） | 概念 | 关键数字 · 一句话 | 上游 |
| --- | --- | --- | --- |
| 帧率一变速度就变 / 计时不准 · delta time, frame-rate independent | [delta-time](concepts/delta-time.md) | 位移与计时全乘 `dt`（秒）；`dt` 上限 ~0.05 s；平滑用 `1 - exp(-k·dt)` | https://gamedev-cheatsheet.com/concepts/delta-time/ |
| 离开平台后按跳没反应 · coyote time, ledge grace | [coyote-time](concepts/coyote-time.md) | 窗口 0.10–0.15 s（常用 0.12）；起跳即清零；与输入缓冲分开计时 | https://gamedev-cheatsheet.com/concepts/coyote-time/ |
| 移动/UI 生硬 / 菜单弹出 · easing, tween, easeOut | [easing](concepts/easing.md) | `t = clamp(elapsed/duration)`；UI 移动 ~0.3 s；有界的值别用会过冲的曲线 | https://gamedev-cheatsheet.com/concepts/easing/ |
| 打击没感觉 / 屏幕乱抖 / 相机漂移 · screen shake, trauma | [screen-shake](concepts/screen-shake.md) | trauma 0–1，每次命中 +0.3–0.6，衰减 ~1/s，幅度 `trauma²`，叠在稳定位姿上 | https://gamedev-cheatsheet.com/concepts/screen-shake/ |
| 落地/起跳像塑料 / 形变滑进地面 · squash and stretch | [squash-and-stretch](concepts/squash-and-stretch.md) | 拉伸 ~1.3、落地压到 ~0.7，另一轴取倒数，0.15 s 回弹，轴心放脚底 | https://gamedev-cheatsheet.com/concepts/squash-and-stretch/ |
| 相机跟着微小移动晃 / 转身抖动 · camera deadzone | [camera-deadzone](concepts/camera-deadzone.md) | 居中死区约屏宽 1/4；越过边缘只补超出量；最终目标要夹到关卡边界 | https://gamedev-cheatsheet.com/concepts/camera-deadzone/ |
| 提前按键被吞 / 连招吞输入 · input buffering | [input-buffering](concepts/input-buffering.md) | 缓冲 ~0.1 s，可执行的第一帧消费并清零；与"按住"区分 | https://gamedev-cheatsheet.com/concepts/input-buffering/ |
| 角色一推就满速 / 松手立刻停 · acceleration, friction, moveTowards | [acceleration-and-friction](concepts/acceleration-and-friction.md) | 0.1–0.2 s 到满速、~0.1 s 停住；反向速度时减速 ×2；空中减半 | https://gamedev-cheatsheet.com/concepts/acceleration-and-friction/ |
| 打中但看不出打中 · hit stop, hit pause | [hit-stop](concepts/hit-stop.md) | 冻结 50–100 ms（按伤害缩放），只停攻守双方；冻结计时用不受缩放的时钟 | https://gamedev-cheatsheet.com/concepts/hit-stop/ |
| 一次伤害扣多段 / 被弹幕瞬间清空 · invincibility frames, i-frames | [invincibility-frames](concepts/invincibility-frames.md) | 0.5–1 s 无敌，~10 Hz 闪烁只做提示；伤害系统独立强制，不靠可见性 | https://gamedev-cheatsheet.com/concepts/invincibility-frames/ |

## Systems（系统）

| 症状 / 触发词（中 · EN） | 概念 | 关键数字 · 一句话 | 上游 |
| --- | --- | --- | --- |
| 子弹/特效一多就卡顿 / GC 尖峰 · object pool, pooling | [object-pooling](concepts/object-pooling.md) | 预分配峰值数量；spawn 时 reset 全部状态；耗尽策略要显式（拒绝/回收/扩容） | https://gamedev-cheatsheet.com/concepts/object-pooling/ |
| 一堆 bool 同时为真 / 动作打断 · state machine, FSM | [state-machine](concepts/state-machine.md) | 同时只有一个状态；`state × event` 转移表；无表项的事件忽略；enter/update/exit | https://gamedev-cheatsheet.com/concepts/state-machine/ |
| 判定框和精灵不贴合 / 一刀多段命中 · hitbox, hurtbox | [hitbox-hurtbox](concepts/hitbox-hurtbox.md) | hitbox 只在攻击有效帧开启；每次挥击记录已命中目标；别用精灵包围盒 | https://gamedev-cheatsheet.com/concepts/hitbox-hurtbox/ |
| 寻路绕不过去 / 单位撞墙 · A star, pathfinding, navmesh | [pathfinding](concepts/pathfinding.md) | `f = g + h`，二叉堆；四向 Manhattan / 八向 octile；启发函数不得高估 | https://gamedev-cheatsheet.com/concepts/pathfinding/ |
| 火花/烟/彩带 · particle system, emitter | [particle-system](concepts/particle-system.md) | 发射量按 `rate·dt` 累积，不按帧；生命期/速度给区间；粒子来自池并有上限 | https://gamedev-cheatsheet.com/concepts/particle-system/ |
| 物理抖动/爆开 / 高帧率不稳定 · fixed timestep, accumulator | [fixed-timestep](concepts/fixed-timestep.md) | 累加器 + 1/60 步进，帧时长上限 0.25 s；渲染用 `alpha` 在两次物理状态间插值 | https://gamedev-cheatsheet.com/concepts/fixed-timestep/ |
| 单位绕目标打转 / 挤成一坨 · steering, arrive, separation | [steering-behaviors](concepts/steering-behaviors.md) | `steering = clamp(desired - velocity)`；maxForce 约 4×maxSpeed/s；arrive 在减速半径内降速 | https://gamedev-cheatsheet.com/concepts/steering-behaviors/ |
| 子弹穿墙 / 高速物体穿透 · tunneling, swept collision | [tunneling](concepts/tunneling.md) | 扫掠 ray/shapecast，或子步进使单步 < 物体尺寸一半；开 CCD | https://gamedev-cheatsheet.com/concepts/tunneling/ |
| 同一 seed 重建不出同一世界 · seeded noise, PRNG, Perlin | [seeded-noise](concepts/seeded-noise.md) | `mulberry32` 等 PRNG + 3–5 个八度（频率×2、振幅×0.5）；存档只存 seed | https://gamedev-cheatsheet.com/concepts/seeded-noise/ |

## Performance（性能）

| 症状 / 触发词（中 · EN） | 概念 | 关键数字 · 一句话 | 上游 |
| --- | --- | --- | --- |
| 掉帧但不知道慢在哪 · frame budget, 16.67 ms | [frame-budget](concepts/frame-budget.md) | 60 fps = 16.67 ms / 120 fps = 8.33 ms；分系统打点，看 p95，先修最大项 | https://gamedev-cheatsheet.com/concepts/frame-budget/ |
| 同屏几百个箱子就掉帧 · draw calls, instancing, batching | [draw-calls](concepts/draw-calls.md) | 同 mesh + 同材质走实例化；静态物体可合并；换材质/贴图会断批 | https://gamedev-cheatsheet.com/concepts/draw-calls/ |
| 对象一多碰撞就平方爆炸 · spatial partitioning, broad phase, grid | [spatial-partitioning](concepts/spatial-partitioning.md) | 均匀网格，格边长 ≈ 2× 最大物体；网格只是粗筛，窄相位仍要精确测试 | https://gamedev-cheatsheet.com/concepts/spatial-partitioning/ |
| 透明特效/烟雾糊成一片还慢 · overdraw, transparency | [overdraw](concepts/overdraw.md) | 每像素被着色次数；裁紧四边形、限制叠层、重特效半分辨率；alpha=0 不免费 | https://gamedev-cheatsheet.com/concepts/overdraw/ |
| 一两帧突然很长 / AI 集中算 · time slicing | [time-slicing](concepts/time-slicing.md) | 分 4–8 桶，每帧只跑一桶；移动/动画仍每帧更新；留出反应延迟预算 | https://gamedev-cheatsheet.com/concepts/time-slicing/ |
| 贴图切换导致断批 / 精灵图集 · texture atlas, sprite sheet | [texture-atlas](concepts/texture-atlas.md) | 一图集一材质 → 一批；2 px 起步的内边距 + 边缘外扩防 mip 渗色 | https://gamedev-cheatsheet.com/concepts/texture-atlas/ |
| 大世界一次性加载 / 边界反复加载 · chunk streaming, world streaming | [chunk-streaming](concepts/chunk-streaming.md) | 固定块尺寸；卸载半径 > 加载半径（迟滞）；异步加载并给激活留预算 | https://gamedev-cheatsheet.com/concepts/chunk-streaming/ |

## 具体引擎（第 3 跳）

| 文件 | 内容 | 什么时候看 |
| --- | --- | --- |
| [engines/compare.md](engines/compare.md) | 40 个概念 → Unity / Godot 4 的 API 名对照 + 关键差异 | 想知道"这东西在 Unity/Godot 里叫什么" |
| [engines/unity.md](engines/unity.md) | Unity（C#）短例程：移动/土狼/射线/命中冻结/无敌帧/相机/对象池/状态机/CCD | 要在 Unity 里落地 |
| [engines/godot.md](engines/godot.md) | Godot 4（C#）同题例程 + Godot 特有坑（`snake_case` → `PascalCase`、`MoveAndSlide`、物理属性版本差异） | 要在 Godot 里落地 |

> 例程**未经编译验证**，只是接线骨架；数值与坑仍以 `concepts/` 为准。

## 跨概念清单（第 3 跳）

| 清单 | 什么时候用 |
| --- | --- |
| [checklists/frame-budget.md](checklists/frame-budget.md) | 要回答"为什么掉帧 / 16.67 ms 花在哪 / 优化后怎么验收" |
| [checklists/game-feel-tuning.md](checklists/game-feel-tuning.md) | 要一次性定一组手感参数（跳跃、命中、相机、UI 动效） |
| [checklists/performance-review.md](checklists/performance-review.md) | 上线前性能复查：绘制、透明、剔除、LOD、流式加载的检查顺序 |
