# Godot 4 例程（C#）

> ⚠️ **未编译验证**：以下代码按 Godot 4 官方文档写成的最小骨架，仓库里没有 Godot 环境，没编译、没运行。
> 版本基线 **Godot 4.3+ 的 .NET 版**（标准版不支持 C#）。抄之前按你的版本核对。
> 数值与坑的依据在 [../concepts/](../INDEX.md)，这里只解决"在 Godot 里怎么接线"。

## 0. 两条 C# 约定（不遵守会编译不过）

- 节点类必须 `public partial class`（源生成器要求），且**文件名与类名一致**（`Player.cs` ↔ `Player`）。
- 官方文档正文写的是 GDScript 的 `snake_case`；C# 侧转成 `PascalCase`：
  `velocity` → `Velocity`、`move_and_slide()` → `MoveAndSlide()`、`is_on_floor()` → `IsOnFloor()`。

## 1. 移动 + 重力 + 土狼时间 + 输入缓冲

把 [acceleration-and-friction](../concepts/acceleration-and-friction.md)、[coyote-time](../concepts/coyote-time.md)、
[input-buffering](../concepts/input-buffering.md) 串在一个 `CharacterBody3D` 里。

```csharp
using Godot;

public partial class Player : CharacterBody3D
{
    [Export] public float MaxSpeed = 6f;
    [Export] public float Accel = 60f;
    [Export] public float Decel = 40f;
    [Export] public float Gravity = 24f;
    [Export] public float JumpSpeed = 9f;

    private double _grace;    // 土狼时间剩余
    private double _buffer;   // 输入缓冲剩余

    public override void _PhysicsProcess(double delta)
    {
        // 输入：-Z 是 Godot 的前方
        var input = new Vector3(
            Input.GetAxis("move_left", "move_right"),
            0f,
            Input.GetAxis("move_forward", "move_back"));
        var target = input.Normalized() * MaxSpeed;

        float rate = input.LengthSquared() > 0f ? Accel : Decel;
        if (target.X * Velocity.X < 0f || target.Z * Velocity.Z < 0f) rate *= 2f;

        float dt = (float)delta;
        float vx = Mathf.MoveToward(Velocity.X, target.X, rate * dt);
        float vz = Mathf.MoveToward(Velocity.Z, target.Z, rate * dt);

        if (IsOnFloor())
        {
            _grace = 0.12;
            if (Velocity.Y < 0f) Velocity = new Vector3(vx, 0f, vz);
            else Velocity = new Vector3(vx, Velocity.Y, vz);
        }
        else
        {
            _grace = System.Math.Max(0.0, _grace - delta);
            Velocity = new Vector3(vx, Velocity.Y - Gravity * dt, vz);
        }

        _buffer = Input.IsActionJustPressed("jump")
            ? 0.1
            : System.Math.Max(0.0, _buffer - delta);

        if (_buffer > 0 && _grace > 0)
        {
            Velocity = new Vector3(Velocity.X, JumpSpeed, Velocity.Z);
            _buffer = 0;
            _grace = 0;
        }

        MoveAndSlide();   // 内部做扫掠/滑动，所以角色本身不易隧穿
    }
}
```

`MoveAndSlide()` 用的是 `Velocity`（单位/秒），**不要**先乘 `delta` —— 这是 Godot 文档明确点名的常见错误。

## 2. 射线检测（返回 `Godot.Collections.Dictionary`）

```csharp
using Godot;

public partial class Aim : Node3D
{
    [Export] public uint HitMask = 0xFFFFF;

    public bool TryCast(Vector3 from, Vector3 dir, out Vector3 point, out Vector3 normal)
    {
        var space = GetWorld3D().DirectSpaceState;
        var query = PhysicsRayQueryParameters3D.Create(from, from + dir * 100f);
        query.CollisionMask = HitMask;
        query.CollideWithAreas = false;      // Area3D 默认不算命中

        var hit = space.IntersectRay(query);
        if (hit.Count == 0)
        {
            point = normal = Vector3.Zero;
            return false;
        }

        point = hit["position"].As<Vector3>();
        normal = hit["normal"].As<Vector3>();
        var collider = hit["collider"].As<GodotObject>();
        return true;
    }
}
```

其余键：`collider_id` / `rid` / `shape` / `metadata`。**只在 `_PhysicsProcess` 里查**——其他时机物理空间可能被锁。

