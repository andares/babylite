# 概念 → Unity / Godot API 对照

一行一个概念。左列链到机制文件（数值、坑、自检在那边），中间是**引擎里干这件事的 API**，
右列是**最容易踩的差异**。

> ⚠️ 示例与 API 名按官方文档整理，**未在本仓库编译验证**。版本基线：Unity 2022.3 LTS+ / Godot 4.3+ (.NET)。
> Godot 侧写 C# 名（官方正文是 GDScript 的 `snake_case`）。

## 3D & 渲染

| 概念 | Unity（C#） | Godot 4（C#） | 关键差异 |
| --- | --- | --- | --- |
| [01 射线检测](../concepts/01-raycasting.md) | `Physics.Raycast(origin, dir, out RaycastHit hit, maxDist, layerMask)` | `GetWorld3D().DirectSpaceState.IntersectRay(PhysicsRayQueryParameters3D.Create(from, to))` | Unity 用 layer mask；Godot 用 `CollisionMask`（+ `CollideWithAreas`）。Godot 返回 `Godot.Collections.Dictionary`，键为 `position` / `normal` / `collider` |
| [02 法线](../concepts/02-normals.md) | `hit.normal`、`Vector3.Dot`、`Vector3.Reflect` | `result["normal"]`、`Vector3.Dot`、`Vector3.Bounce`（= `v - 2(v·n)n`） | Godot 的 `Vector3.Bounce` 语义就是反射；Unity 用 `Vector3.Reflect` |
| [03 LOD](../concepts/03-level-of-detail.md) | `LODGroup` + `LOD[]`（`LODGroup.SetLODs`） | `GeometryInstance3D.VisibilityRangeBegin/End`、`LodBias` | Unity 按屏幕占比换档；Godot 主要按距离，屏幕占比要自己算 |
| [04 视锥剔除](../concepts/04-frustum-culling.md) | 内置；`Renderer.isVisible`、`GeometryUtility.CalculateFrustumPlanes` | 内置；`Camera3D.IsPositionInFrustum`、`VisibleOnScreenNotifier3D` | 两者都默认自动剔除，手写只在做自定义批处理时才有必要 |
| [05 片元着色器](../concepts/05-fragment-shader.md) | ShaderLab + HLSL（`.shader`）+ `Material` | `shader_type spatial`（`.gdshader`）+ `ShaderMaterial` | 着色器都**不是 C#**；C# 只负责设 uniform / 参数 |
| [06 广告牌](../concepts/06-billboarding.md) | `transform.rotation = camera.transform.rotation`；或 `Quaternion.LookRotation` | `Node3D.LookAt(...)`；`Sprite3D.Billboard = BaseMaterial3D.BillboardModeEnum.Enabled` | Godot 的 `Sprite3D` 自带 billboard 开关；竖直广告牌两边都要自己压平 Y |
| [07 四元数](../concepts/07-quaternions.md) | `Quaternion.Slerp`、`Quaternion.RotateTowards`、`Quaternion.LookRotation` | `Quaternion.Slerp`、`Basis.Slerp`、`Quaternion.LookAt`? | Godot 的朝向常用 `Node3D.LookAt` + `Basis`；Unity 的 `transform.forward` 是 +Z |
| [08 深度打架](../concepts/08-z-fighting.md) | `Camera.nearClipPlane`；ShaderLab `Offset -1, -4` | `Camera3D.Near/Far`；`Decal` 节点 | Godot 材质**没有**直接的 polygon offset 属性，用 Decal 或几何抬升 |

## Game feel

