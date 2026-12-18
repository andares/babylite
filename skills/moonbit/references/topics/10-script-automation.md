# 10 · `.mbtx` 脚本与自动化

> **检索词**：脚本 / script mode / `.mbtx` / `moonx` / `moon run script.mbtx` / 自动化 / automation /
> 子进程 / `@process` / 参数 / 环境变量 / 退出码 / policy
> **来源**：
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/script-mode.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/moonx.html> ·
> <https://docs.moonbitlang.com/en/latest/language/async-experimental.html> ·
> <https://www.moonbitlang.cn/blog/moonbit-1-0-rc>

## 什么时候用 `.mbtx`

- **agent 自己写的自动化逻辑一律用 `.mbtx`**：遍历文件、解析 JSON、文本处理、调用 `moon`/`git` 子命令、
  条件分支、汇总报告——都用 MoonBit 写，不要把逻辑堆在 shell / Python / Node 脚本里。
  外层 shell 只做一件事：启动脚本或执行单条直接命令。
- `.mbtx` **不需要 `moon.mod` / `moon.pkg`**；导入写在文件首部 frontmatter 里。
- 快：比完整模块启动快，MoonBit 官方也针对 code-mode 场景优化了编译速度。

最小脚本：

```moonbit
///|
fn main {
  println("Hello from MoonBit script mode")
}
```

```bash
moonx hello.mbtx
# 或
moon run hello.mbtx
```

## 导入 frontmatter

在文件最顶部用 `---` 行包住 `import { … }`（4 个横线 `----` 当前也接受；以文档 `---` 为准）：

```moonbit
---
import {
  "moonbitlang/core/json",
  "moonbitlang/core/lexbuf",
  "moonbitlang/core/async",
  "moonbitlang/core/async/process",
  "moonbitlang/core/env",
}
---

///|
fn main {
  let args = @env.args()
  println(Repr(args))
}
```

- 语法与 `moon.pkg` 的 `import` 一致；**导入必须在 frontmatter 内**，写在正文里会报 E3001。
- 三方依赖可带版本：`"author/module@1.2.3/pkg"`（同模块的包版本必须一致；不写则用本地 registry 索引最新）。
- 标准库（如 `moonbitlang/core/async`）用工具链内置版本，不需要写版本号。
- `*` 可把包的所有定义并入作用域（仅 `.mbtx` 支持；别名写在 `*` 前）：

```moonbit
---
import {
  "moonbitlang/core/queue" @q *
}
---

///|
fn main {
  let q = Queue([1, 2, 3])
  println(q.length())
  let qualified = @q.Queue([4, 5])
  println(qualified.length())
}
```

> 显式 `@alias` 更清晰：`import { "moonbitlang/core/queue" @q }` → `@q.Queue`。避免名字冲突时优先显式。

## 运行方式与区别

| 命令 | 后端 | 用途 |
| --- | --- | --- |
| `moonx script.mbtx [args…]` | **固定 wasm**（线性内存） | 独立脚本、已发布的 Mooncakes 命令行工具（`moonx user/mod/pkg@1.2.3`）；无需 `moon install` |
| `moon run script.mbtx [args…]` | 默认 wasm，可 `--target` | 项目内/指定后端（比如 `--target native` 用 async IO/进程） |
| `moon run -` | 同 `moon run` | 从 stdin 读 `.mbtx` 源码 |
| `moon run -e '<src>'` | 默认 wasm | 单行/短代码；`-c` 是当前版本接受的别名 |
| `moon test script.mbtx` | 同 `moon test` | 只测该脚本（脚本仍须 `fn main`，但测试入口不执行 main） |

- **`moonx` 只跑 wasm 后端**；需要 native（文件/进程/网络等 `core/async` IO、C FFI）时用
  `moon run --target native script.mbtx`。
- `moonx` 里 `@env.args()` 的 `args[0]` 是生成的 wasm 路径（我们用 `moonx cmd.mbtx x y` 实测到
  `args = [ ".../single.wasm", "x", "y" ]`），脚本自己取用户参数用 `args[1:]`；`moon run` 下同理。
- 退出码：`@env.exit(code) -> T` 终止进程；或用 `fail(...)` 抛 `Failure` 让脚本以非零码退出。
  自动化脚本应在子命令失败时 `fail("… \{code}")`，不要默默继续。
- `moon run -e 'fn main { println("hi") }'` 与 `cat script.mbtx | moon run -` 适合一次性测试。

## 参数、环境与输入输出

```moonbit
---
import {
  "moonbitlang/core/env",
  "moonbitlang/core/string",
}
---

///|
fn main {
  let args = @env.args()
  let mut total = 0
  for arg in args[1:] {
    total += @string.parse_int(arg)
  }
  println(total)
  if @env.get_env_var("CI") is Some(_) {
    println("ci mode")
  }
  if total < 0 {
    @env.exit(1)
  }
}
```

- `@env.args() -> Array[String]`、`@env.get_env_var(name) -> String?`、`@env.get_env_vars()`、
  `@env.set_env_var` / `unset_env_var`、`@env.current_dir()`、`@env.exit(code)`。
- 字符串解析：`@string.parse_int` / `parse_double` 等（`moon ide doc '@string'` 查签名；注意可能 `raise`）。
- 标准输出：`println` 适合普通文本；与外部通信/写文件优先 `@stdio` / `@fs`（native）。
- JSON：`@json.parse(text) raise ParseError`、`json.stringify(indent=2)`；JSON 模式匹配见 11 主题。

