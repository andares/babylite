---
name: moonbit
description: "Use when writing, reviewing, debugging, refactoring, or automating MoonBit code and projects (MoonBit 1.0 RC / moon 0.1.2026.x): .mbt, .mbtx, .mbt.md files; moon.mod, moon.pkg, moon.work manifests; moon / moonx / moonc / moon ide commands; wasm, wasm-gc, js, native targets; core library APIs, tests and snapshots, error handling (suberror / raise / try / catch), traits and derive, FFI (extern C/JS/Wasm), async core/async, script-mode automation, JSON pattern matching, lexscan and bitstring parsing, moon prove. Prefer this over web searching for offline MoonBit syntax, toolchain, package-layout, and diagnostic facts."
whenToUse: "Any task that reads, writes, reviews, migrates, or automates MoonBit code or projects, or that asks which moon command, manifest field, core API, or diagnostic fix to use."
metadata:
  version: "2.1.0"
  docs-snapshot: "2026-12-18"
  upstream: "https://docs.moonbitlang.com/"
---

# MoonBit 开发速查（1.0 RC · 离线蒸馏）

本 skill 是 MoonBit 开发的自撰蒸馏速查：语言语法、工具链命令、清单格式、标准库、测试、错误处理、
FFI、async、`.mbtx` 脚本自动化、code-mode 解析与诊断迁移，**全部按 MoonBit 1.0 RC2 实测校准**。

> **时效（先看这一行）**：本 skill 校准于 **2026-12-18**，基线 `moon 0.1.20261207` / `moonc v1.0.0-rc2`。
> 1.0 RC 于 2026-11-26 发布，1.0 正式版计划 **2027-02-18**；`moonbitlang/core/async` 与
> `moonbitlang/core/archive` 仍可能有小幅 API 调整，其余 core 包已稳定。
> 顺序是**先本地、后线上**：本地查不到、项目工具链比基线新、或要确认 1.0 RC 之后的变化时，
> 才查官方文档 <https://docs.moonbitlang.com/en/latest/>（错误码页
> `https://docs.moonbitlang.com/en/latest/language/error_codes/E####.html`）。
> 任何情况下冲突都以**本机 `moon version --all`、项目里的 `moon.mod` / `moon.pkg` / `*.mbti`
> 与官方文档**为准；本 skill 是离线加速层，不是权威源。

## 路径约定（先读）

- 本 skill 的 base directory 是含本 `SKILL.md` 的目录（本仓库中是 `skills/moonbit/`）。
- 本 skill 中的一切文件路径都**相对 base directory**，如 `references/INDEX.md` 实际是
  `<base>/references/INDEX.md`。在被开发项目里工作时，用 base directory 拼绝对路径再读文件。
- Markdown 链接（如 `references/INDEX.md` 里的 `topics/01-workflow.md`）按常规相对其所在文件解析。
- 被开发项目自身的路径（`moon.mod`、`moon.pkg`、`lib/foo.mbt` 等）相对项目模块根。

## 铁律

1. **先看工具链与清单，再动代码**：`moon version --all` 确认版本；找到所在模块的 `moon.mod` 与
   包的 `moon.pkg`。1.0 RC2 **拒绝旧 JSON 清单**（`moon.mod.json` / `moon.pkg.json`），
   旧项目先跑 `moon fmt` 迁移（会删除旧 JSON 并生成新 DSL 清单）。
2. **先 `moon check` 再构建/跑测试**：`moon check` 最快，并且默认会刷新 `pkg.generated.mbti`；
   改公共 API 后 review 该文件 diff。**不要手改 `pkg.generated.mbti`**。
3. **文件不定义命名空间**：一个 package（目录 + `moon.pkg`）内所有 `.mbt` 共享作用域，文件只是组织单位；
   顶层项用 `///|` 分块。跨包调用必须经 `moon.pkg` 的 `import` 与 `@alias.fn`，**源码里没有 `import` 语句**。