| 概念 | Unity（C#） | Godot 4（C#） | 关键差异 |
| --- | --- | --- | --- |
| [09 Delta time](../concepts/09-delta-time.md) | `Time.deltaTime`（秒，float） | `_Process(double delta)` 的 `delta` | Godot 传的是 **double**，别默默当 float 用 |
| [10 土狼时间](../concepts/10-coyote-time.md) | 自己计时（`float` + `Time.deltaTime`） | 自己计时（`double` + `delta`） | 两者都没有内置，逻辑完全相同 |
| [11 缓动](../concepts/11-easing.md) | `Mathf.Lerp`、`Mathf.SmoothStep`、`AnimationCurve` | `CreateTween().TweenProperty(...)`、`Tween.SetEase/SetTrans` | Godot 的 `Tween` 是节点级一次性对象，Unity 常用协程或 DOTween |
| [12 屏幕抖动](../concepts/12-screen-shake.md) | 相机 `localPosition` 偏移 + `Mathf.PerlinNoise` | `Camera3D.HOffset/VOffset` + `FastNoiseLite.GetNoise2D` | Godot 的 H/VOffset 不影响 3D 相机矩阵，玩法射线更安全 |
| [13 挤压拉伸](../concepts/13-squash-and-stretch.md) | `transform.localScale`（2D 精灵用 `SpriteRenderer` + 父节点轴心） | `Node2D.Scale` + `Node2D.Offset`（轴心） | Unity 精灵轴心在导入设置里；Godot 用 `Offset` 现场调 |
| [14 相机死区](../concepts/14-camera-deadzone.md) | 自己算，写进相机 `transform.position` | 自己算；`Camera2D` 有 `PositionSmoothing*` 可复用 | 2D 侧 Godot 自带平滑，3D 侧两边都要手写 |
| [15 输入缓冲](../concepts/15-input-buffering.md) | 旧 `Input.GetButtonDown` / 新 Input System `action.WasPressedThisFrame()` | `Input.IsActionJustPressed("jump")` | 项目若用 Input System，`Input.*` 会被禁用 |
| [16 加速度与摩擦](../concepts/16-acceleration-and-friction.md) | `Vector3.MoveTowards`、`Mathf.MoveTowards` | `Vector3.MoveToward`（**没有 s**） | 拼写差异：Unity `MoveTowards` / Godot `MoveToward` |
| [17 命中冻结](../concepts/17-hit-stop.md) | 自己计时；`Animator.speed = 0`；`Time.unscaledDeltaTime` | 自己计时；`Time.GetTicksMsec()` 取不受缩放的时钟 | **别用** `Time.timeScale` / `Engine.TimeScale` 全局冻结 |
| [18 无敌帧](../concepts/18-invincibility-frames.md) | 计时器 + `SpriteRenderer.enabled` 闪烁 | 计时器 + `Visible` 闪烁 | 可见性只做表现，伤害判定要自己挡 |

## Systems

| 概念 | Unity（C#） | Godot 4（C#） | 关键差异 |
| --- | --- | --- | --- |
| [19 对象池](../concepts/19-object-pooling.md) | `UnityEngine.Pool.ObjectPool<T>`（内置） | 无内置池：`PackedScene.Instantiate<T>()` + `Stack<T>` 自管 | Unity 内置池有 `collectionCheck`；Godot 要自己写 acquire/release |
| [20 状态机](../concepts/20-state-machine.md) | 自己写 enum + 字典；`Animator` 只管动画 | 自己写 enum + 字典；`AnimationTree` 只管动画 | 两个引擎的"状态机"组件都**不是**玩法状态机 |
| [21 命中框/受击框](../concepts/21-hitbox-hurtbox.md) | `Physics.OverlapBox`、`Collider`、`LayerMask` | `Area3D` + `AreaEntered`/`BodyEntered`、`CollisionLayer/Mask` | Godot 用 Area3D 更常见；Unity 可用触发器或 `OverlapBox` 查询 |
| [22 A* 寻路](../concepts/22-pathfinding.md) | `NavMeshAgent.SetDestination`（引擎解）；自建网格则手写 A* | `NavigationAgent3D`（引擎解）；`AStarGrid2D` / `AStar3D`（算法内置） | Godot 直接把 A* 算法做成节点，Unity 要么 NavMesh 要么自己写 |
| [23 粒子系统](../concepts/23-particle-system.md) | `ParticleSystem` + `MainModule`（`MaxParticles`） | `GPUParticles3D` + `ParticleProcessMaterial`（`Amount`） | Godot 默认 GPU 粒子，CPU 版是 `CPUParticles3D` |
| [24 固定步长](../concepts/24-fixed-timestep.md) | `FixedUpdate()` + `Time.fixedDeltaTime`；`Rigidbody.interpolation` | `_PhysicsProcess(double delta)` + `Engine.PhysicsTicksPerSecond`；物理插值设置 | Unity 物理只在 `FixedUpdate`；Godot 两个回调都在，别把移动写错地方 |
| [25 转向行为](../concepts/25-steering-behaviors.md) | 纯向量运算（`Vector3`） | 纯向量运算（`Vector3`） | 无引擎差异，注意 `MoveToward` 拼写 |
| [26 隧穿](../concepts/26-tunneling.md) | `Rigidbody.collisionDetectionMode = ContinuousDynamic`；`Physics.SphereCast` | `RigidBody3D` 的连续碰撞检测属性（**4.4 起为 bool**，旧版是枚举）；`IntersectShape` | Godot 该属性跨版本改过名/类型，抄前先看你的版本文档 |
| [27 种子噪声](../concepts/27-seeded-noise.md) | `Mathf.PerlinNoise(x, y)`（不受种子控制）+ `System.Random` | `FastNoiseLite.Seed` + `RandomNumberGenerator.Seed` | Unity 的 `Mathf.PerlinNoise` 没有 seed 参数，要可复现就自己实现或换库 |

