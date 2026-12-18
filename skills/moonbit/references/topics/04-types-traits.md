# 04 · 类型、trait、可见性与 derive

> **检索词**：方法 / method / trait / impl / extend / operator / 运算符重载 / trait object / 可见性 / pub / derive /
> Show / Debug / 属性 attribute
> **来源**：
> <https://docs.moonbitlang.com/en/latest/language/methods.html> ·
> <https://docs.moonbitlang.com/en/latest/language/derive.html> ·
> <https://docs.moonbitlang.com/en/latest/language/packages.html> ·
> <https://docs.moonbitlang.com/en/latest/language/attributes.html>

## 方法系统

方法就是与某个类型关联的顶层函数：定义时在名字前加 `Type::`。

```moonbit
///|
struct Rect {
  width : Double
  height : Double
}

///|
fn Rect::area(self : Rect) -> Double {       // 实例方法
  self.width * self.height
}

///|
fn Rect::new(w : Double, h : Double) -> Rect {  // 静态方法（无需 self）
  { width: w, height: h }
}

///|
let r = Rect::new(3.0, 4.0)
let a = r.area()            // 点调用：首参类型匹配
let b = Rect::area(r)       // 限定调用（等价）
```

- 调用形式：`x.method(args)` 或 `Type::method(x, args)`；方法按首参类型自动解析，支持不同类型同名方法。
- 方法只能定义在**类型所在包**；外部类型只能在当前包定义**私有 local method**（会警告覆盖上游方法），
  或直接写接收该类型的普通函数。
- `#as_free_fn` 可把方法同时暴露为自由函数（如 `decrement(10)` 与 `(10).decrement()`）。
- 方法别名：`#alias` 可给函数/方法起别名并控制可见性。

## 运算符重载

| 运算符 | 机制 |
| --- | --- |
| `+` / `-` / `*` / `/` / `%` | trait `Add` / `Sub` / `Mul` / `Div` / `Mod` |
| `==` / `!=`、`<` / `>` / `<=` / `>=` | trait `Eq`、`Compare` |
| 一元 `-` | trait `Neg` |
| `&` / `\|` / `^` | trait `BitAnd` / `BitOr` / `BitXOr` |
| `<<` / `>>` | trait `Shl` / `Shr` |
| `x[i]` / `x[i] = v` / `x[a:b]` | 方法 + `#alias("_[_]")` / `#alias("_[_]=_")` / `#alias("_[_:_]")` |

```moonbit
///|
struct Vector(Int32, Int32)

///|
pub impl Add for Vector with fn add(self, other) {
  Vector(self.0 + other.0, self.1 + other.1)
}
```

注意：`impl` 的可见性独立（`pub impl` 才对外暴露实现）；`Compare` 的 `compare` 返回 `-1/0/1`
（`self < other` 为 `-1`）。

## trait 系统

```moonbit
///|
pub(open) trait Named {                 // pub(open)：外部包可实现
  fn name(Self) -> String               // 声明里写 fn；Self 指实现类型
}

///|
pub(open) trait WithDefault {
  fn greet(Self) -> String = _           // = _ 表示有默认实现
  fn hello(Self) -> String
}

///|
impl WithDefault with fn greet(self) {   // 默认实现写在 impl Trait with ...
  "hello " + self.hello()
}

///|
impl Named for Rect with fn name(_self) {
  "rect"
}

///|
extend Rect with Named::{name}           // 显式挂成方法，才能 r.name()
```

| 主题 | 规则 |
| --- | --- |
| trait 可见性 | 默认 abstract（外部不可实现）；`pub trait` 只读（可调用方法、不可外部 impl）；`pub(open) trait` 完全开放 |
| 默认实现 | 声明 `fn m(Self) -> T = _`，并在 `impl Trait with fn m(...) { ... }` 给默认体；实现者可覆盖 |
| 全默认 trait | 仍需显式 `impl Trait for Type`（或 `impl Trait for Type with ...`）表示已实现 |
| 依赖其他 trait | `trait Object: Position + Draw {}`；实现子 trait 必须也实现父 trait |
| **`extend`** | `impl` **不会**自动把 trait 方法挂到类型上；要 `x.method()` 必须 `extend Type with Trait::{method}`；导出用 `pub extend` |
| 调用 trait 方法 | 无 `extend` 时用 `Trait::method(x)`；泛型参数用单约束可直接点调用，多约束/父 trait 用限定调用 |
| 空 trait | 当前空 trait 自动为所有类型实现（警告/特殊行为，别依赖） |
| `#must_implement_one` | 要求每个实现至少显式实现一个（或指定集合中的一个）默认方法 |