4. **标准库除 prelude 外都要显式 import**：用 `@json`、`@test`、`@utf8` 等时，在 `moon.pkg`（或 `.mbtx`
   frontmatter）里加 `"moonbitlang/core/..."`；`moonbitlang/core` 本身不需要加进 `moon.mod`。
5. **表达式导向**：`if` / `match` / 循环都是表达式，尾表达式即返回值；`let mut` 只影响变量重赋值，
   `Array` / `Map` / 带 `mut` 字段的 struct 是引用语义，不需要 `mut` 就能改元素/字段。
6. **错误是检查到的效果（checked error）**：可抛错函数在签名写 `raise`（或 `raise SomeError`），
   调用者要传播时**直接普通调用**即可，不需要 `try` / `!` / `?`；`try!` 是遇到错误就中止（panic），
   不是传播。`try … catch … noraise { … }` 用于就地处理。
7. **方法与 trait 是两件事**：方法必须定义成 `fn Type::method(self : Type, ...)`；实现 trait 用
   `impl Trait for Type with …`，若要让方法能 `x.method()` 点调用，还需显式
   `extend Type with Trait::{method}`（否则报 E4015）。
8. **调试与快照用 `Debug`，不用 `Show`**：类型上写 `#derive(Debug, Eq, ToJson)`；测试用
   `debug_inspect(value, content=...)` / `json_inspect(value, content=...)`，更新预期跑
   `moon test --update`；`#derive(Show)` 已弃用（warning 27），`println` 打印结构化值也会触发
   warning 20。简单字符串/数字断言用 `assert_eq` / `assert_true` 或 `inspect`。
9. **agent 自己写的自动化逻辑用 `.mbtx` 脚本**（`moonx script.mbtx` 或 `moon run script.mbtx`），
   不要把循环、解析、条件、进程编排写成 shell/其他语言脚本；`.mbtx` 顶部用 `---` 包住 `import { … }`。
   需要 native 能力（async IO、进程）时用 `moon run --target native script.mbtx`；
   `moonx` 固定跑在 wasm 后端。
10. **API 不确定就查本地工具链**：`moon ide doc '<query>'`、`moon ide outline .`、
    `moon ide peek-def <symbol>`、`moon ide find-references <symbol>` 是编译器语义查询，优先于 grep；
    诊断用 `moon explain --diagnostic <code|name>` 与 `moon explain --attribute <name>`。
    核心包符号在 `moon ide doc '@pkg'` 里查不到时，先确认该包已在当前 `moon.pkg` 中 import。

## 检索协议

按顺序用最浅的够用跳数，不要一次读一堆文件——**先本地、后线上**：

| 跳 | 查什么 | 何时停 |
| --- | --- | --- |
| 1 | `references/INDEX.md` — 任务/症状/触发词（中/英）→ 主题文件 + 关键命令/事实 | 已知该看哪个主题即停 |
| 2 | `references/topics/NN-*.md` — 自撰速查：规则表 + 最小示例 + 坑 + 来源 URL | 拿到可照抄的写法或命令即停 |
| 3 | 本地工具链与项目事实：`moon version --all`、`moon ide doc/outline/peek-def`、`moon explain`、项目 `moon.mod` / `moon.pkg` / `*.mbti` | 要精确签名、诊断解释或项目约定时 |
| 4 | **官方在线文档** <https://docs.moonbitlang.com/en/latest/> — 仅当：① 本地主题里查不到；② 本机工具链比基线新且行为对不上；③ 用户明确要最新文档；④ 要确认 1.0 RC 之后的变化 | 拿到官方页面结论即停 |

主题路由（第 2 跳入口，细节在第 1 跳索引里）：