## Performance

| 概念 | Unity（C#） | Godot 4（C#） | 关键差异 |
| --- | --- | --- | --- |
| [28 帧预算](../concepts/28-frame-budget.md) | `Profiler`、`ProfilerRecorder`、`FrameTimingManager` | `Performance.GetMonitor(...)`、`Engine.GetFramesPerSecond()` | Unity 的 Profiler 更细（CPU/GPU 标记）；Godot 用 Performance 监视器 |
| [29 绘制调用](../concepts/29-draw-calls.md) | `Graphics.DrawMeshInstanced`、`MaterialPropertyBlock`、SRP Batcher、`StaticBatchingUtility.Combine` | `MultiMeshInstance3D`、`MultiMesh`（每实例变换） | Godot 用 MultiMesh 做实例化；合批在渲染器内部自动做 |
| [30 空间划分](../concepts/30-spatial-partitioning.md) | `Physics.OverlapSphere`（引擎 broadphase）；自建网格 | `PhysicsDirectSpaceState3D.IntersectShape`；自建网格 | 物理查询已经粗筛过，自建网格只在你不用物理引擎时才有必要 |
| [31 过度绘制](../concepts/31-overdraw.md) | Scene 视图 Overdraw 模式（Shaded → Overdraw） | 调试绘制里的 Overdraw 模式（Viewport 的 debug draw） | 两边都有可视化，先看层数再改 |
| [32 时间分片](../concepts/32-time-slicing.md) | 协程 / 自己分桶 | 自己分桶（`_PhysicsProcess` 里 `id % N`） | 无内置；协程在 Unity 里更方便 |
| [33 纹理图集](../concepts/33-texture-atlas.md) | Sprite Atlas（`SpriteAtlas` 资产）+ `SpriteAtlasManager` | `AtlasTexture`（区域）+ 2D 批处理；3D 用 MultiMesh + 纹理数组 | Godot 的 `AtlasTexture` 是运行时视图，打包要自己做 |
| [34 区块流式加载](../concepts/34-chunk-streaming.md) | `SceneManager.LoadSceneAsync(..., LoadSceneMode.Additive)`；Addressables | `ResourceLoader.LoadThreadedRequest`、`WorkerThreadPool` | Godot 4 提供线程加载 API；Unity 走 Addressables 更省心 |

## 三个最容易出错的地方

1. **Godot 的属性名大小写**：文档正文是 GDScript 写法，C# 里 `velocity` → `Velocity`、`move_and_slide()` → `MoveAndSlide()`。
2. **别用全局时间缩放做命中冻结**：`Time.timeScale = 0` / `Engine.TimeScale = 0` 会把 UI、计时器、网络一起冻住。
3. **Godot 的物理属性跨版本改过**（如连续碰撞检测 4.4 起变成 bool）：抄对照表前先确认你的小版本。
