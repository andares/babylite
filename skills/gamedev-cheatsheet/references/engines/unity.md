# Unity 例程（C#）

> ⚠️ **未编译验证**：以下代码按 Unity 官方文档写成的最小骨架，仓库里没有 Unity 环境，没编译、没运行。
> 版本基线 **Unity 2022.3 LTS / Unity 6**。抄之前按你的版本核对；旧 `Input` 与新 Input System 不共存。
> 数值与坑的依据在 [../concepts/](../INDEX.md)，这里只解决"在 Unity 里怎么接线"。

## 1. 移动 + 重力 + 土狼时间 + 输入缓冲

一个脚本把 [acceleration-and-friction](../concepts/acceleration-and-friction.md)、[coyote-time](../concepts/coyote-time.md)、
[input-buffering](../concepts/input-buffering.md) 串起来；`CharacterController` 不参与物理模拟，所以要自己积竖直速度。

```csharp
using UnityEngine;

[RequireComponent(typeof(CharacterController))]
public class PlayerMotor : MonoBehaviour
{
    [SerializeField] float maxSpeed = 6f, accel = 60f, decel = 40f;
    [SerializeField] float gravity = -25f, jumpSpeed = 9f;
    [SerializeField] string jumpButton = "Jump";

    CharacterController cc;
    Vector3 velocity;       // x/z 是水平速度，y 是竖直速度
    float grace;            // 土狼时间剩余
    float buffer;           // 输入缓冲剩余

    void Awake() => cc = GetComponent<CharacterController>();

    void Update()
    {
        float dt = Time.deltaTime;

        // --- 水平：朝目标速度逼近，反向时减速加倍 ---
        var input = new Vector3(Input.GetAxisRaw("Horizontal"), 0f, Input.GetAxisRaw("Vertical"));
        input = Vector3.ClampMagnitude(input, 1f);
        var target = input * maxSpeed;
        float rate = input.sqrMagnitude > 0f ? accel : decel;
        if (target.x * velocity.x < 0f || target.z * velocity.z < 0f) rate *= 2f;
        velocity.x = Mathf.MoveTowards(velocity.x, target.x, rate * dt);
        velocity.z = Mathf.MoveTowards(velocity.z, target.z, rate * dt);

        // --- 竖直 + 土狼时间 ---
        if (cc.isGrounded)
        {
            grace = 0.12f;
            if (velocity.y < 0f) velocity.y = -2f;   // 贴地，避免积累负速度
        }
        else
        {
            grace = Mathf.Max(0f, grace - dt);
            velocity.y += gravity * dt;
        }

        // --- 输入缓冲 ---
        buffer = Input.GetButtonDown(jumpButton) ? 0.1f : Mathf.Max(0f, buffer - dt);

        if (buffer > 0f && grace > 0f)
        {
            velocity.y = jumpSpeed;
            buffer = 0f;    // 一次按键只跳一次
            grace = 0f;     // 用掉土狼窗口
        }

        cc.Move(velocity * dt);   // 顺序：先更新速度，再 Move；isGrounded 反映上一次 Move
    }
}
```

要点：`cc.isGrounded` 是**上一次 `Move` 之后**的结论，所以判定写在 `Move` 之前没问题，但不要在
`Move` 之后立刻用它做"落地"事件（会晚一帧）。

## 2. 射线检测 + 法线

```csharp
public LayerMask hitMask;

bool TryCast(Vector3 origin, Vector3 dir, out RaycastHit hit) =>
    Physics.Raycast(origin, dir, out hit, 100f, hitMask, QueryTriggerInteraction.Ignore);

// 命中之后
// hit.point / hit.normal / hit.distance / hit.collider

bool walkable = Vector3.Dot(hit.normal, Vector3.up) >= 0.7f;   // ≈45°
Vector3 bounce = Vector3.Reflect(velocity, hit.normal);
```

