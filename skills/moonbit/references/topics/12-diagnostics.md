# 12 · 诊断、迁移与高频坑

> **检索词**：错误 / error / 警告 / warning / E#### / `moon explain` / 迁移 / migration / 旧语法 / deprecated /
> `moon fmt` / `moon fix` / 常见坑 / 从 Go/Rust/TS 迁移
> **来源**：
> <https://docs.moonbitlang.com/en/latest/language/error_codes/index.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/package.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/module.html> ·
> <https://docs.moonbitlang.com/en/latest/language/lexical-conventions.html>

## 怎么查诊断

```bash
moon explain --diagnostic                  # 列出全部错误码 / 警告名
moon explain --diagnostic E4037            # 按错误码
moon explain --diagnostic guard_inexhaustive   # 按 mnemonic
moon explain --diagnostic 87               # 也能按数字 id
moon explain --attribute derive            # 查属性
moon check --explain                       # 检查时附带解释
moon check --warn-list '+unnecessary_annotation'   # 临时开启某个默认关闭的警告
moon check --deny-warn                     # 警告当错误（CI）
```

- 在线错误码页：`https://docs.moonbitlang.com/en/latest/language/error_codes/E####.html`。
- 警告开关：`moon.pkg` / `moon.mod` 里 `warnings = "-unused_value"`、`"+unused_optional_argument"`；
  单个声明可用 `#warnings("-name")`。`moon explain --diagnostic` 的输出给出数字 id 与 mnemonic。
- 诊断里带 `E####` 的就是错误码；警告也常有 `# E####` 页（例如 E0087 = warning 87）。

## 1.0 RC2 迁移清单（从旧项目/旧教程过来）

| 旧东西 | 1.0 RC2 行为 | 怎么改 |
| --- | --- | --- |
| `moon.mod.json` / `moon.pkg.json` | **不再接受**（普通命令直接报错） | `moon fmt` 迁移为新 DSL；会删旧 JSON 并打印警告；review 生成的 `moon.mod` / `moon.pkg` |
| `options("is-main": true)` | deprecated（`moon fmt` 可能原样保留） | `pkgtype(kind: "executable")`；`moon fix` 可自动修 |
| `options(link: true)` | deprecated | `pkgtype(kind: "foreign_library")` |
| `f!()` / `f()?` | 解析错误（E3002） | 删除标记，直接 `f()`；要中止用 `try! f()` |
| `try? expr` | 解析错误，提示 removed | `try Ok(expr) catch { e => Err(e) }`；不关心错误值用 `try Some(expr) catch { _ => None }` |
| `x?`（可选传播后缀） | 解析错误 | 模式匹配 / `if x is Some(v)` / `unwrap_or` 等 |
| `#derive(Show)` | warning 27 `deprecated_syntax` | 调试改 `#derive(Debug)` + `debug_inspect` / `debug` / `\{Repr(x)}`；展示格式手写 `impl Show` |
| 尾随 `derive(...)` | 旧语法 | `moon fmt` 迁移为前置 `#derive(...)` |
| `loop ... { ... }` | 旧语法（deprecated） | 用 `for ;; { ... }` 或 `while true { ... }` |
| `impl` 自动成为方法 | 已移除（E4015） | 显式 `extend Type with Trait::{method}`，或 `Trait::method(x)` |
| `@json.inspect` | 旧写法 | prelude 的 `json_inspect(value, content=...)`（不要包前缀） |
| `.to_string()` / `.to_bytes()` / `.to_array()`（视图） | deprecated | `.to_owned()` |
| `for { ... }` 无限循环 | 无效 | `for ;; { ... }` |

其他兼容性提示：

- `derive(Arbitrary, Shrink)` 需要 `import "moonbitlang/core/quickcheck"`（测试依赖放 `for "test"`）。
- `#alias` 不能放在 `declare fn` / `declare let` 上，放在实现上。
- 旧 `include` / `exclude` 字段弃用 → `.moonignore`。
- 文档查询用 `moon ide doc`；`moon doc <SYMBOL>` 已标记 deprecated。

## 高频错误码

