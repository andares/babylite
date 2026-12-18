# 11 · Code mode：JSON、正则、`lexscan` 与位模式

> **检索词**：code mode / 代码模式 / 解析 / parse / JSON 模式匹配 / `@json` / regex / 正则 / `=~` / `lexmatch` /
> `lexscan` / `StringScanner` / `BytesScanner` / `reb` / bitstring / 位模式 / 二进制 / IPv4 / StatsD
> **来源**：
> <https://docs.moonbitlang.com/en/latest/language/fundamentals.html> ·
> <https://www.moonbitlang.cn/blog/moonbit-1-0-rc> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/script-mode.html>

> **为什么重要**：MoonBit 官方把 **code mode**（agent 写一小段程序解析/变换数据，而不是用 shell 管道拼）
> 当作 1.0 的核心场景。编译器快、模式匹配强（JSON/位/正则）、`lexscan` 带扫描游标，
> 特别适合“从 JSON 事件提取字段、从文本扫 token、从二进制读字段”这类自动化。

## JSON：解析、构造、序列化

```moonbit
---
import { "moonbitlang/core/json" }
---

///|
fn main {
  let source = #|{"name":"moonbit","version":1,"tags":["a","b"]}
  let value : Json = @json.parse(source)          // 自由函数，raise ParseError
  println(value.stringify(indent=2))
  let ok : Bool = @json.valid(source)
  let built : Json = { "ok": ok, "count": 2 }     // 期望类型 Json 时字面量重载
  println(built.stringify())
}
```

- API 名：`@json.parse(StringView, max_nesting_depth?, reject_duplicate_keys?, preserve_number_repr?) -> Json raise ParseError`；
  `Json::stringify(self, escape_slash?, indent?, replacer?) -> String`；`@json.valid(StringView) -> Bool`；
  `@json.to_json(x)` / `ToJson::to_json(x)`；`@json.from_json::[T]` 需类型。
- **不存在 `Json::parse`**（是自由函数 `@json.parse`）；`Json` 构造方法：
  `Json::null()`、`Json::boolean(...)`、`Json::number(d)`、`Json::string(s)`、`Json::array(arr)`、
  `Json::object(map)`、`Json::empty_object()`。
- 自定义类型：`#derive(ToJson, FromJson)`；JSON 布局要精确控制时手写 trait，不稳定的 `repr`/`rename_all`
  等派生参数不要依赖。

### JSON 模式匹配（code mode 的核心）

```moonbit
///|
pub fn opened_title(event : Json) -> String? {
  match event {
    { "action": "opened", "pull_request": { "title": String(title), .. }, .. } =>
      Some(title)
    _ => None
  }
}
```

- 在 `Json` 上，数字/字符串/数组/对象字面量就是模式；`String(title)` / `Array(items)` /
  `Number(n, ..)` / `Object(x)` 等构造子模式拆具体类型；`..` 忽略未列出的字段。
- 匹配失败不会抛错，走 `_` 分支；类型在匹配成功的分支里被编译器收窄。
- 取字段前先确认类型；不要假设顶层一定是对象（`match` 的 `_` 兜底）。

## 正则字面量与 `=~`

```moonbit
let r : Regex = re"a(b+)"
const IDENT : Regex = re"[A-Za-z_]" + re"[A-Za-z0-9_]*"

if input =~ re"^#[0-9]+" {
  println("issue ref")
}
```

- `re"..."` 类型 `Regex`，编译期校验；`+`（连接）与 `|`（选择）可组合常量。
- `=~` 在 `StringView` 上**搜索**（不是整串匹配；要整串加 `^`/`$`），返回 `Bool`；右侧必须是正则常量表达式
  （字面量 / `const` / 常量组合，不是运行时 `Regex` 变量）。
- 锚点 `^` `$` 只匹配整个输入的首尾（非 multiline）；`.` 匹配包括换行。
- 支持：字符类 `[abc]`、`[^abc]`、`[a-z]`、POSIX 类 `[[:digit:]]`、`[[:alpha:]]`、`[[:space:]]`、
  `[[:word:]]`、`[[:xdigit:]]`；量词 `* + ? {n} {n,} {n,m}` 及非贪婪 `*?` 等；分组 `( … )`、`(?: … )`、
  `(?<name> … )`、`|`；断言 `^ $ \b \B`；作用域修饰 `(?i: … )`。
