# 03 · 语言核心

> **检索词**：语法 / 字面量 / 字符串 / 函数 / 闭包 / 参数 / 控制流 / 循环 / 模式匹配 / struct / enum / extenum /
> 泛型 / `is` / `declare` / `defer` / `guard` / spread / regex
> **来源**：
> <https://docs.moonbitlang.com/en/latest/language/fundamentals.html> ·
> <https://docs.moonbitlang.com/en/latest/language/lexical-conventions.html> ·
> <https://docs.moonbitlang.com/en/latest/language/introduction.html> ·
> <https://docs.moonbitlang.com/en/latest/language/docs.html>

## 词法与注释

- 源文件必须是合法 UTF-8。**只有行注释**：`//` 普通注释，`///` 文档注释；**没有 `/* */` 块注释**。
- 顶层块习惯以 `///|` 分隔（空文档注释行）：`moon fmt`、`moon info`、文档与未来缓存都依赖它。
- 标识符：值/函数以小写或 `_` 开头（推荐 `snake_case`）；类型/枚举构造子以大写开头（`PascalCase`）。
  函数/变量名以大写开头是编译错误；`var` 是保留字，不是关键字（用 `let` / `let mut`）。
- 分号自动插入：换行在可结束语句的 token 后可自动插 `;`；`}` 前不插。
- 属性占整行：`#derive(...)`、`#cfg(...)`、`#deprecated("...")` 等，换行不能出现在属性里。

## 字面量与内置类型

| 类别 | 写法 | 要点 |
| --- | --- | --- |
| 整数 | `42`、`1_000`、`0xFF`、`0o377`、`0b1010` | 默认 `Int32`；后缀 `L`=`Int64`、`U`=`UInt32`、`UL`=`UInt64`、`N`=`BigInt`；期望类型已知时可重载到 `Int16`/`UInt16`/`Byte`/`Double`/`Float` 等 |
| 浮点 | `3.14`、`0x1.8p1`、`1.0F` | 默认 `Double`；`F` 后缀是 `Float`；IEEE 语义，NaN 不等于自身，排序用 `total_compare` |
| 字符 | `'a'`、`'\n'`、`'\u{1F600}'` | `Char` 是 Unicode 标量值；期望类型可重载到 `Int32`/`UInt16`（须能表示） |
| 字符串 | `"hi \{name}"` | `String` 是 **UTF-16 code unit** 序列；插值 `\{expr}` 要求 `Show`，不能跨行 |
| 多行字符串 | `#\|raw`、`$\|interp \{x}` | `#\|` 原样；`$\|` 才转义/插值；不要混用两种前缀 |
| 字节 | `b'a'`、`b"\x41\o102"`、`b"hi \{x}"` | `Byte` / `Bytes`（不可变字节序列）；`Bytes` 插值按 UTF-8 编码 |
| 数组 | `[1, 2, 3]` | 默认 `Array[T]`；按期望类型重载为 `FixedArray[T]` / `ReadOnlyArray[T]` / `ArrayView[T]` / `String`(Char) / `Bytes`(Byte) |
| 映射 | `{ "a": 1, "b": 2 }` | `Map[K, V]`；字面量键必须是常量；空 `{}` 有歧义，见下 |
| JSON | `{ "a": 1 }`（期望 `Json`） | 数字/字符串/数组/映射字面量在期望 `Json` 时直接构造 JSON |
| 元组/Unit | `(1, true)`、`()` | `Unit` 是真实类型；元组用模式匹配或 `.0`/`.1` 访问 |
| Ref | `Ref::{ val: 0 }`、`r.val` | 可变单元格；顶层 `let` 不可变时用它 |

```moonbit
// 期望类型决定字面量重载；没有期望类型时默认 Int32 / Array / String
let (a, b, c, d) : (Int32, UInt32, Int64, Byte) = (1, 1, 1, 1)
let msg = "hello \{name}"        // 要求 name 实现 Show
let multi =
  #|line 1 "quoted"
  #|line 2
```

⚠️ **空 `{}` 歧义**：`{}` 可能是空 map、空 JSON 对象、空记录或块。显式写：
`Map([])`、`Json::empty_object()`、`Record::{}`（记录用类型前缀）、`{ () }`（空块）。

## 变量与表达式

- 表达式导向：`if` / `match` / 循环都是表达式；函数体最后一个表达式就是返回值（不必写 `return`）。
- `let` 不可重绑定；`let mut x = 0` 才能 `x = x + 1`（没有 `++` / `--`，用 `x += 1`）。
- 顶层 `let` / `const` 不可变；顶层 `let` 通常需要显式类型（字面量初始化可推断）。
- 引用语义：`Array` / `Map` 默认可变（通过引用改元素不需要 `mut`）；带 `mut` 字段的 struct 同理；
  `let mut` 只是允许**重新绑定变量**。
