# 05 · 标准库与容器

> **检索词**：标准库 / core / String / StringView / Bytes / BytesView / Array / FixedArray / ArrayView / Map / Set /
> Option / Result / Json / Iter / StringBuilder / Buffer / 数值转换 / 切片 / 视图
> **来源**：
> <https://docs.moonbitlang.com/en/latest/language/fundamentals.html> ·
> <https://docs.moonbitlang.com/en/latest/language/packages.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moonide/index.html> ·
> <https://mooncakes.io/docs/moonbitlang/core/>

## 先查 API，别猜名字

标准库 `moonbitlang/core` 随工具链内置（`~/.moon/lib/core`），**不需要**写进 `moon.mod` 依赖；
但除 `prelude` / 编译内置（`Int32`、`String`、`Bool`、`Unit` 等）外，**普通 core 包必须显式 import**：

```moonbit
// moon.pkg
import {
  "moonbitlang/core/json",
  "moonbitlang/core/string",
  "moonbitlang/core/encoding/utf8",
}
```

最准的签名与文档来自本机工具链：

```bash
moon ide doc 'String'                 # 类型与全部方法
moon ide doc 'String::*find*'         # 通配方法名
moon ide doc '@json'                  # 包导出符号（该包需已 import）
moon ide doc '@encoding/utf8'
moon ide doc 'ArrayView::to_owned'
```

> 坑：`moon ide doc '@pkg'` 在当前 `moon.pkg` 未 import 该包时会返回空；先加 import，或看 `moon ide doc ''`。

## 数值类型与字面量

| 类型 | 宽度/说明 | 字面量 / 后缀 |
| --- | --- | --- |
| `Int16` / `UInt16` | 16 位整数 | 期望类型重载，或转换 |
| `Int32` / `UInt32` | 32 位有/无符号；**默认整数字面量** | `42` / `42U` |
| `Int64` / `UInt64` | 64 位 | `1000L` / `14UL` |
| `Double` | 64 位 IEEE754，默认浮点字面量 | `3.14` |
| `Float` | 32 位 | `3.14F` 或期望类型 |
| `Byte` | 0..255 | `b'x'` / 期望类型重载 |
| `BigInt` | 任意精度 | `10000000000000000000000N` |
| `Char` | Unicode 标量值 | `'a'`、`'\u{1F600}'` |

- `Int` / `UInt` 仍是 `Int32` / `UInt32` 的别名，但 `moon fmt` 与官方示例统一用显式宽度名字。
- **字面量重载不是类型转换**：`let x : Byte = 255` 可以；把一个 `Int32` 变量赋给 `Byte` 不行，
  用 `to_byte()` / `to_int()` 等转换（转换后范围检查/截断语义按具体方法文档）。
- 浮点 IEEE 语义：`-0.0 == 0.0`，`NaN != NaN`；`compare` 遇 NaN 未指定，排序/搜索用
  `Float::total_compare` / `Double::total_compare`（NaN 排在最前，-0.0 与 0.0 相等）。
- 位运算：`&`、`|`、`^`、`<<`、`>>`；无 `++`/`--`。

## 字符串：`String` / `StringView` / `Char`

`String` 是 **UTF-16 code unit** 序列，不是字节串：

```moonbit
let s = "hello world"
let code : UInt16 = s[0]              // 索引返回 UTF-16 code unit
let ch : Char? = s.get_char(0)        // Some('h')
let v : StringView = s[1:4]           // "ell"；索引按 UTF-16 code unit
let c : Char = '='

// 切片三种边界策略（UTF-16 偏移）：
let clamped = s[0:100]                // 越界钳制，不拆代理对；倒置范围得空串
let exact = s.exact_view(start=0, end=5)   // 边界不合法则 panic
let maybe = s.get_view(start=0, end=5)     // 不合法返回 None
```