## 3. 命中冻结（不要动 `Engine.TimeScale`）

```csharp
public partial class HitStop : Node
{
    private ulong _untilMsec;

    public void Trigger(int milliseconds) =>
        _untilMsec = System.Math.Max(_untilMsec, Time.GetTicksMsec() + (ulong)milliseconds);

    public bool Frozen => Time.GetTicksMsec() < _untilMsec;
}
```

`Time.GetTicksMsec()` 是墙钟，**不受** `Engine.TimeScale` 影响，所以冻结计时不会被自己停住。
表现层配合 `AnimationPlayer.SpeedScale = 0`；输入照常 `IsActionJustPressed`；粒子和 UI 不停。

## 4. 无敌帧

```csharp
private double _invuln;
[Export] public Sprite3D Visual;

public override void _Process(double delta)
{
    _invuln = System.Math.Max(0.0, _invuln - delta);
    Visual.Visible = _invuln <= 0 || Time.GetTicksMsec() / 100 % 2 == 0;   // ~10 Hz
}

public void ApplyDamage(int amount)
{
    if (_invuln > 0) return;
    _health -= amount;
    _invuln = 0.75;                                  // 判定层强制
    Velocity += _knockbackDir * 6f;                  // 受击击退
}
```

## 5. 相机：死区 + trauma 抖动

```csharp
public partial class FollowCamera : Camera3D
{
    [Export] public Node3D Target;
    [Export] public Vector2 Deadzone = new(0.25f, 0.2f);
    [Export] public float MaxShakeOffset = 0.25f;

    private Vector3 _basePos;
    private float _trauma;
    private readonly FastNoiseLite _noise = new() { Frequency = 1.4f, Seed = 1 };

    public void AddTrauma(float amount) => _trauma = Mathf.Min(1f, _trauma + amount);

    public override void _Process(double delta)
    {
        _trauma = Mathf.Max(0f, _trauma - (float)delta);

        // 死区：只补超出量（世界空间近似）
        Vector3 offset = Target.GlobalPosition - _basePos;
        float ex = offset.X - Mathf.Clamp(offset.X, -Deadzone.X, Deadzone.X);
        float ey = offset.Y - Mathf.Clamp(offset.Y, -Deadzone.Y, Deadzone.Y);
        _basePos += new Vector3(ex, ey, 0f);

        float amp = _trauma * _trauma * MaxShakeOffset;
        float t = Time.GetTicksMsec() / 1000f;
        HOffset = _noise.GetNoise2D(t * 20f, 0f) * amp;
        VOffset = _noise.GetNoise2D(0f, t * 20f) * amp;

        GlobalPosition = _basePos;   // HOffset/VOffset 只是 2D 屏幕偏移，不改 3D 位姿
    }
}
```

`HOffset` / `VOffset` 只影响 2D 投影，所以**玩法射线用 `GlobalPosition` 时完全不受抖动影响**——这是 Godot 做
[screen-shake](../concepts/screen-shake.md) 的一个便利。

## 6. 对象池（无内置，自己写）

Godot 没有 `ObjectPool<T>`；用 `PackedScene` + 栈管理。

```csharp
public partial class BulletPool : Node
{
    [Export] public PackedScene BulletScene;
    [Export] public int Prewarm = 32;

    private readonly Stack<Bullet> _idle = new();

    public override void _Ready()
    {
        for (int i = 0; i < Prewarm; i++) _idle.Push(NewBullet());
    }

    private Bullet NewBullet()
    {
        var b = BulletScene.Instantiate<Bullet>();
        AddChild(b);
        b.Deactivate();
        return b;
    }

    public Bullet Acquire()
    {
        var b = _idle.Count > 0 ? _idle.Pop() : NewBullet();
        b.Activate();
        return b;
    }

    public void Release(Bullet b)
    {
        b.Deactivate();
        _idle.Push(b);          // 归还一次，别在多个回调里重复 Release
    }
}
```

## 7. 状态机（显式转移表）