| 主题文件 | 覆盖范围 |
| --- | --- |
| `references/topics/01-workflow.md` | `moon` / `moonx` 日常命令闭环、目标后端、`moon ide`、`moon explain`、`moon fix`、覆盖率与 bench |
| `references/topics/02-project.md` | 模块/包/文件模型、`moon.mod`、`moon.pkg` 新 DSL、`moon.work`、依赖与发布、`.moonignore` |
| `references/topics/03-language.md` | 词法、字面量、函数与参数、控制流、模式匹配、struct/enum/extenum、泛型、`is`、`declare`、spread、regex |
| `references/topics/04-types-traits.md` | 方法、运算符重载、trait 系统、`extend`、trait object、可见性、`#derive` |
| `references/topics/05-stdlib.md` | 数值、String/StringView、Bytes、Array 家族、Map/Set、Option/Result、Json、Iter、StringBuilder、核心包清单 |
| `references/topics/06-errors.md` | `suberror`、`raise`、`try/catch/noraise`、`try!`、错误多态、`Error` 匹配 |
| `references/topics/07-testing.md` | `test` 块、黑盒/白盒测试、snapshot 与 `--update`、property test、doc test、`.mbt.md`、bench、coverage |
| `references/topics/08-ffi.md` | 后端与 ABI、`#external`、extern 声明、`FuncRef`、`#export_name` / `foreign_library`、C stub 与所有权 |
| `references/topics/09-async.md` | `async fn` / `async test`、`core/async`、task group、取消、`defer`/`errdefer`、目标支持 |
| `references/topics/10-script-automation.md` | `.mbtx` script mode、`moonx`、导入 frontmatter、参数/环境/退出码、进程编排 `@process`、policy |
| `references/topics/11-code-mode-parsing.md` | code mode：JSON 模式匹配、`lexmatch`/`lexscan`、`StringScanner`、字节正则、bitstring pattern |
| `references/topics/12-diagnostics.md` | 高频错误码/警告、旧语法迁移、`moon fmt`/`moon fix`、常见问答与踩坑 |
| `references/topics/13-verification.md` | `moon prove` 实验性契约、`.mbtp` 逻辑层、Why3/Z3、循环不变量与限制 |

## 高频陷阱（每条都在对应主题里展开）

| 症状 | 正确做法 | 主题 |
| --- | --- | --- |
| 工具说 `moon.mod.json` / `moon.pkg.json` 不被接受 | 1.0 RC2 只接受 `moon.mod` / `moon.pkg` 新 DSL；先 `moon fmt` 迁移并 review diff | `02-project` |
| E4037 `pkg_not_imported` / `Cannot use @json` | 除 prelude/builtin 外，core 包也要在 `moon.pkg` 里 `import { "moonbitlang/core/json" }` | `02-project` |
| `x.method()` 报 E4015 / 没这个方法 | trait `impl` 不会自动变成方法；补 `extend Type with Trait::{method}`，或直接 `Trait::method(x)` | `04-types-traits` |
| `#derive(Show)` 警告 / `println(结构体)` 警告 20 | 改用 `#derive(Debug)` + `debug_inspect` / `debug(x)` / `\{Repr(x)}`；`Show` 只给专门的展示格式 | `04-types-traits`、`07-testing` |
| `fn f!()` / `f()?` / `try? expr` 解析报错 | 这些旧语法已移除/弃用：传播直接普通调用，`try!` 才是中止；转换用 `try Ok(x) catch { e => Err(e) }` | `06-errors`、`12-diagnostics` |
| `Result[T, E]`（E 是 error 类型）警告 78 | 可失败 API 优先签名 `T raise E`；只有成功/失败要当普通数据流动时才用 `Result` | `06-errors` |
| `guard x is Some(v)` 没有 `else` 警告 87 | 非穷尽 `guard` 会 panic；要么加 `else { … }`，要么明确写 `guard!` | `03-language`、`12-diagnostics` |
| `FixedArray::make(n, obj)` 所有格子像是同一个对象 | 引用类型要用 `FixedArray::makei()` 逐格创建；`make` 只复制同一引用 | `05-stdlib` |
| `s[i]` 返回 `UInt16` 而不是字符；切片把代理对切坏 | `String` 是 UTF-16 code unit 索引；取字符用 `get_char`，切片用 `s[:]` / `get_view` / `exact_view`，视图转拥有者用 `.to_owned()` | `05-stdlib` |
| test 里访问私有成员/未加 `@pkg.` | 黑盒 `_test.mbt` 只能看 public 且必须 `@pkg.fn`；白盒用 `_wbtest.mbt`（同包作用域） | `07-testing` |
| `moon ide doc '@pkg'` 返回空 | 该包尚未在当前 `moon.pkg` 导入，或查询语法不对；先 import 或用 `moon ide doc ''` 看上下文 | `01-workflow`、`05-stdlib` |
| 跨包 match `#non_exhaustive` enum 编译不过 | 匹配已知构造子后补 `Type::..` 分支；`_` 不能替代 `Type::..` 的升级提示 | `03-language` |
| async 函数里写了 `await` / 加了 `raise` | MoonBit **没有 `await`**，直接调用 async 函数；async 函数默认会抛错，不要再写 `raise`，需要不抛错时才写 `noraise` | `09-async` |
| 自动化脚本用 shell 拼管道 / 解析 JSON | 写 `.mbtx`：`@process.spawn`/`Cmd`、`@json.parse`、`lexscan`/pattern matching；shell 只负责启动脚本 | `10-script-automation`、`11-code-mode-parsing` |