```moonbit
///|
// 泛型约束：T 必须实现 Eq + Named（多约束时方法用限定调用）
fn[T : Eq + Named] describe(value : T) -> String {
  "\{Named::name(value)}:\{Show::to_string(value)}"
}
```

### trait 对象（运行时多态）

```moonbit
///|
pub(open) trait Animal {
  fn speak(Self) -> String
}

///|
pub fn chorus(animals : Array[&Animal]) -> String {
  let mut out = ""
  for a in animals {
    out += a.speak()
  }
  out
}

let d : &Animal = Duck("d")       // 期望类型是 &Animal 时可省略 `as &Animal`
let animals : Array[&Animal] = [Duck("a"), Fox("b")]
```

- trait 对象写作 `&Trait`；把 `T`（实现 trait）装进 `&Trait` 用 `t as &Trait`（期望类型明确时可省）。
- **object-safe** 条件：方法的首个参数必须是 `Self`，且 `Self` 在方法类型中只出现一次（就是首参）。
- trait 对象也可扩方法；父 trait 方法用限定调用或显式 `extend &Derived with Super::{…}`。

### 一致性（coherence）

- **只有类型所在包能定义该类型的方法**（local method 是可空白的私有例外）。
- **只有类型所在包或 trait 所在包能写 `impl Trait for Type`**；因此不能给 `Result` 实现 `Add`
  这类"外部 trait + 外部类型"（E4061）。
- 想给外部类型加能力：定义自己的 trait 并 `impl`（需 trait 在你包里）；或写包内私有 local method。

## 内置 trait 与派生

```moonbit
trait Eq      { fn op_equal(Self, Self) -> Bool }        // == / !=
trait Compare : Eq { fn compare(Self, Self) -> Int32 }   // -1 / 0 / 1
trait Hash    { fn hash_combine(Self, Hasher) -> Unit; fn hash(Self) -> Int32 }
trait Show    { fn output(Self, Logger) -> Unit; fn to_string(Self) -> String }
trait Default { fn default() -> Self }
```

`#derive(...)` 放在类型定义前：

| 派生 | 用途 / 备注 |
| --- | --- |
| `Eq`、`Compare` | `==` / `<` 等；字段按声明顺序比较，enum 按构造子定义顺序 |
| `Debug` | 调试/测试输出；配合 `debug_inspect` / `debug` / `\{Repr(x)}`；**推荐默认派生** |
| `Default` | `Default::default()`（需期望类型）；enum 必须恰好有一个无参构造子 |
| `Hash` | 可作为 Map/Set 键 |
| `ToJson` / `FromJson` | 序列化/反序列化；`ToJson::to_json(x)` 或 `json_inspect` |
| `Arbitrary` / `Shrink` | 属性测试用；**需在 `moon.pkg` 导入 `"moonbitlang/core/quickcheck"`** |
| `Show` | **已弃用**（warning 27 `deprecated_syntax`）：调试用 `Debug`；只有真正需要展示格式时才手写 `impl Show` |

```moonbit
///|
#derive(Debug, Eq, Compare, Hash, Default, ToJson, FromJson)
pub(all) struct Point {
  x : Int32
  y : Int32
}

///|
pub extend Point with Debug::{to_repr}          // 派生实现不会自动成为点调用方法
pub extend Point with Eq::{equal, not_equal}
pub extend Point with Compare::{compare, lt, le, gt, ge}
pub extend Point with Default::{default}
pub extend Point with ToJson::{to_json}
```

- **派生 = 生成 trait 实现**；要让 `p.equal(q)` / `p.to_repr()` 这类点调可用，仍需 `extend`（否则用
  `Eq::equal(p, q)` / `Debug::to_repr(p)`）。
- `ToJson` / `FromJson` 的 `style="legacy"` / `"flat"` 等高级布局参数不稳定且部分已弃用；
  要精确控制 JSON 布局请手写 `impl ToJson` / `impl FromJson`。