| 任务 | 写法 |
| --- | --- |
| 遍历字符（Unicode 安全） | `for c in s { … }`（`String::iter` 按字符） |
| 取字符 | `s.get_char(i) -> Char?`；避免用 `s[i]` 比较字符（返回 `UInt16`） |
| 切片/前导子串 | `s[:]`、`s[a:b]`、`s.trim()`、`split`、`split_once`、`has_prefix`、`find` |
| 字符串插值 | `"x=\{x}, y=\{y}"`；表达式不能含 `{}`/`"`/换行 |
| 多行字符串 | `#\|raw` / `$\|interp`；不要混用 |
| 拼接 | `a + b` 或 `StringBuilder` + `sb <+ "…"` |
| UTF-8 互转 | `@utf8.encode(s) -> Bytes` / `@utf8.decode(bytes) -> String raise Malformed` / `decode_lossy`（import `moonbitlang/core/encoding/utf8`） |
| 视图转拥有者 | `view.to_owned()`（旧的 `.to_string()` / `.to_bytes()` / `.to_array()` 已弃用） |

**坑**：

- `String` 的 `.length()` / 切片索引单位是 UTF-16 code unit；一个 emoji 通常占 2 个单位。
  `"𝄞"` 长度是 2（不是 1 也不是 4）。`grapheme` 簇仍可能由多个 char 组成。
- 字符串插值要求被插值类型实现 `Show`；自定义类型要调试输出，优先 `Debug` + `\{Repr(x)}` 或
  `debug_inspect`，不要为此派生 `Show`（已弃用）。
- `s[0] == '='` 能编译（字面量重载），但 `let eq : Char = '='; s[0] == eq` 不行：
  用 `s.get_char(0) == Some(eq)` 或 `s[0] == '='`。

## 字节：`Byte` / `Bytes` / `BytesView` / `Buffer`

| 类型 | 所有权 / 可变 | 何时用 |
| --- | --- | --- |
| `Bytes` | 拥有、不可变、定长 | 最终字节载荷、API 边界、序列化数据 |
| `BytesView` | 借用、不可变视图 | 解析/切片已有字节且不复制 |
| `Array[Byte]` | 拥有、可变、可增长 | 通用可变字节存储 |
| `FixedArray[Byte]` | 拥有、可变、定长 | 固定工作缓冲区 |
| `ArrayView[Byte]` / `MutArrayView[Byte]` | 借用只读 / 可变 | 传切片不转移所有权 / 原地修改借用区 |
| `@buffer.Buffer` | 拥有、可变、可增长 | 逐段构造字节，最后 `.to_bytes()` |

```moonbit
let b0 : Bytes = b"abcd"
let b1 : Bytes = [0xff, 0x00, 0x01]     // 数组字面量按期望类型重载
let view : BytesView = b1[1:3]          // b"\x00\x01"
let b2 : Bytes = b0 + b1                // 拼接
let text : Bytes = b"a=\{42}"           // 插值按 UTF-8 编码
```

`@buffer.Buffer` 提供 `write_int_be/le`、`write_uint_be/le`、`write_double_be/le`、`write_string_utf8`、
`write_leb128` 等，适合编码二进制协议；用 `import "moonbitlang/core/buffer"`。

## 数组家族

| 类型 | 长度 | 可变 | 说明 |
| --- | --- | --- | --- |
| `Array[T]` | 可增长 | 是 | 默认 `[1, 2, 3]` 的类型；`push` / `pop` / `map` / `filter` / `fold` / `eachi` |
| `FixedArray[T]` | 定长 | 是 | `FixedArray::make(n, init)` 或 `makei(n, i => …)`；`get` 安全、`arr[i]` 越界 panic |
| `ReadOnlyArray[T]` | 定长 | 只读 | 编译期只读视图 |
| `ArrayView[T]` | 视图 | 只读 | `arr[a:b]` / `arr[:]`；可隐式从上面三者转来 |
| `MutArrayView[T]` | 视图 | 可变借用 | `arr.mut_view(...)`；用于原地修改借用区 |