## 开发闭环（照着跑）

```bash
moon version --all                # 先确认工具链（本 skill 基线 moon 0.1.20261207 / moonc v1.0.0-rc2）
moon ide outline .                # 看包/文件结构（语义大纲，不是 grep）
moon ide doc 'String::*find*'     # 查当前可用 API（可 glob；核心包需已 import）
moon check                        # 最快反馈；默认更新 pkg.generated.mbti
moon test <path>                  # 先跑最窄的包/文件测试
moon test --update                # 只在预期快照变化时用，随后 review diff
moon info                         # 需要单独刷新 .mbti 时
moon fmt                          # 交差前格式化；已有仓库只对改动范围跑
moon explain --diagnostic <code|name>   # 查错误码/警告名到底什么意思
moon explain --attribute <name>         # 查 #derive / #cfg / #export_name 等属性
```

一次性/临时逻辑用脚本模式（不建模块也能跑）：

```bash
moonx script.mbtx                 # 固定 wasm 后端，适合纯计算/JSON/文本处理
moon run --target native script.mbtx   # 需要 native（async 文件/进程 IO 等）
moon run -e 'fn main { println("hi") }'  # 单行（-e；-c 也是当前版本接受的别名）
echo 'fn main { println("hi") }' | moon run -   # stdin
```

离线全文检索（比逐个读文件快，且能翻到主题里没展开的细节）：

```bash
# 找某个命令/API/概念出现在哪些主题（<base> 换成 skill base directory 的绝对路径）
grep -rn "moon ide doc" <base>/references/topics/
# 按症状/触发词反查主题
grep -n "测试\|snapshot\|test" <base>/references/INDEX.md
# 查某个错误码/警告名在 skill 中的说明
grep -rn "E4015\|result_error_return\|guard_inexhaustive" <base>/references/topics/
```

## 边界

- 本 skill 是**自撰蒸馏**，不转载官方文档原文（`moonbit-docs` 的散文是 CC BY-SA 4.0、代码示例 Apache-2.0）；
  每个主题都列出来源 URL，需要逐字原文时直接查官方文档或 `moonbitlang/moonbit-docs` 仓库。
- 不提供完整的标准库签名表：精确签名以**本机工具链** `moon ide doc` + 项目生成的 `pkg.generated.mbti` 为准；
  本 skill 只给常用 API 的名称、语义与坑。
- 基线为 MoonBit 1.0 RC2；`core/async`、`core/archive` 与实验性的 `moon prove` / `llvm` 后端
  仍可能变化；升级工具链后若与主题冲突，先以 `moon version --all` 和官方文档复核。
- 维护本 skill（刷新版本基线、补主题）见 `references/README.md` 与仓库根 `AGENTS.md`。
