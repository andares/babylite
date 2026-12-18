# 02 · 模块、包、清单与依赖

> **检索词**：`moon.mod` / `moon.pkg` / `moon.work` / module / package / import / alias / pkgtype / target / 
> `moon.mod.json` 迁移 / `moon add` / `moon publish` / `.moonignore` / internal / `using`
> **来源**：
> <https://docs.moonbitlang.com/en/latest/language/packages.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/module.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/package.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/workspace.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/package-manage-tour.html>

## 三层模型：模块 → 包 → 文件

| 层级 | 标识 | 作用 |
| --- | --- | --- |
| **模块 module** | 根目录的 `moon.mod` | 发布与依赖管理单位；名字形如 `user/project`；一组包 |
| **包 package** | 每个目录一个 `moon.pkg` | 编译与命名空间单位；全名 = `<module>/<相对 source 的目录路径>` |
| **文件 file** | `*.mbt` | **只是组织单位**；同包所有 `.mbt` 拼成一个编译单元、共享全部定义，文件名不产生命名空间 |

- 顶层项用 `///|` 分块（空 doc 注释行），便于按块处理/格式化；块顺序无关，同包内声明可任意互相引用。
- 跨包访问：在 `moon.pkg` 里 `import { "pkg-path" }`，源码里用 `@别名.符号`；**源码文件里没有 `import` 语句**。
- 默认别名 = 包全名按 `/` 切分后的最后一段；可用 `"path" @alias` 自定义。
- 只有带 `moon.pkg` 的目录才算包；源码目录由 `moon.mod` 的 `source` 决定（默认 `.`；`moon new` 可生成 `src`）。
- 内部包：`a/b/c/internal/x/y` 只对 `a/b/c` 及 `a/b/c/**` 可见。

`moon new my_project` 生成的标准布局（RC2）：

```text
my_project/
├── moon.mod              # 模块元数据
├── moon.pkg              # 根包（空文件即可）
├── my_project.mbt        # 根包源码
├── my_project_test.mbt   # 黑盒测试（只看 public，用 @my_project.fn）
├── my_project_wbtest.mbt # 白盒测试（可访问同包私有）
├── README.mbt.md         # 可执行文档；mbt check 代码块会被检查/测试
├── README.md -> README.mbt.md
├── AGENTS.md
├── LICENSE
└── cmd/main/
    ├── main.mbt
    └── moon.pkg          # pkgtype(kind: "executable")
```

## `moon.mod`（新 DSL，不是 JSON）

1.0 RC2 **不再接受 `moon.mod.json`**；旧项目跑 `moon fmt` 迁移（会删旧 JSON）。

```moonbit
// moon.mod
name = "username/hello"          // 必填；发布到 mooncakes.io 须以用户名开头
version = "0.1.0"
readme = "README.mbt.md"
repository = ""
license = "Apache-2.0"           // SPDX 标识
keywords = [ ]
description = "..."

import {                          // 模块依赖（由 moon add/remove 维护）
  "moonbitlang/x@0.4.6",
}

preferred_target = "native"      // 默认后端：wasm / wasm-gc / js / native
supported_targets = "native"     // 声明支持面；支持 "+js+wasm-gc" / "+all-js"
// source = "src"                  // 源码根（默认 "."）
warnings = "-unused_value"       // 模块级警告开关
```

- 依赖版本写 `"user/mod@x.y.z"`；同一模块的多个包共用一个版本。发布版本 ≥ 1.0.0 在 MoonBit 1.0 前不支持。
- **本地依赖**：新格式下不推荐在 `moon.mod` 写 path；用工作区 `moon.work` 管理成员，成员间依赖仍写
  `"user/mod@0.1.0"`，`@version` 会被忽略、从本地源码解析。
- `license` / `keywords` / `repository` / `description` 会展示在 mooncakes.io。
- `rule(name: "...", command: "...")` 可声明模块级可复用预构建规则（`$input` / `$output`），
  需要包级 `dev_build` 才会执行；`options(scripts: { "postadd": "..." })` 为旧 postadd 机制
  （依赖不再自动执行 postadd，用 `moon run-postadd` 显式跑）。

## `moon.pkg`（新 DSL，不是 JSON）

1.0 RC2 **不再接受 `moon.pkg.json`**；`moon fmt` 迁移并重排。

```moonbit
// 普通依赖
import {
  "username/hello/liba",
  "moonbitlang/x/encoding" @enc,       // 自定义别名 → @enc.fn()
  "moonbitlang/core/json",             // core 包也必须显式 import（prelude/builtin 除外）
}

// 黑盒测试依赖（*_test.mbt）
import {
  "username/hello/test_helpers",
  "moonbitlang/core/test",
} for "test"

// 白盒测试依赖（*_wbtest.mbt）
import {
  "username/hello/internal_test_helpers",
} for "wbtest"

pkgtype(kind: "executable")             // library（默认）/ executable / foreign_library

supported_targets = "native"            // 可选；与模块级取交集
warnings = "-unused_value-unused_package"
formatter(ignore: ["generated.mbt"])    // moon fmt 跳过文件
experimental = true                     // 包 API 标记为实验性（消费者需 allow-experimental-packages）
options("allow-experimental-packages": true)   // 自己消费实验包时关闭警告

options(
  targets: {                            // 按文件条件编译
    "only_js.mbt": ["js"],
    "only_native.mbt": ["native"],
    "not_js.mbt": ["not", "js"],
    "wasm_release_or_js_debug.mbt": ["or", ["and", "wasm", "release"], ["and", "js", "debug"]],
  },
  "max-concurrent-tests": 2,
)
```