- 语句可以是：局部命名函数、`let` 绑定、赋值、`return`、任意 `Unit` 表达式。

```moonbit
fn foo() -> Int32 {
  let x = 1
  x + 1            // 尾表达式即返回值
}

fn main {
  let mut i = 0
  i += 1           // 没有 ++ / --
  println(i)
}
```

## 函数与参数

```moonbit
///|
fn add3(x : Int32, y : Int32, z : Int32) -> Int32 {   // 顶层参数/返回值必须显式标注
  x + y + z
}

///|
fn local_demo(x : Int32) -> Int32 {
  fn inc(n) { n + 1 }              // 局部函数可推断类型
  let double = n => n * 2          // 箭头函数（单参数可省括号）
  inc(x) + double(x)
}

///|
fn labelled(
  positional : Int32,
  required~ : Int32,               // 命名必填；调用 required=1 或 required~
  optional? : Int32,               // 无默认 → 类型 Int32?，调用 optional=3 自动 Some
  with_default~ : Int32 = 42,      // 可选带默认，类型 Int32
) -> String {
  "\{positional},\{required},\{Repr(optional)},\{with_default}"
}
```

| 特性 | 写法 | 说明 |
| --- | --- | --- |
| 命名参数 | `label~ : T` | 调用 `f(label=value)`，`label=label` 可缩写 `label~` |
| 可选参数（有默认） | `label~ : T = expr` | 每次调用求值；默认值可依赖前面的参数；旧写法被 `moon fmt` 改写 |
| 可选参数（无默认） | `label? : T` → 参数类型 `T?` | 不传为 `None`，传 `label=value` 自动 `Some(value)`；转发用 `label?=value` |
| 部分应用 | `x => f(a, x, b)` | `f(a, _, b)` 写法已弃用 |
| 互递归局部函数 | `letrec even = x => … and odd = x => …` | 命名 `fn` 只能引用自身和之前的局部函数 |
| 函数别名 | `#alias(g)` / `#alias(h, visibility="pub")` | 给函数加调用别名 |
| 自动填充 | `#callsite(autofill(loc))` + `loc~ : SourceLoc` | 也可填 `ArgsLoc` |
| 函数值调用 | `(if cond { f } else { g })(3)` | 任意表达式求值为函数都可应用 |

**管道与级联**（数据优先风格）：

```moonbit
x |> f(y)          // 等价 f(x, y)：把 x 插入首个参数
x |> f(y, _)       // 等价 f(y, x)：用 _ 选位置
f <| x             // 等价 f(x)：把右侧插入末尾参数
builder..write("a")..write("b")   // x..f() 等价 { x.f(); x }，适合返回 Unit 的方法链
```

`x |> x => { x + 1 }` 这类箭头函数主体要加花括号；`|>` 与 `<|` 不可把值插错位置。
`..` 级联对返回非 `Unit` 的方法会产生 warning 62（`invalid_cascade`）。

## 控制流

```moonbit
// if 是表达式；带返回值时 else 必须有
let label = if n > 0 { "pos" } else { "non-pos" }

// match 是表达式；非穷尽会有 partial_match（11）错误/警告
let res = match opt {
  Some(x) => x
  None => 0
}

// guard：不满足时走 else；guard!：不满足直接 panic（不能带 else）
fn parse_nonneg(x : Int32?) -> Int32 {
  guard x is Some(v) else { return -1 }
  v
}

fn must_have(x : Int32?) -> Int32 {
  guard! x is Some(v)
  v
}
```

> **guard 无 `else` 的规则**：编译器不能证明条件穷尽时会警告 `guard_inexhaustive`（87）——因为它可能 panic。
> 确实想 panic 就写 `guard!`；否则补 `else` 返回/处理。条件穷尽时 `guard` 已可省略 `else`，多写 `!`/`else` 会有冗余警告。

### 循环

