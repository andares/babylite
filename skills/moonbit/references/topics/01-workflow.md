# 01 · 工具链与日常闭环

> **检索词**：`moon` 命令 / 工作流 / check / build / test / run / fmt / fix / info / clean / upgrade / target / moon ide / explain / coverage / bench
> **来源**：
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/tutorial.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/moonide/index.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/coverage.html>

## 基线

本 skill 按 **MoonBit 1.0 RC2** 校准：

```bash
$ moon version --all
moon 0.1.20261207 (…) /path/to/moon
moonc v1.0.0-rc2+… /path/to/moonc
moonrun 0.1.20261207 (…)
```

版本漂移时，先跑 `moon version --all` 确认；1.0 正式版计划 2027-02-18。
`moon --help`、`moon <cmd> --help` 永远比记忆可靠（例如 `moon run` 的 `-e`、`moon fix` 的 `--diff`）。

## 命令速查

| 命令 | 用途 | 关键点 |
| --- | --- | --- |
| `moon new <path>` | 新建模块 | 生成 `moon.mod`、`moon.pkg`、`cmd/main`、`README.mbt.md`（`README.md` 软链）、`*_test.mbt` / `*_wbtest.mbt`、`AGENTS.md`；`--user` / `--name` 指定用户名/模块名 |
| `moon check [path…]` | 类型检查、不产对象文件 | **最快反馈**；默认更新 `pkg.generated.mbti`（`--no-mbti` 关闭）；`--target all` 跨后端检查；`--explain` 解释错误码；`--fmt` 同时检查格式 |
| `moon fix [path…]` | 应用诊断附带的修复（实验性） | 只应用仍匹配且通过检查的修复；`--diff` 预览第一轮；最多四轮写文件；可修 `is-main` / 布尔 `link` |
| `moon fmt [path…]` | 格式化 | `--check` 只检查；`--warn` 未格式化时警告；**迁移旧 `moon.mod.json` / `moon.pkg.json`**；作用于改动范围，别全仓扫 |
| `moon build [path…]` | 构建 | 成功时打印每个可执行/外库产物的包名、后端、绝对路径；`--release` / `--debug`；`--output-wat` 输出 WAT |
| `moon run <pkg\|file\|-e SCRIPT>` | 运行 main 包 / `.mbtx` / `.mbt` | `-e '<script>'`（`-c` 当前也接受）、`-` 从 stdin 读 `.mbtx`、`--build-only`、`--profile` |
| `moon test [path…]` | 跑测试 | `-u`/`--update` 更新快照；`-v` 列名字；`--filter '<glob>'`；`-p <pkg>`；`-i <idx>` / `--doc-index`；`--outline`；`--no-parallelize` |
| `moon bench [path…]` | 跑基准 | 基准写在 `test (b : @bench.T)` 里；`-p` / `-f` / `-i` |
| `moon info [path…]` | 生成公共接口 `.mbti` | 默认写 `pkg.generated.mbti`；`--target` 只检查后端差异，不改默认文件 |
| `moon doc [--serve]` | 生成文档 / 起文档服务 | 符号查询已改用 `moon ide doc` |
| `moon explain` | 解释诊断/属性 | `--diagnostic [<code\|name>]`、`--attribute [<name>]` |
| `moon ide <cmd>` | 语义导航（见下节） | 需要模块/工作区/独立 `.mbtx` 上下文 |
| `moon clean` | 清理构建缓存 | 默认删 `_build`；`--dep-cache` / `--build-cache` / `--registry-cache` 清全局缓存 |
| `moon add/remove/update/tree` | 依赖管理 | 详见 `references/topics/02-project.md` |
| `moon search/view/fetch` | 查 registry / 浏览器源码 | 可在项目外运行；`fetch` 落到 `.repos/`（记得 gitignore） |
| `moon work init/use/sync` | 多模块工作区 | 见 `references/topics/02-project.md` |
| `moon package/publish/deprecate` | 打包/发布/弃用 | `moon package --list` 看打包文件；发布前 review `.moonignore` |
| `moon upgrade` | 升级工具链 | `--force`、`--dev`（nightly） |