## 调用外部命令（不要经过 shell）

用 `moonbitlang/core/async/process`，**把程序和参数分开传**，不解释 `|`、`$()`、`*` 等 shell 元字符：

```moonbit
---
import {
  "moonbitlang/core/async",
  "moonbitlang/core/async/process",
}
---

///|
fn main {
  @async.with_task_group(group => {
    let child = @process.spawn(
      group,
      "git",
      ["status", "--short"],
      stdout=Collect,          // 收集到 child.stdout（文本/二进制读取器）
    )
    let out = child.stdout.text.read_all()
    let code = child.wait()
    if code != 0 {
      fail("git status exited with code \{code}")
    }
    println(out)
  })
}
```

- `@process.spawn(group, program, args, …)` 在 task group 里起子进程，返回 `Process`（`stdout` / `stderr` /
  `stdin` / `wait()` / `cancel()`）；`@process.Cmd` 可组合（`Cmd::run` / `Cmd::spawn` / 管道 `|`）。
- `stdout=Collect` 才是收集模式；其它 `ProcessOutput` 构造子：`Inherit`、`Stdout`、`Stderr`、`Discard`、
  `ToFile(path)`、`AppendFile(path)`、`DuplicateStdout`、`Shared(...)`。
- `@process.run(program, args, …)` 是一次性等待并返回 `ProcessResult` 的便捷函数（`stdout_text()` /
  `stdout_binary()` 等）。
- 子进程参数里含空格/特殊字符也不需要转义或引号包裹，因为不经过 shell；这正是自动化推荐它的原因。
- 跨平台注意：`echo` 等命令在 Windows 不一定存在；需要可移植时优先用 MoonBit 本身做计算，或用明确路径/参数。

## 安全策略（`moonx --experimental-policy`）

`moonx` 可加载 JSON 策略，默认拒绝所有宿主能力，按 allowlist 授权：

```json
{
  "env": { "from_host": ["PATH", "HOME", "MOON_HOME"] },
  "process": {
    "allow": [
      {
        "program": "moon",
        "args_prefix": ["check", "--target", "all", "--output-json"]
      }
    ]
  }
}
```

```bash
moonx --experimental-policy policy.json filter_diagnostics.mbtx
```

- 用精确的 `program` + `args_prefix`（如上面的 `moon check …`）而不是 `process.spawn: true` 全放开；
  策略只授权子进程本身，不沙箱化子进程，不可信子进程还要宿主侧限制。
- 策略文件控制的是 `moonrun` 宿主 API（文件系统、环境变量、网络、进程），不影响脚本内纯计算。

## 解析子命令输出（agent 自动化样板）

把 `moon check --output-json` 的 JSON 行交给 `.mbtx` 过滤，而不是写 shell 管道：

```moonbit
---
import {
  "moonbitlang/core/async",
  "moonbitlang/core/async/process",
  "moonbitlang/core/json",
}
---

///|
fn main {
  @async.with_task_group(group => {
    let child = @process.spawn(
      group,
      "moon",
      ["check", "--target", "all", "--output-json"],
      stdout=Collect,
    )
    let seen : Map[String, Unit] = Map([])
    while child.stdout.text.read_line() is Some(line) {
      let parsed = try Ok(@json.parse(line)) catch { _ => Err(()) }
      match parsed {
        Ok({ "level": "warning", "path": String(path), .. }) => {
          if !seen.contains(path) {
            seen[path] = ()
            println(path)
          }
        }
        _ => ()
      }
    }
    let exit_code = child.wait()
    if exit_code != 0 {
      fail("moon check exited with code \{exit_code}")
    }
  })
}
```

- `@process.spawn` 默认 `stdout=Inherit` 之类，需要读行时显式 `stdout=Collect`；
  `child.stdout.text` 提供 `read_line()` / `read_all()` 等（`moon ide doc '@process'` 查当前 API）。
- 读流要边读边处理（或确保不会填满管道缓冲导致子进程阻塞）；`wait()` 放在读完流之后。
- 解析不确定形状的外部 JSON 时用 `try ... catch` 包住 `@json.parse`，再模式匹配
  （`{ "level": "warning", "path": String(path), .. }`）——类型不匹配进入 `_` 分支而不是崩溃。

## 常见坑

- **frontmatter 写错位置**：导入必须在文件最顶部 `---` 之间；正文里的 `import` 报 E3001。
- **`moonx` 需要 native 能力**：`moonx` 固定 wasm；底层文件/进程 IO 用 `moon run --target native script.mbtx`。
- **`args[0]` 不是脚本名**：`moonx` / `moon run` 下是产物路径；用户参数从 `args[1:]` 取。
- **用 shell 拼命令**：`@process.spawn` 把 program 与 args 分开传，不经过 shell；需要管道用
  `@process.Cmd` 组合或读取子进程输出后用 MoonBit 处理。
- **忘记 `wait()` 或失败检查**：子命令失败要 `fail` / 非零退出，否则上游 CI 会误判成功。
- **实验包警告**：在 `.mbtx` 里导入 `moonbitlang/core/async` 可能提示实验性；脚本模式直接运行即可，
  项目里则在 `moon.pkg` 加 `options("allow-experimental-packages": true)`。
- **`.mbtx` 不能跨文件 import**：脚本是单文件；公共逻辑抽到包或生成/拼接脚本，别用 `import "./x.mbtx"`。
- **脚本测试**：`moon test script.mbtx` 只测该脚本；包级 `moon test` 不会发现 `.mbtx` 里的测试。