```moonbit
let arr : Array[Int32] = [1, 2, 3]
arr.push(4)
let fixed : FixedArray[Int32] = [1, 2, 3]      // 期望类型重载
let grid : FixedArray[FixedArray[Int32]] = FixedArray::makei(3, _i => FixedArray::makei(3, _j => 0))
let view : ArrayView[Int32] = arr[1:3]
let copy : Array[Int32] = view.to_owned()
```

**坑**：

- `FixedArray::make(n, value)` 对引用类型会**所有格子共享同一个对象**（例如
  `FixedArray::make(3, FixedArray::make(3, 0))` 三行其实是同一行）。要逐格不同用
  `FixedArray::makei(n, i => …)`。
- 数组/Map 通过引用改内容不需要 `let mut`（只有重新绑定变量才要）；元素越界用 `get(i) -> T?`
  安全访问，或先检查 `length()`。
- 视图持有原数组的 start/end 偏移：**视图存活期间修改原数组是程序错误**（可能读到已移除元素）；
  需要快照就先 `.to_owned()` / `copy()`。
- 数组字面量按期望类型重载为 `Array` / `FixedArray` / `ReadOnlyArray` / `ArrayView`（`String` 为
  `Char` 序列，`Bytes` 为 `Byte` 序列）。没有期望类型时默认 `Array`。
- 视图 → 拥有者一律 `.to_owned()`；旧 `.to_string()` / `.to_bytes()` / `.to_array()` 已弃用。

## `Map` 与 `Set`

- `Map[K, V]` **保留插入顺序**；字面量 `{ "a": 1 }`，空 map 写 `Map([])`。
- `map.get(k) -> V?` 安全；`map[k]` 缺失会 panic；`map[k] = v` 插入/覆盖；
  `remove(k)` / `remove_and_get(k)` / `contains(k)` / `keys()` / `values()` / `iter2()`。
- 遍历：`for k, v in map { … }`（`Iter2`，顺序为插入顺序）；或 `map.iter2()`。
- 键必须实现 `Hash + Eq`；自定义类型用 `#derive(Hash, Eq)`。**不要用 NaN 当键**。
- Map 模式：`match map { { "a": x, "missing"? : None, .. } => … }`（总是 open，需 `..`）。
- `Set[T]` 在 `moonbitlang/core/set` 与 `hashset` 等包；用 `moon ide doc '@set'` / `'@hashset'` 查具体名字。

## `Option` 与 `Result`

```moonbit
let x : Int32? = Some(3)             // T? 等价 Option[T]
let y : Int32? = None
let z = x.unwrap_or(0)               // 3
let mapped = x.map(v => v + 1)       // Some(4)
if x is Some(v) { println(v) }       // 模式匹配拆包

let r : Result[Int32, String] = Ok(1)
match r {
  Ok(v) => println(v)
  Err(e) => println(e)
}
```

- 常用方法（按 `moon ide doc` 确认具体版本）：`unwrap` / `unwrap_or` / `unwrap_or_else` /
  `unwrap_or_default` / `map` / `map_or` / `filter` / `or` 等；`Result` 有 `map` / `map_err` /
  `to_option` / `unwrap_err`。
- **注意**：`Result[T, E]` 的 `E` 若为 error 类型（`suberror`/`Error`），签名使用会触发
  warning 78 `result_error_return`——可失败 API 优先用 `raise` 效果（见 06 主题）。

## `Json`

```moonbit
// 需要 import "moonbitlang/core/json"
let j : Json = { "name": "moonbit", "count": 2, "tags": ["a", "b"] }
let text = j.stringify(indent=2)
let parsed : Json = @json.parse(text)         // raise ParseError
let ok : Bool = @json.valid(text)
```

- `Json` 的构造：`Json::null()`、`Json::boolean(b)`、`Json::number(d)`、`Json::string(s)`、
  `Json::array(arr)`、`Json::object(map)`、`Json::empty_object()`；期望类型为 `Json` 时可直接用字面量。
- `@json.parse` / `@json.valid` 是**自由函数**（不存在 `Json::parse`）；`Json::stringify` 是方法。
- 结构化取值优先用 **JSON 模式匹配**（见 `references/topics/11-code-mode-parsing.md`），
  避免层层 `Json` 构造子判断。