```moonbit
while i > 0 {
  i -= 1
} nobreak {
  println("正常结束")        // 条件变 false 时执行；循环体可 break <value>
}

// C 风格 for：初始化可多变量；更新同时进行；条件可省略（无限循环）
for i = 0, j = 0; i + j < 100; i = i + 1, j = j + 1 {
  println(i)
}
for ;; { println("forever") }        // 无限循环不要写 for { ... }

// for .. in：支持 Iter（1 个变量）、Iter2（2 个变量：索引/键, 值）、范围、解构模式
for x in [1, 2, 3] { println(x) }
for k, v in { "x": 1, "y": 2 } { println("\{k}=\{v}") }
for (a, b) in [(1, 2), (3, 4)] { println(a + b) }
for x in 0..<5 { println(x) }       // 0,1,2,3,4
for x in 0..<=5 { println(x) }      // 0..5
// 降序：a>..b（不含 a） / a>=..b（含 a）

// 函数式 for：状态放在头部，用 continue 更新；nobreak 产出结果
fn sum_evens(n : Int32) -> Int32 {
  for i = 1, acc = 0; i <= n; {    // 更新子句可省略，由 continue 提供新状态
    if i % 2 == 0 {
      continue i + 1, acc + i
    } else {
      continue i + 1, acc
    }
  } nobreak {
    acc
  }
}

// 列表推导：[ for ... [if ...] => expr ]
let squares = [ for x in 1..<=5 => x * x ]
let evens = [ for x in 0..<100 if x % 2 == 0 => x ]
let names = [ for i, s in ["a", "b"] => "\{i}:\{s}" ]
```

- 标签：`outer~: for ... { break outer~ value }`、`continue outer~ ...`；**标签后是 `~:`**。
  打了标签的循环内部必须用带标签的 `break`/`continue`（否则警告 85/86）。标签也可用于块：
  `result~: { if n < 0 { break result~ -n }; n }`。
- 列表推导支持 `Iter`/`Iter2`/范围；不允许 `return`/`break`/`continue`；结果按期望类型构造
  `Array`/`FixedArray`/`ReadOnlyArray`/`String`/`Bytes`/`Json`。

### `defer` / `errdefer`

```moonbit
fn copy_stuff() -> Unit raise {
  defer println("总是清理")        // 任何退出路径都执行；后声明先执行
  let f = open_thing()!
  errdefer close_thing(f)         // 只在抛错/取消时执行；正常返回不执行
  do_work(f)
}
```

- `defer <expr>` 在离开作用域时执行（包括 `return` / `break` / `continue` / 抛错）。
- `errdefer <expr>` 只在 body 抛错或 async 取消时执行；适合回滚/关闭只在失败时泄漏的资源。
- 清理表达式本身可以抛错：抛出的错误会**替换**原错误；清理里禁止 `return`/`break`/`continue`。
- 不会抛错的 body 写 `errdefer` 会有 warning 91（`unused_errdefer`）；catch-all 只做清理再抛出
  会有 warning 92（`fragile_catch_all`），应改 `defer`/`errdefer`。

## 自定义数据类型

```moonbit
///|
struct User {
  id : Int32
  name : String
  mut email : String          // 要改字段必须标 mut
}

///|
let u = User::{ id: 0, name: "John", email: "j@doe.com" }
let u2 = User::{ ..u, email: "new@doe.com" }   // 函数式更新，未提字段继承
let name = "shorthand"
let u3 = User::{ id: 1, name, email: "x" }     // 同名字段简写

///|
enum Relation {               // 构造子必须大写；无分号/逗号也可（换行分隔）
  Smaller
  Greater
  Equal
}

///|
enum Tree[T] {
  Leaf(T)
  Node(left~ : Tree[T], value~ : T, right~ : Tree[T])   // 可带标签字段
}

///|
struct Meters(Int32)          // 元组结构体：Meters(100)，访问 .0，可模式匹配
type UserId = Int32           // 类型别名（不是新类型，不能给它加方法/impl）
```

- **`extenum`（开放枚举）**：声明不带构造子，用 `+=` 添加；跨包扩展需原类型 `pub`，
  模式匹配必须留 `_` 分支：

```moonbit
pub extenum Event
pub(all) extenum Event += { Start }
extenum Event += { Stop }                 // 跨包：pub(all) extenum @base.Event += { ... }
```

- **`#non_exhaustive` enum/suberror**：下游必须匹配已知构造子，再用 `Type::..` 兜底未来构造子
  （不要用 `_` 代替 `Type::..`；`Type::..` 的升级警告是特性）。
- **自定义构造器**：`fn IntBox::IntBox(value : Int32) -> IntBox { { value } }`，之后可 `IntBox(10)`；
  支持标签/可选参数/`raise`；**不能**用于模式匹配。
- **可变构造子字段**：只有标签字段能标 `mut`（`Node(mut left~ : Tree[X], ...)`）。
- **泛型**：`fn[T : Eq + Show] contains(xs : Array[T], x : T) -> Bool`、`struct Box[T] { value : T }`。
- **`declare`**（规格/接口草稿）：`declare fn add(x : Int32, y : Int32) -> Int32`；
  后续实现必须在名字、可见性、类型参数、参数、返回类型、效果上一致。`declare let name : T` 同样可用；
  `#alias` 放在实现上而不是 `declare` 上。