- **不支持**：`\d` `\D` `\s` `\S` `\w` `\W`（用 POSIX 类）、`\xHH` 字节转义（用 `\uXXXX` 或普通字符）、
  lookahead / lookbehind / 反向引用 / 字符类集合运算。`{}` 字面量写 `[{]` 而不是 `\{`。
- 命名捕获 `(?<id>…)` 属于 `Regex` 值（`Regex::execute` + `MatchResult::named_group`）；
  要用 MoonBit 绑定符则用 `as` / `lexmatch`。
- `Regex::execute` 是首次匹配（first-match），没有 longest-match 模式。

## `lexmatch`：一次性多分支匹配

```moonbit
///|
fn classify(s : StringView) -> String {
  lexmatch s {
    re"^[a-z]+" as word => "word:\{word}"
    re"^[0-9]+" => "num"
    _ => "other"
  }
}
```

- `lexmatch input [with first|longest] { case => body ... _ => fallback }`；输入可为 `String`/`StringView`/`Bytes`/`BytesView`。
- 策略：默认 `first`（按分支顺序选第一个能匹配的）；`longest`（选消费最长前缀的分支，每条正则必须以 `^` 开头，
  不支持非贪婪量词）。
- 绑定：`as` 绑定匹配到的子串（`StringView`；若能确定恰好 1 个字符如 `re"."` 则 `Char`）；
  可用 `before=`/`after=` 绑定未匹配前缀/后缀（`before~`/`after~` 是简写，`before=_` 显式丢弃）；
  `longest` 模式只支持 `after=`，不支持 `before=`。
- 多个子模式用括号连接捕获：`(re"[0-9]+" as digits, before~, after~) => …`。
- 穷尽性：正则分支覆盖所有输入时可省略兜底；否则编译报 E4224。永远选不到的分支报 warning 90 `unused_lexcase`。
- 里面不能写 guard（`=> if …`），在分支体里判断。

## `lexscan`：带游标的连续扫描

`lexscan` 消费连续 token，自动推进扫描目标里的游标（**每条正则必须以 `^` 开头**）：

```moonbit
---
import { "moonbitlang/core/lexbuf" }
---

///|
fn issue_refs(title : StringView) -> Array[StringView] {
  let refs : Array[StringView] = []
  let scanner = @lexbuf.StringScanner(title)
  for ;; {
    lexscan scanner {
      re"^#[0-9]+" as tag => refs.push(tag)
      re"^[^#]+" => ()
      re"^#" => ()
      _ => break
    }
  }
  refs
}
```

- **目标不是普通 `String`/`Bytes`**：文本用 `@lexbuf.StringScanner` / `Lexbuf` / `AsyncLexbuf`；
  字节用 `@lexbuf.BytesScanner` / `BytesLexbuf` / `AsyncBytesLexbuf`；自定义类型实现 `@lexbuf.Scannable` /
  `BytesScannable`（`scan_input` / `scan_cursor` / `set_scan_cursor`）。
- 需要 `import "moonbitlang/core/lexbuf"`（**必须直接 import**，不通过其他包转发）。
- 游标：文本按 UTF-16 code unit，字节按 byte；匹配成功后 `lexscan` 在**执行分支体之前**推进游标；
  `_` 兜底不推进游标。
- `lexscan` 分支不支持 `before=`/`after=`；可用 `as`（`StringView`/`Char` 或 `BytesView`/`Byte`）。
  分支体不能写 guard。
- 流式扫描用 `Lexbuf::from_fn(() -> String?)` / `AsyncLexbuf(async () -> String?)`，模式可跨 chunk；
  `AsyncLexbuf` 需要在 async 函数里用（没有 `await`，直接调用）。

### 字节扫描与字节正则

```moonbit
---
import { "moonbitlang/core/lexbuf" }
---

///|
fn byte_tags(input : BytesView) -> Array[BytesView] {
  let tags : Array[BytesView] = []
  let scanner = @lexbuf.BytesScanner(input)
  for ;; {
    lexscan scanner {
      reb"^#[0-9]+" as tag => tags.push(tag)
      reb"^[^#]+" => ()
      _ => break
    }
  }
  tags
}
```

- 字节正则用 `reb"..."`（类型 `BytesRegex`），配合 `=~`、`lexmatch`、`lexscan`；`BytesScanner` 的游标是字节偏移。
- 只允许 ASCII 字面量；其它字节用 `\xHH`（支持在字符类里）；不支持 `\u{...}`；大小写不敏感/POSIX 类按 ASCII 语义。
- 恰好匹配 1 字节的捕获类型是 `Byte`；其它捕获及 `before`/`after` 是 `BytesView`。

