# MoonBit 开发速查 · 索引（第 1 跳）

> 用法见 [README.md](README.md)。检索方式：先想你要做的**事**或遇到的**症状**，用关键词（中/英）在这里查行；
> 行内给出**关键命令/事实**与**主题文件**；要看示例、规则与坑再进对应主题文件（第 2 跳）。
> 本索引里的路径相对 skill base directory 或本文件所在目录（Markdown 链接）。
>
> **时效**：本索引与全部主题按 **2026-12-18**、`moon 0.1.20261207` / `moonc v1.0.0-rc2` 校准，
> 1.0 正式版计划 2027-02-18；`moonbitlang/core/async` 与 `archive` 仍可能调整。
> 查不到、或项目工具链更新时，去官方文档 <https://docs.moonbitlang.com/en/latest/>；
> 冲突时以**本机工具链**、项目 `moon.mod` / `moon.pkg` / `*.mbti` 与官方文档为准。

## 01 · 工具链与日常闭环

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| 版本 / 装了哪个 / version | `moon version --all`；本 skill 基线 `moon 0.1.20261207` + `moonc v1.0.0-rc2` | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 新建项目 / new module / 脚手架 | `moon new <path>`（生成 `moon.mod`、`moon.pkg`、`cmd/main`、README.mbt.md、AGENTS.md） | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/tutorial.html |
| 类型检查 / check / 快速反馈 | `moon check`（默认刷新 `pkg.generated.mbti`；`--no-mbti` 关闭；`--explain` 解释错误码） | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 自动修 / 编译器建议 / fix | `moon fix [--diff]`（实验性；应用诊断附带的修复，含 `is-main`/`link` 迁移） | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 格式化 / fmt / 迁移旧清单 | `moon fmt`；旧 `moon.mod.json` / `moon.pkg.json` 由 `moon fmt` 迁移为新 DSL | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 构建 / build / release | `moon build [--target wasm\|wasm-gc\|js\|native\|all] [--release]` | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 运行 / run package | `moon run <package\|file>`；默认用模块的 `preferred_target` | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 跑单行/单文件 / script mode | `moon run -e '<code>'`、`moon run -`（stdin）、`moonx script.mbtx` | [10-script-automation.md](topics/10-script-automation.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/script-mode.html |
| 指定后端 / target / 切换 target | `--target wasm\|wasm-gc\|js\|native\|all`；`preferred_target` 设默认；`supported_targets` 声明支持面；`llvm` 仅 nightly | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/tutorial.html |
| 切目录 / run in dir | `moon -C <dir> <cmd>`（`-C` 必须出现在子命令前） | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 编译错误/警告解释 / explain | `moon explain --diagnostic <code\|mnemonic>`、`moon explain --attribute <name>` | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 语义导航 / 找定义/引用 | `moon ide doc` / `outline` / `peek-def` / `find-references` / `hover` / `rename` / `analyze` | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moonide/index.html |
| 公开接口 / mbti / interface | `moon info`；`moon check` 也会更新 `pkg.generated.mbti`；**不要手改** | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 文档生成 / doc server | `moon doc --serve`；查符号用 `moon ide doc`（`moon doc <SYMBOL>` 已弃用） | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 覆盖率 / coverage | `moon test --enable-coverage` → `moon coverage analyze` → `moon coverage report -f summary` | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/coverage.html |
| 性能 / 基准 / bench | `test (b : @bench.T) { b.bench(...) }` + `moon bench`；`moon run --profile` | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/language/benchmarks.html |
| 清理 / clean / 缓存 | `moon clean`（`_build`）、`--dep-cache`、`--build-cache`、`--registry-cache` | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 工作区 / workspace / monorepo | `moon work init <dirs>`、`moon work use`、`moon work sync`，根目录 `moon.work` | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/workspace.html |
| 升级工具链 / upgrade | `moon upgrade`（`--force`、`--dev`） | [01-workflow.md](topics/01-workflow.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |

## 02 · 项目、清单与依赖

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| 模块 vs 包 vs 文件 / module package file | 模块=`moon.mod`；包=目录+`moon.pkg`；文件只是块，`///\|` 分块；跨包靠 `@alias` | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/language/packages.html |
| 模块清单 / moon.mod / 新格式 | `name` / `version` / `preferred_target` / `source` / `import { "user/mod@0.1.0" }`（新 DSL，非 JSON） | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/module.html |
| 包清单 / moon.pkg / import | `import { "path/pkg" @alias }`、`... for "test"`、`... for "wbtest"`、`pkgtype(kind: ...)` | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/package.html |
| 包类型 / executable / foreign_library | `pkgtype(kind: "library"\|"executable"\|"foreign_library")`；替代旧 `is-main` / `link: true` | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/package.html |
| 条件编译 / cfg / targets | `options(targets: { "only_js.mbt": ["js"] })` 按文件；`#cfg(target="native")` 按声明 | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/package.html |
| 支持目标 / supported_targets | `supported_targets = "native"` / `"+js+wasm-gc"` / `"+all-js"`；与模块级取交集 | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/package.html |
| 警告开关 / warnings / deny-warn | `warnings = "-unused_value"`；`moon check --deny-warn`；`moon explain --diagnostic` 查名字 | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/package.html |
| 加依赖 / add / remove / update | `moon add <module>[@ver]`、`moon remove <module>`、`moon update`、`moon tree` | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/package-manage-tour.html |
| 搜索包 / search / view / fetch | `moon search <kw>`、`moon view <user/mod> [--versions]`、`moon fetch <mod>`（离线读源码到 `.repos/`） | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 发布 / package / publish | `moon package --list`、`moon publish [--dry-run]`、`.moonignore`、`moon login` / `whoami` / `deprecate` | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/module.html |
| 核心库要 import 吗 | prelude/builtin 不用；`@json`/`@test`/`@utf8` 等必须显式 `import "moonbitlang/core/..."` | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/language/packages.html |
| 黑盒/白盒测试导入 | 黑盒 `_test.mbt` 用 `import` + `for "test"`；白盒 `_wbtest.mbt` 用 `for "wbtest"`；同包共享私有 | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/language/tests.html |
| 内部包 / internal | `a/b/internal/x` 只对 `a/b` 及子树可见 | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/language/packages.html |

## 03 · 语言核心

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| 注释 / comment / 文档注释 | 只有 `//` 与 `///`（**无块注释**）；顶层块用 `///\|`；`///` 支持 Markdown 与 `mbt check` | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/lexical-conventions.html |
| 变量 / let / mut / const | `let` 不可重绑定，`let mut` 可重赋值；顶层 `let`/`const` 不可变；`Ref[T]` 提供可变单元格 | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/introduction.html |
| 数字/字面量 / literal / Int32 | 默认 `Int32`；`L`=`Int64`、`U`=`UInt32`、`UL`=`UInt64`、`N`=`BigInt`、`F`=`Float`；期望类型可重载 | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 字符串 / String / 插值 | `"a \{x}"`；`#\|` 原样多行、`$\|` 插值多行；插值要求 `Show`；`String` 是 UTF-16 | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 字节 / Bytes / BytesView / Byte | `b'x'` / `b"…"`；`Bytes` 不可变、`BytesView` 借用；`Array[Byte]` 可变；`@buffer.Buffer` 构造 | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 函数 / fn / 闭包 / closure | 顶层参数/返回需显式标注；局部可推断；箭头函数 `x => x + 1`；局部互递归用 `letrec … and …` | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 命名参数 / 可选参数 / label | `label~ : T`（必填）、`label~ : T = default`（可选默认）、`label? : T`（`T?` 无默认） | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 管道 / 级联 / pipeline / cascade | `x \|> f(y)`（插入首参）、`f <\| x`（插入末参）、`x..f()`（改 `x` 并返回 `x`） | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 条件/循环 / if / while / for | `if` 有值；`while/for` 可带 `nobreak { … }` 返回值；循环标签必须显式 `break label`；列表推导 `[ for … => … ]` | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 延迟清理 / defer / errdefer | `defer expr` 任何退出都执行；`errdefer expr` 只在错误/取消时执行；后声明先执行 | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 模式匹配 / match / 解构 | `match`、`let` 解构、`if x is Pattern && …`、`guard`、`guard!`、`as`、or-pattern `\|`、guard `if` | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 数组模式 / 字符串切片模式 | `[a, ..rest, b]` 用于 Array/String/Bytes 及其 View；字符串模式对 Unicode 边界安全 | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 位模式 / bitstring / u4be | `[u4be(ver), u8be(len), .. rest]`；支持 Bytes/BytesView/Array[Byte] 等；`le` 仅字节对齐 | [11-code-mode-parsing.md](topics/11-code-mode-parsing.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 映射/JSON 模式 / map pattern | `{ "k": v, "opt"? : Some(x), .. }`；`Json` 可直接用字面量/构造子匹配 | [11-code-mode-parsing.md](topics/11-code-mode-parsing.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 范围模式 / range pattern | `'a'..<='z'`、`_..<Zero`；`..<` 排他、`..<=` 包含；降序写法有警告 | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| struct / 结构体 / 更新语法 | `User::{ id: 1, name }`；`User::{ ..u, email: "x" }`；字段 `mut` 才可改 | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| enum / 枚举 / extenum / 元组结构体 | `enum` 封闭；`extenum` 可 `+=` 扩展（跨包需 `pub`）；`struct Meters(Int32)`；`type A = B` 是别名 | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 泛型 / generics / trait 约束 | `fn[T : Eq] contains(...)`；`struct Box[T] { ... }`；约束写 `T : Trait1 + Trait2` | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 声明/占位 / declare / todo | `declare fn f(...) -> T` 只声明不实现（实现须匹配）；`...` 是 `todo` 占位 | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 正则 / regex / lexmatch / lexscan | `re"…"`、`=~`、`lexmatch s { re"^…" as x => … }`、`lexscan scanner`（需 `core/lexbuf`） | [11-code-mode-parsing.md](topics/11-code-mode-parsing.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |

## 04 · 类型、trait、可见性与 derive

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| 方法 / method / Type::method | `fn Type::method(self : Type, ...)`；点调用按首参类型解析；方法支持重载 | [04-types-traits.md](topics/04-types-traits.md) | https://docs.moonbitlang.com/en/latest/language/methods.html |
| 自定义构造器 / custom constructor | `fn Type::Type(...) -> Type { ... }`（字段名可标签/可选/抛错） | [03-language.md](topics/03-language.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 运算符重载 / operator | `Add`/`Sub`/`Mul`/`Div`/`Mod`/`Eq`/`Compare`/`Hash`/`Show` 等 trait；下标用 `#alias("_[_]")` 方法 | [04-types-traits.md](topics/04-types-traits.md) | https://docs.moonbitlang.com/en/latest/language/methods.html |
| trait 定义 / impl / 默认实现 | `pub(open) trait T { fn f(Self) -> X }`；`impl T for U with fn f(...) { … }`；默认实现声明 `= _` | [04-types-traits.md](topics/04-types-traits.md) | https://docs.moonbitlang.com/en/latest/language/methods.html |
| 点调用 trait 方法 / E4015 / extend | `impl` 不自动挂方法；`extend U with T::{f}`（`pub extend` 导出）才能 `u.f()`，否则 `T::f(u)` | [04-types-traits.md](topics/04-types-traits.md) | https://docs.moonbitlang.com/en/latest/language/methods.html |
| trait 对象 / dyn / &Trait | `&Trait` 是运行时多态对象（`x as &Trait` 或期望类型省略）；object-safe 要求 `Self` 只在首参出现一次 | [04-types-traits.md](topics/04-types-traits.md) | https://docs.moonbitlang.com/en/latest/language/methods.html |
| 内置 trait / Eq / Compare / Hash / Show / Default | `Eq`（`op_equal`）、`Compare : Eq`、`Hash`、`Show`、`Default`；一般用 `#derive` 生成 | [04-types-traits.md](topics/04-types-traits.md) | https://docs.moonbitlang.com/en/latest/language/methods.html |
| derive / 自动派生 | `#derive(Eq, Compare, Debug, Default, Hash, ToJson, FromJson)`；`Arbitrary`/`Shrink` 需 import `core/quickcheck` | [04-types-traits.md](topics/04-types-traits.md) | https://docs.moonbitlang.com/en/latest/language/derive.html |
| Show 弃用 / 调试打印 | `#derive(Show)` warning 27；调试用 `#derive(Debug)` + `debug_inspect`/`debug`/`\{Repr(x)}`；`Show` 手写仅作展示格式 | [04-types-traits.md](topics/04-types-traits.md) | https://docs.moonbitlang.com/en/latest/language/derive.html |
| 可见性 / pub / pub(all) / priv | 默认 `fn` 私有；类型默认抽象、`pub` 只读、`pub(all)` 可构造；trait `pub(open)` 才可外部实现 | [04-types-traits.md](topics/04-types-traits.md) | https://docs.moonbitlang.com/en/latest/language/packages.html |
| trait 一致性 / coherence | 只有类型所在包或 trait 所在包能写 `impl`；方法只能定义在类型所在包（可定义私有 local method 扩展外部类型） | [04-types-traits.md](topics/04-types-traits.md) | https://docs.moonbitlang.com/en/latest/language/packages.html |
| using / 重导出 | `using @pkg { f, type T }`；`pub using` 才是重导出；公共具体类型应归属公共包 | [04-types-traits.md](topics/04-types-traits.md) | https://docs.moonbitlang.com/en/latest/language/packages.html |

## 05 · 标准库与容器

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| 查 API / 有哪些方法 / doc | `moon ide doc '@json'`、`moon ide doc 'String::*rev*'`、`moon ide doc ''`（先 import 才会显示） | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/toolchain/moonide/index.html |
| 数值转换 / Int32 / Double / Byte | 显式宽度优先（`Int32`/`UInt32`）；`to_int`/`to_double` 等是转换不是字面量重载；NaN 比较用 `total_compare` | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| String / 切片 / 索引 / 代理对 | `s[i]` 返回 `UInt16`；`get_char(i) -> Char?`；切片 `s[a:b]` 按 UTF-16 单位并做安全钳制；`exact_view` panic、`get_view` 返回 `Option` | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 视图 / StringView / BytesView / ArrayView | 零拷贝只读视图；`.to_owned()` 转拥有者（旧 `.to_string()/.to_bytes()/.to_array()` 已弃用）；`MutArrayView` 是可变借用 | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| Array / FixedArray / ReadOnlyArray | `Array[T]` 可增长；`FixedArray[T]` 定长；`ReadOnlyArray[T]` 只读；字面量按期望类型重载为四者之一 | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| FixedArray 初始化坑 | `FixedArray::make(n, x)` 对引用类型所有格子共享同一对象 → 用 `FixedArray::makei(n, i => ...)` | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| Map / Set / 插入顺序 | `Map` 保留插入顺序；字面量 `{ "a": 1 }`（键须常量）；`map.get(k) -> V?`、`map[k]` 缺失会 panic、`map[k] = v` | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| Option / Result | `T?` 是 `Option[T]` 简写；`Some`/`None`/`Ok`/`Err`；`unwrap`/`unwrap_or` 等按 `moon ide doc` 确认 | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| Json / 解析 / 序列化 | `@json.parse(s) raise ParseError`、`Json::stringify(j, indent=2)`、`ToJson::to_json(x)`；`Json` 字面量重载与模式匹配 | [11-code-mode-parsing.md](topics/11-code-mode-parsing.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| Iter / 惰性 / collect | `Iter[T]` 单次消费、`map/filter` 惰性；`for .. in` 用 `.iter()` / `.iter2()`；`[\| … \|]` 构造 Iter | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| StringBuilder / 拼接 / writer | `StringBuilder()` + `sb <+ "…"` 流式写入（支持插值分段）；短拼接用 `+` | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 大括号空字面量 / `{}` 歧义 | 显式写 `Map([])`、`Json::empty_object()`、`Record::{}`、`{ () }` | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| core 包清单 / utf8 / path / env | `moonbitlang/core/{array,string,bytes,buffer,json,lexbuf,encoding/utf8,path,env,random,math,debug,test,quickcheck,bench,async,...}`；按需 import | [05-stdlib.md](topics/05-stdlib.md) | https://docs.moonbitlang.com/en/latest/language/packages.html |

## 06 · 错误处理

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| 抛错 / raise / suberror | `suberror MyErr { Variant(...) }`；签名 `-> T raise MyErr`（或省略为 `raise` 即 `Error`）；`raise MyErr::Variant(...)` | [06-errors.md](topics/06-errors.md) | https://docs.moonbitlang.com/en/latest/language/error-handling.html |
| 传播错误 / propagation | `raise` 函数里**直接调用**可抛错函数即可自动传播；**不要**写 `try`/`!`/`?` | [06-errors.md](topics/06-errors.md) | https://docs.moonbitlang.com/en/latest/language/error-handling.html |
| 捕获处理 / try catch noraise | `try f() catch { Pat => … _ => … } noraise { v => … }`；可用表达式形式 `f() catch { … }` | [06-errors.md](topics/06-errors.md) | https://docs.moonbitlang.com/en/latest/language/error-handling.html |
| 转成 Result | `let r : Result[T, E] = Ok(f()) catch { e => Err(e) }`；`Result` 作普通数据时才用（否则 warning 78） | [06-errors.md](topics/06-errors.md) | https://docs.moonbitlang.com/en/latest/language/error-handling.html |
| 遇错中止 / panic / try! | `try! expr` 遇错就中止（非传播）；`fail(msg)` 构造 `Failure`（自动带 SourceLoc）；测试 panic 用名字前缀 `"panic…"` | [06-errors.md](topics/06-errors.md) | https://docs.moonbitlang.com/en/latest/language/error-handling.html |
| 错误多态 / raise? / noraise | `fn f(g : () -> T raise?) -> T raise?` 由实参决定是否抛；`noraise` 声明不抛错 | [06-errors.md](topics/06-errors.md) | https://docs.moonbitlang.com/en/latest/language/error-handling.html |
| 匹配具体错误类型 | `Error` 值需最终 `_`；匹配一个 suberror 全部构造子用 `Type::_ as e`；`#non_exhaustive` suberror 同样用 `Type::_` | [06-errors.md](topics/06-errors.md) | https://docs.moonbitlang.com/en/latest/language/error-handling.html |
| 旧语法 / try? / ! | `f!()`、`f()?` 已移除（E3002）；`try?` 已移除并给出 `try Ok(..) catch { e => Err(e) }` 替代 | [12-diagnostics.md](topics/12-diagnostics.md) | https://docs.moonbitlang.com/en/latest/language/error-handling.html |

## 07 · 测试、文档、基准

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| 写测试 / test block | `test "name" { … }`；`test "panic…"` 期望 panic；带参数 `(t : @test.Test)` 需 import `core/test` | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/language/tests.html |
| 黑盒/白盒 / _test / _wbtest | `_test.mbt` 只看 public，用 `@pkg.fn`；`_wbtest.mbt` 可访问同包私有 | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/language/tests.html |
| 快照测试 / inspect / --update | `inspect`（Show）、`debug_inspect`（Debug）、`json_inspect`（ToJson）；`moon test -u/--update` 自动填 `content=` | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/language/tests.html |
| 任意输出快照 / t.write / t.snapshot | `test "x" (t : @test.Test) { t.write(..); t.writeln(..); t.snapshot(filename="out.txt") }` → `__snapshot__/` | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/language/tests.html |
| 属性测试 / quickcheck / Arbitrary | `@quickcheck.check(fn(x:Int32){...}, count=100, seed=…)`；需 import `core/quickcheck`（`for "test"`）；类型 derive `Arbitrary`/`Shrink`/`Debug` | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/language/tests.html |
| 文档测试 / mbt check / doc test | `///` 里 ` ```mbt check ` 代码由 `moon check` 与 `moon test` 运行；文档测试是黑盒（用 `@pkg.fn`） | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/language/docs.html |
| 可执行文档 / .mbt.md / README.mbt.md | `mbt` 只编译、`mbt check` 编译并测试、`mbt nocheck` 只展示；`moon check/test README.mbt.md`；可带 frontmatter | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/language/docs.html |
| 过滤/选择测试 | `moon test <path> --filter 'glob'`、`-p <pkg>`、`-i <idx/range>`、`--outline`、`-v`、`--no-parallelize` | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 覆盖率 / coverage | `moon test --enable-coverage` → `moon coverage report -f summary\|html\|cobertura\|coveralls\|bisect`；`#coverage.skip` | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/coverage.html |
| 基准 / benchmark / bench | `test (b : @bench.T) { b.bench(() => { ... }, count?=10, name?="x") }` + `moon bench`；`b.keep(x)` 防优化 | [07-testing.md](topics/07-testing.md) | https://docs.moonbitlang.com/en/latest/language/benchmarks.html |

## 08 · FFI 与后端

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| 后端 / target / wasm / wasm-gc / js / native | 五个后端：wasm、wasm-gc、js、native（C/新 native）、llvm（实验）；`--target all` 不含 llvm | [08-ffi.md](topics/08-ffi.md) | https://docs.moonbitlang.com/en/latest/language/ffi.html |
| 外部类型 / extern type | `#external type T` → wasm `externref` / js `any` / native `void*` | [08-ffi.md](topics/08-ffi.md) | https://docs.moonbitlang.com/en/latest/language/ffi.html |
| 外部函数 / extern C / JS / wasm | `fn f(x:Double)->Double = "Math" "cos"`；`extern "C" fn f(...) = "sym"`；`extern "js" fn … = #\|(d)=>…`；`extern "wasm"` | [08-ffi.md](topics/08-ffi.md) | https://docs.moonbitlang.com/en/latest/language/ffi.html |
| 回调 / callback / FuncRef | `FuncRef[T]` 只能放无捕获闭包（否则 E4151）；C 侧可用 `(funcref, closure)` 手工传状态 | [08-ffi.md](topics/08-ffi.md) | https://docs.moonbitlang.com/en/latest/language/ffi.html |
| 导出函数 / export_name / exports | `pkgtype(kind: "foreign_library")` + `#export_name("sym") pub fn ...`；或 `options(link: { "<backend>": { exports: [...] } })` | [08-ffi.md](topics/08-ffi.md) | https://docs.moonbitlang.com/en/latest/language/ffi.html |
| native 静态库 / .a / moonbit_init | `moon build --target native --release` 产 `.a`/`.lib`；宿主先调 `moonbit_init()`；include `$MOON_HOME/include` | [08-ffi.md](topics/08-ffi.md) | https://docs.moonbitlang.com/en/latest/language/ffi.html |
| C stub / native-stub / cc-link-flags | `options("native-stub": ["stub.c"])`；`options(link: { "native": { "cc-link-flags": "-lfoo" } })`；`#include "moonbit.h"` | [08-ffi.md](topics/08-ffi.md) | https://docs.moonbitlang.com/en/latest/language/ffi.html |
| 引用计数 / borrow / owned / 泄漏 | 默认 owned 调用约定，callee `decref`；只读参数用 `#borrow(params..)`；`moonbit_make_external_object` 配 finalizer | [08-ffi.md](topics/08-ffi.md) | https://docs.moonbitlang.com/en/latest/language/ffi.html |

## 09 · Async 与 IO

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| async 函数 / async fn / async test | `async fn f(...) { … }`、`async fn main`、`async test "x" { … }`；**没有 `await`**，直接调用；需 import `"moonbitlang/core/async"` | [09-async.md](topics/09-async.md) | https://docs.moonbitlang.com/en/latest/language/async-experimental.html |
| 并发 / task group / spawn | `@async.with_task_group(group => { group.spawn_bg(() => { … }) })`；返回时组内任务必须全部结束 | [09-async.md](topics/09-async.md) | https://docs.moonbitlang.com/en/latest/language/async-experimental.html |
| 取消 / cancel / nocancel | 取消不是普通 error，`catch` 抓不到；`defer`/`errdefer` 仍运行；`nocancel` 承诺不取消；`@async.protect_from_cancel` | [09-async.md](topics/09-async.md) | https://docs.moonbitlang.com/en/latest/language/async-experimental.html |
| 超时 / retry / timeout / with_timeout | `@async.with_timeout(ms, () => { … })`、`with_timeout_opt`、`retry`、`sleep(ms)`、`now()` | [09-async.md](topics/09-async.md) | https://docs.moonbitlang.com/en/latest/language/async-experimental.html |
| async 支持的后端 | native 最完善；js 仅非 IO 组合子（另有 `js_async`）；wasm1 实验；`core/async` API 仍可能变化 | [09-async.md](topics/09-async.md) | https://docs.moonbitlang.com/en/latest/language/async-experimental.html |
| async 报错 / raise / noraise | async 函数默认带 `raise` 效果，**不要**写 `raise`；不抛错才写 `noraise`；`nocancel` 是另一效果 | [09-async.md](topics/09-async.md) | https://docs.moonbitlang.com/en/latest/language/async-experimental.html |
| 实验包警告 / allow-experimental-packages | 在 `moon.pkg` 加 `options("allow-experimental-packages": true)` 关闭实验包警告 | [02-project.md](topics/02-project.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/package.html |

## 10 · `.mbtx` 脚本与自动化

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| 自动化脚本 / .mbtx / 不建工程 | 文件首部 `---` 包住 `import { … }`；`moonx script.mbtx`（wasm）或 `moon run script.mbtx [--target native]` | [10-script-automation.md](topics/10-script-automation.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/script-mode.html |
| 脚本参数 / stdin / 退出码 | `@env.args()`（`moonx` 下 `args[0]` 是 wasm 路径，取用户参数 `[1:]`）；`@env.exit(code)`；stdin `moon run -` | [10-script-automation.md](topics/10-script-automation.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/script-mode.html |
| 脚本导入三方包/全量别名 | `"user/mod@1.2.3/pkg"` 可带版本；`import { "pkg" * }` 仅 `.mbtx` 支持（并入作用域） | [10-script-automation.md](topics/10-script-automation.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/script-mode.html |
| 跑子进程 / spawn / Cmd / 不经过 shell | `@process.spawn(group, "moon", ["check", ...], stdout=Collect)` 或 `@process.Cmd::run`；参数分开传，不解释 `\|`/`$()`/`*` | [10-script-automation.md](topics/10-script-automation.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html |
| 脚本安全策略 / policy / moonx | `moonx --experimental-policy policy.json script.mbtx` 按 allowlist 授权 env/fs/network/process | [10-script-automation.md](topics/10-script-automation.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/moonx.html |
| 调试脚本 / moon run -e / - | `moon run -e 'fn main { println("hi") }'`；`cat script.mbtx \| moon run -`；`moon test script.mbtx` 只跑该脚本测试（仍要求 `fn main`） | [10-script-automation.md](topics/10-script-automation.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/script-mode.html |
| moonx vs moon run | `moonx` 适合单脚本/已发布工具（固定 wasm）；项目内包与指定后端用 `moon run` | [10-script-automation.md](topics/10-script-automation.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/moonx.html |

## 11 · Code mode / 解析

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| JSON 解析 / parse / stringify | `@json.parse(s) -> Json raise ParseError`；`j.stringify(indent=2)`；`@json.valid(s)`；`Json` 字段用模式匹配取 | [11-code-mode-parsing.md](topics/11-code-mode-parsing.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| JSON 模式匹配 / 取字段 | `match event { { "action": "opened", "pull_request": { "title": String(t), .. }, .. } => Some(t) _ => None }` | [11-code-mode-parsing.md](topics/11-code-mode-parsing.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 扫描字符串 / lexscan / StringScanner | `let s = @lexbuf.StringScanner(text)` + `lexscan s { re"^#[0-9]+" as tag => … _ => break }`；每条正则必须 `^` 开头 | [11-code-mode-parsing.md](topics/11-code-mode-parsing.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 一次匹配 / lexmatch / =~ | `lexmatch input [with longest] { re"…" as x => … _ => … }`；`s =~ re"…"` 返回 Bool | [11-code-mode-parsing.md](topics/11-code-mode-parsing.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 字节解析 / bitstring / 位模式 | `guard packet is [u4be(4), u4be(words), ..]`；`u16le(x)`；宽度 1..32→`UInt32`/`Int32`，33..64→`UInt64`/`Int64` | [11-code-mode-parsing.md](topics/11-code-mode-parsing.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 字节正则 / reb / BytesScanner | `reb"^[0-9]+"` 配合 `=~`/`lexmatch`/`lexscan`；`@lexbuf.BytesScanner(bytes)`；只允许 ASCII 字面量，其它用 `\xHH` | [11-code-mode-parsing.md](topics/11-code-mode-parsing.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |
| 正则语法限制 / regex | 支持 `[...]`、POSIX 类、量词、分组、断言、`(?i:…)`；不支持 `\d`/`\s`/`\w`、lookaround、反向引用 | [11-code-mode-parsing.md](topics/11-code-mode-parsing.md) | https://docs.moonbitlang.com/en/latest/language/fundamentals.html |

## 12 · 诊断、迁移与坑

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| 错误码 / warning / E#### | `moon explain --diagnostic <code\|name>`；在线 `.../language/error_codes/E####.html`；`moon check --explain` 附带解释 | [12-diagnostics.md](topics/12-diagnostics.md) | https://docs.moonbitlang.com/en/latest/language/error_codes/index.html |
| 属性查询 / attribute | `moon explain --attribute` 列出全部；`moon explain --attribute derive` 等 | [12-diagnostics.md](topics/12-diagnostics.md) | https://docs.moonbitlang.com/en/latest/language/attributes.html |
| 迁移旧项目 / JSON 清单 / 0.x | `moon fmt` 迁 `moon.mod.json`/`moon.pkg.json`；`moon fix` 修 `is-main`/`link` 与编译器建议；旧 `!`/`?`/`try?`/`loop` 需改写 | [12-diagnostics.md](topics/12-diagnostics.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/module.html |
| 常见编译错 / E4037 / E4015 / E4014 / E4061 | 未 import core 包 E4037；trait 方法未 extend E4015；类型不匹配 E4014；跨包 impl E4061 | [12-diagnostics.md](topics/12-diagnostics.md) | https://docs.moonbitlang.com/en/latest/language/error_codes/index.html |
| 常见警告 / 0027 / 0029 / 0078 / 0087 | 27 deprecated_syntax；29 unused_package；78 result_error_return；87 guard_inexhaustive | [12-diagnostics.md](topics/12-diagnostics.md) | https://docs.moonbitlang.com/en/latest/toolchain/moon/package.html |
| 语法坑 / 没有 ++ / 大写函数名 / 块注释 | 没有 `++`/`--`、无 `/* */`、函数不能以大写开头、`var` 是保留字不是关键字、无类/继承 | [12-diagnostics.md](topics/12-diagnostics.md) | https://docs.moonbitlang.com/en/latest/language/lexical-conventions.html |
| 从 Go/Rust/TS/OCaml 迁移 | 无所有权/生命周期；错误是 checked effect 非异常；JSON 模式/`lexscan` 是 code-mode 强项 | [12-diagnostics.md](topics/12-diagnostics.md) | https://docs.moonbitlang.com/en/latest/language/introduction.html |

## 13 · 形式化验证（实验性）

| 触发词（中/英） | 关键命令 / 事实 | 主题文件 | 官方来源 |
| --- | --- | --- | --- |
| 证明 / prove / 契约 / contract | `moon prove` 需 Why3 + Z3/CVC5/Alt-Ergo；`moon.pkg` 里 `proof_enabled = true`；函数 `where { proof_require: …, proof_ensure: … }` | [13-verification.md](topics/13-verification.md) | https://docs.moonbitlang.com/en/latest/language/verification.html |
| 逻辑层 / .mbtp / 谓词 / 引理 | `.mbtp` 放谓词/模型/引理；`#proof_pure` 共享纯函数；`proof_decrease` 终止度量；`proof_axiomatized` 受信假设 | [13-verification.md](topics/13-verification.md) | https://docs.moonbitlang.com/en/latest/language/verification.html |
| 循环不变量 / proof_invariant | 循环 `where { proof_invariant: … proof_yield: … proof_reasoning: "…" }`；`proof_assert` 局部事实 | [13-verification.md](topics/13-verification.md) | https://docs.moonbitlang.com/en/latest/language/verification.html |
| 验证限制 / 整数溢出 | 当前按数学整数建模，不证明机器整数溢出；可变状态/FixedArray 逃逸受限；实验性 | [13-verification.md](topics/13-verification.md) | https://docs.moonbitlang.com/en/latest/language/verification.html |