| 码 / 名 | 症状 | 修复 |
| --- | --- | --- |
| **E4037** `pkg_not_imported` | `Cannot use @json` / `@string` / `@test` | 在 `moon.pkg`（或 `.mbtx` frontmatter）加 `import { "moonbitlang/core/..." }`；core 包也要显式 import |
| **E4015** 无此方法 | `x.method()` 报没有方法，提示 `Trait::method` | trait `impl` 后补 `extend Type with Trait::{method}`；或直接 `Trait::method(x)` |
| **E4014** 类型不匹配 | 参数/返回值/字面量类型对不上 | 检查类型注解；`Int32`/`Int64`/`Double` 不隐式转换；`Option` 要显式拆包 |
| **E4061** 孤儿规则 | 不能给外部类型实现外部 trait | 只能由类型所在包或 trait 所在包写 `impl`；给外部类型加能力就定义自己的 trait |
| **E4069** 非 main 包有 `main` | 库包里写了 `fn main` | 库包去掉 `main`；测试用 `test` 块 |
| **E4067** main 包缺 `main` | `pkgtype(kind: "executable")` 但没有入口 | 加 `fn main { ... }`（或 `async fn main`） |
| **E4151** `FuncRef` 捕获 | `FuncRef[T]` 传了带捕获闭包 | 只传无捕获函数，或把状态单独传 |
| **E3002** 语法错误 | 旧语法 / 解析错误 | 看提示；常见是 `f!()`、`try?`、`x?`、`a++`、`/* */` |
| **E4234** 文本/字节正则混用 | `String` 用 `reb"..."` 或 `Bytes` 用 `re"..."` | 文本用 `re"..."`，字节用 `reb"..."` |
| **E4224** `lexmatch` 非穷尽 | 正则分支未覆盖所有输入 | 加 `_ => …` 兜底，或让正则明确穷尽 |
| **E0025** warning `test_unqualified_package` | 黑盒测试/文档测试里未限定同包符号 | 写 `@pkg.fn` |
| **E0078** warning `result_error_return` | `Result[T, E]` 的 `E` 是 error 类型 | 可失败 API 用 `T raise E`；只有需要把结果当普通数据时才返回 `Result` |
| **E0087** warning `guard_inexhaustive` | `guard` 条件可能不匹配且无 `else` | 加 `else { … }`，或故意 panic 时写 `guard!` |
| **E0027** warning `deprecated_syntax` | 用了旧语法/旧写法 | 按诊断建议迁移；`moon fix` 可自动修部分 |
| **E0029** warning `unused_package` | import 了但没用 | 删除 import（注意仅因类型间接查找而用的 import 也会报） |
| **E0004** warning `missing_priv` | 抽象类型没出现在公开签名 | 标 `priv` 或补公开 API |
| **E0020** warning `deprecated` | 调了已弃用 API，或 `println` 打印结构化值用了弃用 Show | 换新 API；打印用 `debug` / `debug_inspect` / `Repr` |
| **E0059** warning `unaligned_byte_access` | 位模式访问未对齐字节 | 按协议布局改用对齐的 `uXbe`/`uXle` 或 `..` 切片 |
| **E0090** warning `unused_lexcase` | `lexmatch`/`lexscan` 分支永远选不到 | 调整分支顺序或删掉不可达分支 |
| **E0091** warning `unused_errdefer` | body 不可能抛错 | 删 `errdefer` 或改 `defer` |
| **E0092** warning `fragile_catch_all` | catch-all 只做清理再重抛 | 改用 `defer` / `errdefer` |
| **E0095** warning `nan_pattern` | 模式里用 NaN 常量 | 永远不匹配；用 `is_nan()` guard |
| **E0098** warning `cancellable_defer` | async 清理里调用可取消操作 | 用 `@async.protect_from_cancel` 保护必须完成的清理 |

> 错误码名称/细节以 `moon explain --diagnostic <code>` 为准；表格是高频速查，不是完整清单。

## 语法/语义高频坑