## 位模式（bitstring pattern）

从字节容器里直接匹配打包位字段（`Bytes`、`BytesView`、`Array[Byte]`、`FixedArray[Byte]`、
`ReadOnlyArray[Byte]`、`ArrayView[Byte]`、`MutArrayView[Byte]` 的只读视图）：

```moonbit
///|
pub fn ipv4_header_length(packet : BytesView) -> Int32? {
  guard packet is [u4be(4), u4be(words), ..] else { return None }
  let length = words.reinterpret_as_int() * 4
  guard 20 <= length && length <= packet.length() else { return None }
  Some(length)
}
```

- 宽度 + 端序：`u4be(x)` 读取 4 bit 大端；`u16le(x)` 读 16 bit 小端。
  `be` 支持 1..64 bit；`le` 只对字节对齐宽度（8*n）有定义。
- 结果类型：`u1be..u32be` → `UInt32`，`i1be..i32be` → `Int32`；33..64 bit 的 `u` → `UInt64`，`i` → `Int64`。
  签名模式用补码（`i1be` 得到 `0` 或 `-1`）。
- 不带 `..` 时必须消费整个 view；需要剩下的字节就写 `.. rest`（`rest` 是同类型视图）。
- 字面量位模式可校验头部：`[u4be(4), u4be(6), ..]`；`v128le(pattern)` 在字节对齐偏移读 128-bit 向量（`V128`）。
- 未对齐的字节访问会有 warning 59 `unaligned_byte_access`——按协议实际布局选 `uXbe`/`uXle`。

## 综合：解析 StatsD 读数

```moonbit
///|
#derive(Debug)
enum Reading {
  Counter(Int64)
  Gauge(Int64)
}

///|
fn parse_reading(s : StringView) -> Reading? raise {
  lexmatch s {
    (re"^[0-9]+" as n, before=_, after=rest) =>
      if rest == "|c" {
        Some(Counter(@string.parse_int(n).to_int64()))
      } else if rest == "|g" {
        Some(Gauge(@string.parse_int(n).to_int64()))
      } else {
        None
      }
    _ => None
  }
}

///|
pub fn update(previous : Int64, reading : Reading) -> Int64 {
  match reading {
    Counter(delta) => previous + delta
    Gauge(value) => value
  }
}
```

- `@string.parse_int(StringView) -> Int32 raise`（需 import `"moonbitlang/core/string"`；`@string` 不是 prelude）；
  用 `lexmatch` 的 `after=` 绑定取后缀比写复杂分组更直接。
- 枚举 + 穷尽匹配：新增构造子时编译器会指出所有需要处理的位置。

## 陷阱清单

- **JSON 模式不要写 `Json::{ … }`**：`match json { { "a": String(x), .. } => … }` 直接写字面量模式；
  `Json::` 只用于构造（`Json::string(...)` 等）。
- **`@json.parse` 不是 `Json::parse`**；`@json.parse` 会 `raise ParseError`，在 `fn main` 可直接调用，
  在 `.mbtx`/函数里要么声明 `raise`，要么 `try ... catch`。
- **`=~` 是搜索不是整串匹配**：`"zabc!" =~ re"abc"` 为 `true`；要锚定写 `^`/`$`。
- **`lexscan` 每条正则必须 `^` 开头**；目标必须是 scanner（`StringScanner` 等），不能直接传 `String`。
- **`lexmatch`/`lexscan` 的 `as` 绑定的是整段匹配或括号式子模式**；分组捕获要显式写成子模式组合。
- **正则没有 `\d` / `\s` / `\w`**：用 `[[:digit:]]` 等；`{}` 写 `[{]`。
- **字节正则只认 ASCII 字面量**，其它用 `\xHH`；文本/字节正则混用报 E4234。
- **`lexbuf` 要直接 import**：`moon.pkg` 里加 `"moonbitlang/core/lexbuf"`。
- **位模式宽度/端序写对**：`u4be` 是 4 **bit** 不是 4 字节；`u32be` 才是 4 字节；`le` 宽度必须 8 的倍数。
- **`to_int64()` 等转换要自己写**：`@string.parse_int` 返回 `Int32`，要 `Int64` 就 `.to_int64()`。