### 全局选项（写在子命令前）

```bash
moon -C <dir> check               # 先切目录（必须出现在子命令前）
moon check --target all           # wasm + wasm-gc + js + native（不含 llvm）
moon check --deny-warn            # 警告当错误（CI 推荐）
moon check --output-json          # 结构化诊断，适合 .mbtx 脚本处理
moon check --diagnostic-limit 20  # 限制诊断渲染数量
moon run cmd/main --quiet
```

- `--frozen`：不同步依赖，假设本地依赖已就绪（CI / 离线）。
- `-q`/`--quiet`、`-v`/`--verbose`、`--trace`、`--dry-run`、`-j/--jobs N` 在多数构建类命令可用。
- `--target-dir <dir>` 覆盖 `_build` 位置。

## 目标后端（三个旋钮别混）

| 旋钮 | 写在哪 | 作用 |
| --- | --- | --- |
| `--target <t>` | 命令行 | 本次命令用的后端：`wasm` / `wasm-gc` / `js` / `native` / `all` / `llvm`（实验、nightly） |
| `preferred_target = "native"` | `moon.mod` | 模块默认后端（`moon check/build/run` 与语言服务器）；工作区级 `preferred-target` 已弃用 |
| `supported_targets = "native"` / `"+js+wasm-gc"` / `"+all-js"` | `moon.mod` 或 `moon.pkg` | 声明支持面（元数据，不选默认）；模块与包都有时取**交集** |
| `options(targets: { "file.mbt": ["js"] })` | `moon.pkg` | 按**文件**做条件编译；`#cfg(...)` 按**声明**做条件编译 |

- `--target all` 展开为 `wasm`、`wasm-gc`、`js`、`native`，**不含 `llvm`**。
- `moon build --target native` 在 Linux/macOS 走 native 后端；`llvm` 仅 nightly。

## 日常闭环（建议按顺序）

```bash
# 1) 摸清现状（语义级，不用 grep）
moon version --all
moon ide outline .                 # 包内文件与顶层符号大纲
moon ide doc ''                    # 当前上下文可用包；包内则列出当前包符号

# 2) 改代码：以最小范围编辑（同包内可自由拆文件/移动声明，顶层块用 ///| 分隔）

# 3) 类型检查（会刷新 pkg.generated.mbti）
moon check                         # 或者 moon check <package-or-file>
moon check --target all            # 涉及后端差异时
moon check --deny-warn             # 交差/CI 前

# 4) 测试：先最窄，再全量
moon test <path>
moon test <path> --filter '*name*'
moon test --update                 # 只有预期快照变化时才用；随后 review diff

# 5) 接口与格式
moon info                          # 需要单独刷新 .mbti
moon fmt                           # 交差前格式化（已有仓库只格式化改动范围）
```

**`pkg.generated.mbti` 的约定**：它是编译器生成的包公共 API 摘要；`moon check` / `moon info` 自动写。
不要手改（包括空白清理）；如果本次改动不改变公共 API，它应保持不变；diff 是 API 变更信号。
公开定义要真正实现（`declare` 未实现会有 warning `declaration_unimplemented`）。

## `moon ide` 语义导航

`moon ide` 基于编译器语义，优先于 grep：

| 命令 | 用途 | 示例 |
| --- | --- | --- |
| `moon ide doc <query>` | 查 API 与文档（支持 glob） | `moon ide doc 'String::*rev*'`、`moon ide doc '@json'` |
| `moon ide outline <file\|dir>` | 文件/包顶层符号大纲 | `moon ide outline .` |
| `moon ide peek-def <symbol> [--loc f:l:c]` | 查定义与上下文 | `moon ide peek-def Parser::parse` |
| `moon ide find-references <symbol>` | 查全项目引用 | `moon ide find-references TranslationUnit` |
| `moon ide hover <symbol> --loc f:l:c` | 该位置的类型与 docstring | `moon ide hover map --loc lib.mbt:8:7` |
| `moon ide rename <old> <new> [--loc …] [--apply]` | 语义重命名（默认只出补丁预览） | `moon ide rename foo bar --loc lib.mbt:3 --apply` |
| `moon ide analyze [path]` | 公共 API 使用计数 | 重构前评估影响 |
| `moon ide workspace-symbols <q>` | 工作区顶层符号搜索 | `--json` 可用 |
| `moon ide codelens <file>` | 引用 CodeLens JSON | |
| `moon ide gen-symbols` | 写 `./symbols.jsonl` | |