```csharp
public enum State { Idle, Run, Jump, Attack, Hit }

private static readonly System.Collections.Generic.Dictionary<(State, string), State> Table = new()
{
    [(State.Idle, "move")]   = State.Run,
    [(State.Run, "stop")]    = State.Idle,
    [(State.Run, "jump")]    = State.Jump,
    [(State.Jump, "land")]   = State.Idle,
    [(State.Idle, "attack")] = State.Attack,
    [(State.Attack, "done")] = State.Idle,
    // 空中攻击没有表项 → 忽略
};

private void OnEvent(string evt)
{
    if (!Table.TryGetValue((_state, evt), out var next)) return;
    Exit(_state);
    _state = next;
    Enter(_state);
}
```

`AnimationTree` 管的是动画混合，不是玩法状态——别把它当唯一状态机。

## 8. 高速物体 / 隧穿

- `CharacterBody3D.MoveAndSlide()` 自带扫掠，角色通常不会穿墙。
- 子弹这类 `RigidBody3D`：连续碰撞检测属性**跨版本改过**——4.4 起是 bool `ContinuousCd` /
  `UseContinuousCollisionDetection()`，更早的 4.x 是枚举。抄之前先看你版本里 `RigidBody3D` 的属性名。
- 自己算扫掠用 `PhysicsDirectSpaceState3D.IntersectShape`（配 `PhysicsShapeQueryParameters3D`），
  或用 `PhysicsRayQueryParameters3D` 做细长投射物的近似。

## 9. 其余主题的落点

| 概念 | Godot 4 做法 |
| --- | --- |
| [LOD](../concepts/level-of-detail.md) | `GeometryInstance3D.VisibilityRangeBegin/End` + `VisibilityRangeFadeMode` |
| [视锥剔除](../concepts/frustum-culling.md) | 内置；`Camera3D.IsPositionInFrustum` 可手测 |
| [四元数](../concepts/quaternions.md) | `Quaternion.Slerp` / `Basis.Slerp`；朝向常用 `LookAt(target)` |
| [Z-fighting](../concepts/z-fighting.md) | `Camera3D.Near ≈ 0.1`；用 `Decal` 节点或几何抬升（无材质级 polygon offset） |
| [A*](../concepts/pathfinding.md) | `NavigationAgent3D`（运行时）；网格用 `AStarGrid2D`（`Region` / `SetPointSolid` / `GetIdPath`） |
| [粒子](../concepts/particle-system.md) | `GpuParticles3D` + `ParticleProcessMaterial`（`Amount`）；CPU 版 `CpuParticles3D` |
| [固定步长](../concepts/fixed-timestep.md) | 物理写 `_PhysicsProcess`；`Engine.PhysicsTicksPerSecond = 60`；开启项目设置里的物理插值 |
| [绘制调用](../concepts/draw-calls.md) | `MultiMeshInstance3D` + `MultiMesh`（每实例变换）；静态合批由渲染器内部处理 |
| [图集](../concepts/texture-atlas.md) | `AtlasTexture`（区域视图）；打包自己做，注意边缘外扩 |
| [UV 映射](../concepts/uv-mapping.md) | `SurfaceTool.SetUV(...)`；`ArrayMesh.AddSurfaceFromArrays` 用 `Mesh.ArrayType.TexUV` |
| [纹理过滤](../concepts/texture-filtering.md) | `BaseMaterial3D.TextureFilter` 选 Nearest / Linear；像素画 Nearest + 关 mipmap |
| [Mipmap](../concepts/mipmaps.md) | `Image.GenerateMipmaps()`；材质 `TextureFilter` 选带 Mipmaps / Anisotropic 的档位 |
| [精灵表动画](../concepts/sprite-sheet-animation.md) | `AnimatedSprite2D` + `SpriteFrames`；或 `AtlasTexture` 手动切帧 |
| [法线贴图](../concepts/normal-map.md) | `BaseMaterial3D.NormalEnabled` + `NormalTexture` / `NormalScale`；纹理导入设 Normal Map |
| [PBR 贴图](../concepts/pbr-maps.md) | `StandardMaterial3D` / `ORMMaterial3D`：`AlbedoTexture`、`RoughnessTexture`、`MetallicTexture`、`AOTexture` |
| [流式加载](../concepts/chunk-streaming.md) | `ResourceLoader.LoadThreadedRequest` + `LoadThreadedGetStatus`；后台线程 `WorkerThreadPool` |
| [帧预算](../concepts/frame-budget.md) | `Performance.GetMonitor(Performance.Monitor.TimeProcess)`、`Engine.GetFramesPerSecond()` |