- 自定义类型用 `#derive(ToJson, FromJson)`；`json_inspect` 是 prelude 提供的测试辅助（不要写 `@json.inspect`）。

## `Iter` / `Iter2` 与惰性序列

- `Iter[T]` 是外部迭代器（`next() -> T?`），**单次消费**；`map` / `filter` / `concat` 惰性、无中间分配；
  `each` / `fold` / `collect` 消费它。
- `for x in xs` 依赖 `xs.iter()`；`for i, x in xs` 依赖 `iter2()`；Map 的 `for k, v in m` 走 `iter2()`。
- 可显式构造：`Iter(fn() -> T? { … })`；`[| 1, 2, ..xs |]` 是 Iter 字面量（惰性，元素在构造时求值）。
- 用 `for x in start.until(n)` 之类的范围迭代器；`Iter` 从 `moonbitlang/core/iter` 或 `builtin` 引入。

## `StringBuilder` 与流式写入

```moonbit
let sb = StringBuilder()
sb.write_string("hello ")
sb.write_char('M')
sb <+ " {= 1 + 2}"        // <+ 是模板写入语法：分段调用 write_string / write_object
let out : String = sb.to_string()
```

`StringBuilder` 同时实现 `Logger`（供 `Show::output` 使用）与 `Debug`/`Show`。
`<+` 会把插值字符串拆成 `write_string` + `write_string_interpolation`（即 `write_object`），
适合流式拼接大量片段；普通短拼接用 `+` 即可。

## 常用 core 包（按需 import）

| 包 | 用途 |
| --- | --- |
| `moonbitlang/core/builtin` / `prelude` | `Array`、`Map`、`String`、`Option`、`Result`、`StringBuilder` 等预导入内容 |
| `array` / `string` / `bytes` / `buffer` | 容器与字节构造 |
| `set` / `hashmap` / `hashset` / `sorted_map` / `sorted_set` | 各类映射/集合（`Map` 本身在 builtin/prelude） |
| `json` | `Json` 解析/序列化/`FromJson`/`ToJson` |
| `lexbuf` | `StringScanner` / `BytesScanner` / `Lexbuf`（`lexscan` 用） |
| `encoding/utf8` | `@utf8.encode` / `@utf8.decode` |
| `path` / `env` | 路径、`args()`、环境变量、`exit` |
| `random` / `math` | 随机、数学（按 `moon ide doc ''` 看当前包列表） |
| `debug` / `test` / `quickcheck` / `bench` / `coverage` | 调试、测试、属性测试、基准、覆盖率 |
| `async` 及子包（`async/fs`、`async/process`、`async/stdio`、`async/http`、`async/socket`…） | 异步运行时与 IO（实验性 API，见 09 主题） |
| `immut/vector` / `immut/hashmap` / `immut/hashset` / `immut/sorted_map` / `immut/sorted_set` | 不可变数据结构 |

> 包列表随工具链版本变化；以 `moon ide doc ''`（模块内）或 `ls ~/.moon/lib/core` 为准。

## 常见坑

- **core 包没 import**：`@json` / `@test` / `@utf8` / `@string` 等都会报 E4037，即使它是标准库。
- **`s[i]` 是 `UInt16`**：不要拿它和 `Char` 变量比较；要字符用 `get_char` / `for c in s`。
- **视图转换**：`.to_owned()` 而不是旧 `.to_string()`/`.to_bytes()`/`.to_array()`。
- **`FixedArray::make` 共享引用**：引用元素用 `makei`。
- **`{}` 空字面量**：`Map([])` / `Json::empty_object()` / `Record::{}` / `{ () }` 写明确。
- **`println(结构体/数组)`**：会走已弃用的 `Show` 并发 warning 20；用 `debug(x)` / `debug_inspect` /
  `\{Repr(x)}`（`Debug`）。
- **视图存活期间改原容器**：未定义行为；先复制。
- 包 API 不确定时先 `moon ide doc`，不要从 Rust/JS 标准库照搬方法名。