| 坑 | 规则 |
| --- | --- |
| 没有 `++` / `--` | `i = i + 1` 或 `i += 1` |
| 没有 `/* */` | 只有 `//` 与 `///` |
| 函数不能大写开头 | 函数/变量 `snake_case`；类型/构造子 `PascalCase` |
| `var` 不是关键字 | 它是保留字；变量用 `let` / `let mut` |
| 顶层变量不可变 | 顶层 `let` 只读；可变状态用 `Ref[T]` 或函数内 `let mut` |
| `let` 解构必须穷尽 | `let { x, .. } = p` 只能单分支；可失败匹配用 `if x is Pat` / `match` |
| 结构体字段要 `mut` 才能改 | `struct S { mut x : Int32 }`；数组/Map 元素默认可改（引用语义） |
| `FixedArray::make(n, x)` 共享引用 | 引用元素用 `FixedArray::makei` |
| `s[i]` 返回 `UInt16` | 取字符 `get_char`；按 char 比较用字面量或 `get_char` |
| 视图改原容器 | 视图存活时改原数组/字符串是程序错误；先 `.to_owned()` |
| `{}` 空字面量歧义 | `Map([])` / `Json::empty_object()` / `Record::{}` / `{ () }` |
| 标签后是 `~:` | `outer~: for ... { break outer~ v }`；实参 `label=value` |
| `guard` 无 else 可能 panic | warning 87；要么 `else`，要么 `guard!` |
| `match` 不全 | `partial_match`（11）错误/警告；加 `_` 或匹配全部构造子；`#non_exhaustive` 用 `Type::..` |
| `Error` 匹配必须兜底 | `catch`/`match` 上最终要 `_`；`#non_exhaustive` suberror 用 `Type::_` |
| `Result` 有 error 类型 | warning 78；优先 `raise` |
| 方法没 `Type::` | 写成普通函数，点调用找不到 |
| trait impl 没 `extend` | E4015；要么 extend，要么 `Trait::method(x)` |
| `#derive(Debug)` 后 `p.to_repr()` 失败 | 派生实现未挂成方法；`extend Point with Debug::{to_repr}` |
| 公开类型默认只读 | 外部构造/改字段需 `pub(all)`；`mut` 字段才能改 |
| `moon ide doc '@pkg'` 空 | 该包未在当前 `moon.pkg` import |
| `moon fmt` 重写大量文件 | 已有仓库只对改动范围跑；首次运行会迁移旧清单并重排格式 |
| 手改 `pkg.generated.mbti` | 不要改；由 `moon check` / `moon info` 生成，review diff |

## 从其它语言迁移的心智模型

| 来自 | 不要照搬 | MoonBit 的做法 |
| --- | --- | --- |
| **Go** | `if err != nil` / interface 替代 | 错误是 checked effect（`raise`/`catch`）；用 `struct`+`enum`，抽象用 trait；`moon.mod`/`moon.pkg` 只是配置 DSL |
| **Rust** | 所有权/借用/生命周期/`mut` 变量改数组 | MoonBit 有 GC、无所有权系统；数组/Map/`mut` 字段是引用语义；`let mut` 只影响重绑定；trait 有孤儿规则但与 Rust 细节不同 |
| **TypeScript/JS** | 字典/动态结构、npm 工作流 | 显式 `struct`/`enum` + 静态类型；配置来自 `moon.mod`/`moon.pkg`；FFI 桥接要确认后端（`js`/`wasm`/`native`） |
| **OCaml/ML** | 模块即文件、异常、OCaml `string`（字节） | 文件不定义模块（包才定义）；`suberror` + `raise`；`String` 是 UTF-16 文本、二进制用 `Bytes` |
| **C/C++** | 继承/指针/未初始化内存 | 组合 + trait；GC 管理内存；接近硬件时才用 native FFI 并遵守所有权约定 |
| **Java/Kotlin** | class 继承、异常 | `struct`/`enum` + trait；错误用 `raise`；async 用协程风格 `async fn`（无 `await`） |

## 工作流建议（减少诊断往返）

1. 先 `moon check` 看最早的一条根因错误；后续错误常是级联。
2. `moon explain --diagnostic <code|name>` 看示例与修复建议；`moon fix --diff` 预览可自动修复项。
3. 涉及包/导入/配置时检查：`moon version --all`、最近的 `moon.mod` / `moon.pkg`、是否显式 import core 包、
   目标后端是否被 `supported_targets`/`targets`/`#cfg` 排除。
4. 改完：`moon check` → `moon test <窄范围>` → `moon info`（review `.mbti`）→ `moon fmt`。
5. 诊断里有 `E4037`/`E4015`/`E4014` 这类"环境/签名"错误先修，别先改业务逻辑。