`Physics.Raycast` 的层掩码是 `LayerMask`（位掩码），不是图层编号；`~0` 表示全部。
需要"有体积"的检测用 `Physics.SphereCast` / `Physics.CapsuleCast`。

## 3. 命中冻结（不要动 `Time.timeScale`）

```csharp
public class HitStop : MonoBehaviour
{
    float remaining;

    public void Trigger(float seconds) => remaining = Mathf.Max(remaining, seconds);

    // 在需要冻结的对象自己的 Update 里调用；返回 true 表示这一帧不推进模拟
    public bool Tick()
    {
        if (remaining <= 0f) return false;
        remaining -= Time.unscaledDeltaTime;   // 不受时间缩放影响
        return true;
    }
}
```

局部冻结做法：`Tick()` 返回 true 时跳过位移与 `Animator`（或设 `animator.speed = 0`），
输入照常采集（`Update` 仍会跑），UI/粒子不受影响。全局 `Time.timeScale = 0` 会让计时器、音频、网络一起停。

## 4. 无敌帧

```csharp
float invuln;
[SerializeField] SpriteRenderer visual;

void Update()
{
    invuln = Mathf.Max(0f, invuln - Time.deltaTime);
    visual.enabled = invuln <= 0f || Mathf.Repeat(Time.time * 10f, 1f) > 0.5f;  // ~10 Hz 闪烁
}

public void ApplyDamage(int amount)
{
    if (invuln > 0f) return;
    health -= amount;
    invuln = 0.75f;                       // 伤害系统强制，不依赖可见性
    rb.AddForce(knockback, ForceMode.VelocityChange);
}
```

## 5. 相机：死区 + trauma 抖动

```csharp
public class FollowCamera : MonoBehaviour
{
    [SerializeField] Transform target;
    [SerializeField] Camera cam;
    [SerializeField] Vector2 deadzone = new(0.25f, 0.2f);   // 屏幕比例
    [SerializeField] float maxShakeOffset = 0.25f;

    Vector3 basePos;
    float trauma;

    public void AddTrauma(float amount) => trauma = Mathf.Clamp01(trauma + amount);

    void LateUpdate()
    {
        float dt = Time.deltaTime;

        // 死区：只补"超出"的部分（这里用世界空间近似，实际可按视口换算）
        Vector3 offset = target.position - basePos;
        float ex = offset.x - Mathf.Clamp(offset.x, -deadzone.x, deadzone.x);
        float ey = offset.y - Mathf.Clamp(offset.y, -deadzone.y, deadzone.y);
        basePos += new Vector3(ex, ey, 0f);

        // 抖动：trauma² × 平滑噪声，叠加在稳定位姿上，不累加
        trauma = Mathf.Max(0f, trauma - dt);
        float amp = trauma * trauma * maxShakeOffset;
        float t = Time.time * 20f;
        var shake = new Vector3(
            Mathf.PerlinNoise(t, 0f) - 0.5f,
            Mathf.PerlinNoise(0f, t) - 0.5f,
            0f) * 2f * amp;

        cam.transform.position = basePos + shake;
    }
}
```

`basePos` 只被死区推进，`shake` 每帧重算，所以松手后相机不会永久偏移。

## 6. 对象池（Unity 内置）

```csharp
using UnityEngine.Pool;

public class BulletSpawner : MonoBehaviour
{
    [SerializeField] Bullet bulletPrefab;
    ObjectPool<Bullet> pool;

    void Awake()
    {
        pool = new ObjectPool<Bullet>(
            createFunc: () => Instantiate(bulletPrefab),
            actionOnGet: b => b.gameObject.SetActive(true),
            actionOnRelease: b => b.gameObject.SetActive(false),
            actionOnDestroy: b => Destroy(b.gameObject),
            collectionCheck: true,      // 重复 Release 会在编辑器里报错
            defaultCapacity: 32,
            maxSize: 256);
    }

    public void Fire(Vector3 pos, Vector3 dir)
    {
        var b = pool.Get();
        b.Launch(pos, dir, onDone: () => pool.Release(b));   // 结束回调里归还，恰好一次
    }
}
```

