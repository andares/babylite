# Unity / Godot 对照层（第 3 跳）

概念文件讲**机制与数值**，这一层讲**同一个机制在两个引擎里叫什么、怎么写**。

| 文件 | 内容 |
| --- | --- |
| [compare.md](compare.md) | 40 个概念 → Unity / Godot API 名对照表，含关键差异 |
| [unity.md](unity.md) | Unity（C#）小例程：移动、土狼时间、射线、命中冻结、对象池… |
| [godot.md](godot.md) | Godot 4（C#）同题小例程 |

> ## ⚠️ 这些示例未编译验证
>
> 仓库里**没有** Unity / Godot 环境，示例是按官方文档写成的最小骨架，**没有编译、没有在编辑器里跑过**。
> 抄之前按你实际安装的版核对一次 API；名字或签名对不上时，以引擎版本自带的文档为准。
> 数值仍然来自概念文件（那部分是有出处的），引擎 API 只是"接线方式"。

## 版本基线

| 引擎 | 基线 | 备注 |
| --- | --- | --- |
| Unity | 2022.3 LTS / Unity 6 | C# 9-ish；新版 Input System 与旧 `Input` 并存 |
| Godot | 4.3+（.NET 版） | **只有 4.x 的 .NET 版能用 C#**；3.x 与标准版不行 |

## 命名约定（别抄错）

- **Unity C#**：`PascalCase` 成员，`MonoBehaviour` 的 `Update()` / `FixedUpdate()`，协程用 `IEnumerator`。
- **Godot 4 C#**：类名 `PascalCase`，**属性/方法也是 `PascalCase`**（官方文档正文写的是 GDScript 的
  `snake_case`，对照表在 C# 侧要转一层：`move_and_slide()` → `MoveAndSlide()`，`is_on_floor()` → `IsOnFloor()`）。
- Godot C# 的节点类必须是 `public partial class`（源生成器要求），文件名与类名一致。

## 怎么用

1. 在 [compare.md](compare.md) 找到概念对应的 API 名；
2. 需要完整一点的结构就去 [unity.md](unity.md) 或 [godot.md](godot.md) 抄骨架；
3. 机制本身（数值、坑、自检）回 [../concepts/](../INDEX.md)。

## 官方文档

- Unity Scripting API：https://docs.unity3d.com/ScriptReference/
- Unity 手册（LOD / 批处理 / 物理）：https://docs.unity3d.com/Manual/
- Godot 4 类参考：https://docs.godotengine.org/en/stable/classes/
- Godot 4 C# 基础：https://docs.godotengine.org/en/stable/tutorials/scripting/c_sharp/