`moon ide doc` 查询语法：

```bash
moon ide doc ''                    # 模块内：可用包；包内：当前包符号；包外：全部可用包
moon ide doc 'String'              # 类型 + 方法
moon ide doc 'String::rev'         # 具体方法
moon ide doc '@json'               # 包的导出符号（**该包需已在当前 moon.pkg 中 import**）
moon ide doc '@encoding/utf8'      # 嵌套包
moon ide doc 'Array::*map*'        # 通配
moon ide doc 'String' '@json'      # 一次多个查询
```

> **坑**：`moon ide doc '@process'` 返回空，多半是因为当前 `moon.pkg` 没 import
> `"moonbitlang/core/async/process"`；先在包配置里 import，或者用 `moon ide doc ''` 看上下文。
> `--loc` 的行号必须精确，列号可近似；`rename` 不加 `--apply` 只出补丁预览。

## 诊断解释

```bash
moon explain --diagnostic                  # 列出全部错误码/警告名
moon explain --diagnostic E4015            # 按错误码
moon explain --diagnostic deprecated       # 按 mnemonic（警告名）
moon explain --diagnostic result_error_return
moon explain --attribute                   # 列出全部属性
moon explain --attribute derive            # 查 #derive 的用法
moon explain --attribute cfg               # 查 #cfg
```

在线速查：错误码页 `https://docs.moonbitlang.com/en/latest/language/error_codes/E####.html`。
`moon check --explain` 会在诊断旁边附带解释（RC2 支持）；`moon fix --diff` 可预览自动修复。

## 覆盖率与基准

```bash
moon test --enable-coverage                       # 带覆盖率插桩跑测试，产 _build 下覆盖数据
moon coverage analyze                             # 跑测试并分析（可 -p <pkg>）
moon coverage report -f summary                   # 文本摘要
moon coverage report -f html                      # 生成 _coverage/index.html
moon coverage report -f cobertura -o cov.xml      # 其它格式：bisect / coveralls / cobertura / html
moon coverage clean

moon bench                                        # 跑 test (b : @bench.T) { b.bench(...) }
moon run --profile --target native --release cmd/main   # native 采样剖析（需 perf / xctrace）
```

`#coverage.skip` 可跳过某函数的覆盖率；`moon run --profile` 会打印 self-time / inclusive-time 表，
并把分配、引用计数、字符串比较等运行时叶子成本归因到 MoonBit 调用者。

## 临时脚本 / 一次性命令

```bash
moon run -e 'fn main { println("hello") }'     # 单行脚本（-e；当前也接受 -c）
cat script.mbtx | moon run -                   # 从 stdin 读 .mbtx
moon run --target native script.mbtx           # 独立脚本，指定后端
moonx script.mbtx [args...]                    # 独立脚本，固定 wasm 后端（详见 10 主题）
moon test script.mbtx                          # 只测该脚本（脚本仍须定义 fn main）
```

## 常见坑

- `moon` 命令在**模块根**执行；`moon -C <dir>` 的 `-C` 必须放在子命令前。独立 `.mbtx` / `.mbt`
  可以在没有 `moon.mod` 的目录直接跑。
- `moon check` 默认写 `pkg.generated.mbti`，别让生成文件混进意外 diff；需要纯检查加 `--no-mbti`。
- `moon fmt` 会重写文件并**迁移旧 JSON 清单**；对已有仓库先限定路径，别全仓格式化。
- `moon clean --registry-cache` 只清 HTTP 元数据缓存，不动 Git index、源码归档与凭据。
- 报"缺少某个 core 包"（E4037 / `core_package_not_imported`）时，不是加 `moon.mod` 依赖，而是加
  `moon.pkg` 的 `import`（prelude/builtin 例外）。