### 包类型与导出

- `pkgtype(kind: "library")` 默认；`executable` 需要 `fn main`（替代旧 `is-main: true`）；
  `foreign_library` 供外部宿主调用（替代旧 `link: true`）。
- 导出符号优先用 `#export_name("name") pub fn ...`（不能用于泛型/可选参数/方法/无体声明）；
  或 `options(link: { "<backend>": { exports: [ "add", "fib:test" ] } })`。详见 `references/topics/08-ffi.md`。

### 条件编译

- **按文件**：`options(targets: { "file.mbt": <条件> })`；条件支持 `wasm` / `wasm-gc` / `js` / `native`、
  `debug` / `release`，逻辑 `and` / `or` / `not`（`or` 可省略为列表）。未列出的文件编译进所有后端。
- **按声明**：源码里 `#cfg(target="native")`、`#cfg(platform="linux")`、`#cfg(not(...))` / `all(...)` / `any(...)`。
  注意 `platform` 条件隐含 `target="native"`（`not(platform="windows")` 会匹配非 native 后端；
  要 native 非 Windows 写 `all(target="native", not(platform="windows"))`）。
- `supported_targets` 是元数据（包支持哪些后端），不是条件编译规则；`preferred_target` 只选默认后端。

### 依赖管理命令

```bash
moon add moonbitlang/x              # 最新版
moon add moonbitlang/x@0.4.6        # 指定版本
moon remove moonbitlang/x
moon update                         # 刷新 registry 元数据/报告更新（不改声明）
moon tree [--json] [--package]      # 模块依赖树；--package 看包级 import 图
moon search 'html markdown' --limit 5
moon view moonbitlang/async --versions
moon fetch moonbitlang/async@0.18.1 # 下源码到 .repos/（不加入依赖；把 .repos/ 加 gitignore）
```

### 工作区（多模块）

```bash
moon work init mod_a mod_b          # 生成 moon.work：members = ["mod_a", "mod_b"]
moon work use mod_c                 # 新增成员
moon check --target all             # 在仓库根对整个工作区跑
moon work sync                      # 把成员间依赖版本对齐到工作区里的版本
```

`moon.work` 里 `members = [ "source/to/module1", ... ]`；工作区根可跑 check/test/info/clean；
`publish` 等模块专属命令进成员目录跑（`moon -C mod_a publish`）。

### 打包与发布

- 发布归档默认尊重 `.gitignore`；目录里有 `.moonignore` 时**改用** `.moonignore`（不合并）。
  语法是 gitignore 风格，默认排除所有点开头路径，`!.gitignore` / `!/.well-known/**` 可显式保留；
  包根 `_build/` 永远排除且不可恢复。
- 旧 `include` / `exclude` 字段已弃用；`moon package --list` 可预览归档内容。
- 流程：`moon login` / `moon register` → `moon package` → `moon publish [--dry-run]`；
  `moon deprecate <module> --reason "..."` / `--undo` 弃用或恢复全部版本。

## 可见性 / `using` 速查

| 声明 | 外部可见性 |
| --- | --- |
| `fn` / `let`（无修饰） | 仅本包（私有） |
| `pub fn` / `pub let` | 对外公开 |
| `type T`（默认 abstract） | 类型名可见，构造/表示隐藏 |
| `priv type T` | 完全不可见 |
| `pub struct S { … }` | 只读：可模式匹配/读字段，**不可外部构造或修改** |
| `pub(all) struct S { … }` | 完全公开：可构造、读、改（`mut` 字段） |
| `pub(open) trait T` | 外部包可 `impl`；`trait` 默认 abstract/只读、外部不可实现 |
| `pub using @pkg { f, type T }` | 重导出；`using` 默认不导出 |
| `priv` 字段（在 `pub` struct 内） | 字段完全隐藏；外部不能直接构造该 struct |

- 基本原则：`pub` 实体不能暴露私有类型（编译期检查）。
- 公开具体类型（会被用户构造/匹配/调方法）应定义在公共包，不要藏在 `internal/*` 再 `pub using` 重导出
  ——内部包的隐式方法归属不保证对下游可用。
- `using @pkg { f, type T }` 把符号引入当前包作用域，调用时不写 `@pkg.`；`pub using` 才是重导出。

## 常见坑

- **旧清单迁移**：`moon.mod.json` / `moon.pkg.json` 在 RC2 直接报错；`moon fmt` 会迁移并删除旧文件；
  迁移后 `options("is-main": true)` 仍可能残留，用 `moon fix` 转成 `pkgtype(kind: "executable")`。
- **core 包要显式 import**：`@json`、`@test`、`@utf8`、`@string` 都要在 `moon.pkg` 里加
  `"moonbitlang/core/..."`；漏了报 E4037（或警告 `core_package_not_imported`）。
- **默认别名是最后一段**：`"username/hello/pmd"` 默认 `@pmd`；别名与最后一段同名时不必写 `@alias`。
- **`_test.mbt` 必须用 `@pkg.fn`**：黑盒测试中不限定包名会触发 `test_unqualified_package` 警告；
  `_wbtest.mbt` 共享包作用域，可直接访问私有。
- **同一个包内不要用文件名做路径**：`@pkg.file.fn` 不存在；包才是路径单位。
- **`moon.work` 成员的版本**：本地工作区解析会忽略版本号，但 `moon.work sync` 会把声明版本对齐。