- **`...`（todo）**：合法占位表达式，编译器警告 `todo`（28）；可用来先搭骨架再补实现。

## 模式匹配

```moonbit
match value {
  0 => "zero"
  1..<10 => "small"                 // 范围模式（整数/Char；..< 排他，..<= 包含；支持 `_..<x`）
  'a'..<='z' => "lower"             // 可用于 Char
  Some(x) as whole => …             // as 绑定整个模式
  Add(a, b) | Mul(a, b) => …        // or-pattern：两侧必须绑定同名同类型变量
  [first, ..rest] => …              // 数组/字符串/字节模式；rest 是视图
  "prefix" | "other" => …
  _ => …
}
```

| 模式 | 形式 | 说明 |
| --- | --- | --- |
| 简单模式 | 字面量、常量、struct、enum、`_`、`..` | `..` 忽略结构体/枚举/数组剩余字段 |
| 数组模式 | `[a, b]`、`[a, ..rest, b]`、`[.. "yes", ..]` | 用于 `Array`/`FixedArray`/`ArrayView`/`Bytes`/`BytesView`/`String`/`StringView`；字符串/字节常量片段按精确长度匹配 |
| 位模式 | `[u4be(ver), u4be(kind), u8be(len), ..]` | 见 `references/topics/11-code-mode-parsing.md` |
| 范围模式 | `a..<b`、`a..<=b`、`a>..b`、`a>=..b` | 整数与 `Char`；`a`/`b` 可为字面量、`const`、`_` |
| Map 模式 | `{ "k": v, "opt"? : None, .. }` | 总是 open，需 `..`；`"k"? : pat` 匹配 `map[k]` 的 `Option` |
| JSON 模式 | `{ "action": "opened", "pull_request": String(t), .. }` | `Json` 值上的字面量/构造子模式；见 11 主题 |
| guard 条件 | `pat if cond => …` | guard 不参与穷尽性检查，所以还需兜底分支 |
| or-pattern 默认值 | `Pat with x = expr`、`(A \| B with x = e)` | 给未绑定变量提供默认值（默认表达式不能引用模式绑定） |

- `NaN` 常量模式永远不匹配（warning 95 `nan_pattern`）→ 用 guard 里的 `is_nan()`。
- guard 里不要改被匹配的值（不会重新求值）。
- 无标签构造子/结构体模式在类型已知时可省略类型前缀；需要明确时用 `Type::Ctor` / `T::{ ... }`。

## 特殊语法：`is`、regex、spread、标记

```moonbit
// is 表达式：返回 Bool；在 && 右侧、if 真分支、guard! 之后、while 条件中可复用绑定的名字
if x is Some(v) && v > 0 { println(v) }
guard x is [a, .. rest] else { return }
let ok = s is ['a'..<='z', ..]

// 正则字面量（详见 11 主题）
let r : Regex = re"a(b+)"
if input =~ re"^#[0-9]+" { … }

// spread：把带 iter() 的序列展开进数组/字符串/字节字面量
let all = [1, ..rest, 9]
let joined : String = ['a', .."bc", 'd']
let text = "line1\n" + "\{sep}"    // 旧拼接照常

// 管道/级联已在前面；`..` 作为范围/更新/spread 的前缀时看上下文
```

- `is` 只接受简单模式；要 `as` 绑定需加括号：`x is (Some(a) as b)`。
- 正则限制与 `lexmatch`/`lexscan` 用法见 `references/topics/11-code-mode-parsing.md`。
- `x?` 后缀与 `try?` 已在 1.0 RC 移除；`x` 的 Option 拆包用模式匹配或 `if x is Some(v)`。

## 常见坑

- 函数/变量**不能大写开头**；类型/构造子必须大写开头。
- 没有 `++` / `--`；没有 `/* */`；没有类/继承（用 struct + enum + trait）。
- `Foo` 和 `Foo::{}` 的构造：直接 `let u = User::{ … }` 最稳；只在期望类型明确时才省略类型前缀。
- `let` 解构是**单分支**的：`let { x, .. } = p` 必须穷尽；可失败匹配用 `if x is Pattern` / `match` / `guard`。
- 数组/Map/带 `mut` 字段的 struct 通过引用修改，不需要 `mut` 变量；只有重新绑定变量才要 `let mut`。
- struct 之间没有隐式转换；视图类型（`StringView`/`BytesView`/`ArrayView`）可从拥有者隐式转来，
  反向要 `.to_owned()`。
- 模式匹配遗漏分支是 `partial_match`（11）——`match` 必须有兜底或穷尽所有构造子。
- 标签后是 `~:`（`outer~: for`），调用实参用 `label=value`，模式绑定可用 `label~` 简写。