- 派生要求所有字段都实现对应 trait（例如 `Debug` 要求每个字段 `Debug`）。

## 可见性

| 写法 | 含义 |
| --- | --- |
| `fn` / `let` | 包内私有（默认） |
| `pub fn` / `pub let` | 对外公开 |
| `type T` | 抽象类型：外部只见名字，不见表示 |
| `priv type T` | 完全不可见 |
| `pub struct S { … }` | **只读**：外部可读字段/模式匹配，不可构造或改 `mut` 字段 |
| `pub(all) struct S { … }` | **完全公开**：可构造、读、改 |
| `pub enum` / `pub(all) enum` | 同上：`pub` 只读（可匹配），`pub(all)` 可构造 |
| `priv field : T`（struct 内） | 字段对外完全隐藏 |
| `pub(open) trait` | 外部可实现；`pub trait` 只读；`trait` 抽象 |

- `pub` 实体不能引用私有类型（参数/返回/公开字段）——编译期检查。
- 读写的边界：`pub` struct 的字段在外部只读，但**同包内**无限制。
- trait 的实现也有可见性：`impl`（不带 `pub`）只在本包生效；对外要用 `pub impl`。

## `using` 与重导出

```moonbit
///|
using @parser { parse, parse_fragment }          // 引入当前包作用域（不导出）
pub using @parser { type ParseError }            // 重导出（对外）
```

- `pub using` 适合门面包（facade）重导出**公共包**的 API；不要把 `internal/*` 里的公共具体类型
  靠 `pub using` 暴露给外部（隐式方法归属不可靠）。需要转换就写显式 wrapper。

## 常用属性（`moon explain --attribute`）

| 属性 | 作用 |
| --- | --- |
| `#derive(...)` | 生成内置 trait 实现（见上） |
| `#deprecated` / `#deprecated("msg")` | 标记弃用并在使用时警告 |
| `#cfg(cond)` | 按 `target` / `platform` / `debug` / `release` 条件编译声明 |
| `#alias(name, visibility?)` | 函数/方法别名或下标运算符别名 |
| `#as_free_fn(...)` | 方法额外暴露为自由函数 |
| `#export_name("sym")` | `foreign_library` 中导出符号名 |
| `#external` | 声明外部类型（`externref` / `any` / `void*`） |
| `#borrow` / `#owned` | FFI 参数所有权约定 |
| `#callsite(autofill(...))` | 自动填充 `SourceLoc` / `ArgsLoc` |
| `#inline` / `#inline(never)` | 内联提示 |
| `#skip` / `#coverage.skip` | 跳过测试（仍类型检查）/ 跳过覆盖率 |
| `#doc(hidden)` | 从生成文档中隐藏 |
| `#internal(category[, msg])` | 标记内部 API，其他模块使用会报 alert |
| `#warnings("±name")` | 为单个顶层声明配置警告 |
| `#visibility(change_to="readonly")` | 未来可见性变更提示 |
| `#non_exhaustive` | 允许未来新增构造子 |
| `#must_implement_one` | trait 要求至少实现一个指定/任意方法 |
| `#proof_pure` / `#proof_external` / `#proof_import` | 形式化验证用（见 13 主题） |

## 常见坑

- **E4015**：写 `impl Named for S ...` 后直接 `s.name()` → 必须补 `extend S with Named::{name}`，
  或调用 `Named::name(s)`。
- **派生方法点调用**：`#derive(Debug)` 后 `p.to_repr()` 也需要 `extend Point with Debug::{to_repr}`。
- **`#derive(Show)`** 已弃用；`println(数组/结构体)` 会触发 warning 20（deprecated Show）；
  调试用 `Debug` / `debug_inspect` / `debug(x)` / `\{Repr(x)}`。
- **E4061**：给外部类型实现外部 trait 不允许；给外部类型加方法也不行（除非私有 local method）。
- **`pub` 默认只读**：外部想 `Point::{ x: 1, y: 1 }` 构造或改字段必须 `pub(all)`（字段 `mut`）。
- **trait 实现不够公开**：`impl` 不带 `pub` 时对其他包不可见，下游看不到该 trait 实现。
- **泛型约束里的点调用**：单一约束可用点调用；多约束/父 trait 方法用 `Trait::method(x)`，避免歧义。