## 7. 状态机（显式转移表）

```csharp
public enum State { Idle, Run, Jump, Attack, Hit }

static readonly Dictionary<(State, string), State> Table = new()
{
    [(State.Idle, "move")]   = State.Run,
    [(State.Run, "stop")]    = State.Idle,
    [(State.Run, "jump")]    = State.Jump,
    [(State.Jump, "land")]   = State.Idle,
    [(State.Idle, "attack")] = State.Attack,
    [(State.Attack, "done")] = State.Idle,
    // 空中按攻击：没有表项 → 忽略
};

void OnEvent(string evt)
{
    if (!Table.TryGetValue((state, evt), out var next)) return;
    Exit(state);
    state = next;
    Enter(state);
}
```

## 8. 高速物体（防隧穿）

```csharp
rb.collisionDetectionMode = CollisionDetectionMode.ContinuousDynamic;   // 子弹/快速平台
// 有体积的扫掠：
if (Physics.SphereCast(prevPos, radius, dir, out var hit, distance, mask))
{
    transform.position = hit.point - dir * radius;   // 留出半径，别贴面
}
```

## 9. 其余主题的落点（不写完整代码）

| 概念 | Unity 做法 |
| --- | --- |
| [LOD](../concepts/level-of-detail.md) | `LODGroup` + 三档 `LOD`，按屏幕占比自动换；被隐藏档位的动画要停 |
| [视锥剔除](../concepts/frustum-culling.md) | 内置；自定义批处理时用 `GeometryUtility.CalculateFrustumPlanes` 手动测 |
| [Z-fighting](../concepts/z-fighting.md) | `Camera.nearClipPlane ≈ 0.1`；ShaderLab 用 `Offset -1, -4` |
| [A*](../concepts/pathfinding.md) | `NavMeshAgent.SetDestination` + `NavMesh.SamplePosition`；自制网格才手写 A* |
| [粒子](../concepts/particle-system.md) | `ParticleSystem.MainModule`（`maxParticles`）、`Emit(count)` |
| [固定步长](../concepts/fixed-timestep.md) | 物理写 `FixedUpdate` + `Time.fixedDeltaTime`；`Rigidbody.interpolation = Interpolate` |
| [绘制调用](../concepts/draw-calls.md) | `Graphics.DrawMeshInstanced` / `MaterialPropertyBlock` / `StaticBatchingUtility.Combine` |
| [图集](../concepts/texture-atlas.md) | Sprite Atlas 资产；运行时可 `SpriteAtlasManager.atlasRequested` |
| [UV 映射](../concepts/uv-mapping.md) | 在 DCC 展开；`Mesh.uv` / `Mesh.SetUVs(...)` |
| [纹理过滤](../concepts/texture-filtering.md) | `TextureImporter.filterMode = FilterMode.Point/Bilinear/Trilinear`；像素画用 Point + 关 mipmap |
| [Mipmap](../concepts/mipmaps.md) | `TextureImporter.mipmapEnabled`、`anisoLevel` 与 `QualitySettings.anisotropicFiltering` |
| [精灵表动画](../concepts/sprite-sheet-animation.md) | `SpriteRenderer.sprite` 切帧（`Sprite.Create` 取贴图子区域）或 Animator / AnimationClip |
| [法线贴图](../concepts/normal-map.md) | `TextureImporter.textureType = TextureImporterType.NormalMap`；Shader 里用 `UnpackNormal` |
| [PBR 贴图](../concepts/pbr-maps.md) | URP / HDRP Lit：`_BaseMap`、`_BumpMap`、`_MetallicGlossMap`；Standard：`_MainTex`、`_Metallic`、`_Glossiness` |
| [流式加载](../concepts/chunk-streaming.md) | `SceneManager.LoadSceneAsync(..., LoadSceneMode.Additive)` 或 Addressables |
