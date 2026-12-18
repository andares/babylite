# 09 · Async 与 IO

> **检索词**：async / 异步 / 协程 / coroutine / `async fn` / `async test` / task group / 结构化并发 / 取消 cancel /
> `noraise` / `nocancel` / `with_timeout` / `sleep` / `core/async` / 进程 / 文件 IO
> **来源**：
> <https://docs.moonbitlang.com/en/latest/language/async-experimental.html> ·
> <https://docs.moonbitlang.com/en/latest/tutorial/cli-quickstart.html> ·
> <https://mooncakes.io/docs/moonbitlang/core/async/>

## 状态与导入

- 异步采用**协程**模型（类似 Kotlin），编译器支持 `async`，运行时是 `moonbitlang/core/async`（随工具链内置，
  无需 `moon add`）。
- 1.0 RC 时 `moonbitlang/core/async` **仍在实验期，API 可能调整**；用 `moon ide doc '@async'` 查当前签名。
- 用实验包会有警告；在导入包 `moon.pkg` 加：

```moonbit
import {
  "moonbitlang/core/async",
  "moonbitlang/core/async/stdio",     // 子包各自 import；默认别名是最后一段
}
options("allow-experimental-packages": true)
```

- 后端支持：**native 最完善**（IO/事件循环/进程/文件/socket/http 等）；JS 只支持非 IO 组合子
  （`js_async` 可接 JS Promise）；Wasm1 为实验支持（需要最新 `moonrun`）。
- 独立 `.mbtx` 脚本里用 async 最简单：顶部 `---` 导入 `"moonbitlang/core/async"`，
  `fn main` 会自动推断 async/raise 效果；`moonx` 跑 wasm，native IO 用
  `moon run --target native script.mbtx`。

## async 函数与入口

```moonbit
///|
async fn fetch_twice() -> String {
  @async.sleep(10)                 // 没有 await：直接调用，调用点会挂起等待
  "done"
}

///|
fn main {                          // 1.0 会从函数体推断 async / raise 效果
  println(fetch_twice())
}
```

- **没有 `await` 关键字**；async 函数直接普通调用。
- **async 函数默认带 `raise` 效果**：不要给它写 `raise`；需要保证不抛错时才写 `noraise`。
  反过来，`noraise` 的 async 函数不能调用会抛错/可取消的 API，除非本地处理。
- **`nocancel`** 是另一个效果：承诺函数不引入取消（可调用同步函数和其他 `nocancel` async 函数，
  不能调用可取消 async 函数）。`noraise + nocancel` 同时排除普通错误与取消。
- `async fn main` 也可以显式写（我们在 RC2 实测 `async fn main` 与 `fn main` 均可运行）；
  推荐只写 `fn main`，让编译器推断效果。
- 入口/测试要求：
  - 普通函数要调用 async 函数必须声明 `async fn`（否则 E4149 `cannot call async function in non-async function`）；
    只有 `fn main` 是特例，1.0 会从函数体推断 async/raise 效果；
  - 可执行包（`pkgtype(kind: "executable")`）必须有 `fn main` / `async fn main`；
  - 库包不要定义 `main`（E4069 Unexpected main function in the non-main package）；
  - 测试模式下 `async test "name" { … }` 自动并行执行（默认），需要 import `moonbitlang/core/async`。

```moonbit
///|
async test "sleep completes" {
  @async.sleep(1)
  inspect("done", content="done")
}
```

## 结构化并发：task group

```moonbit
///|
async fn run_both() -> Unit {
  @async.with_task_group(group => {
    group.spawn_bg(() => {
      @async.sleep(50)
      println("A")
    })
    group.spawn_bg(() => {
      @async.sleep(20)
      println("B")
    })
  })
}
```

- 新任务**只能在 task group 里**派生；task group 只能通过 `@async.with_task_group(f)` 创建。
- **契约**：`with_task_group` 返回时，组内所有任务都已终止；任一子任务失败（未设 `allow_failure=true`）
  会取消其他任务并把错误传出——不会产生孤儿任务。
- 常用：
  - `group.spawn_bg(async () -> Unit, no_wait?=false, allow_failure?=false)`：后台任务（不关心返回值）；
  - `group.spawn(async () -> X, ...) -> Task[X]`：可 `task.wait()` / `task.try_wait()` / `task.cancel()`；
  - `group.add_defer(async () -> Unit nocancel)`：注册组级清理（回调必须 `nocancel`）；
  - `group.return_immediately()`：提前返回（会等待/取消组内其余任务，按语义）。
- `no_wait=true` 的任务在 group 正常退出时会被取消（配合 `with_timeout` 等模式）。
- 闭包写法：`() => { ... }`（推荐，效果从上下文推断）或 `async fn() { ... }`；
  **不要写** `async () => ...`（解析错误）或 `fn() { ... }` 调用 async API（warning 27 deprecated_syntax）。

## 取消与清理

- 所有 async 操作（含 `with_task_group`）**默认可取消**；取消在原本阻塞点以信号形式抛出，
  **不是普通 `suberror`**，`catch` 抓不到；取消会穿过嵌套代码，但 `defer` / `errdefer` 仍会执行。
- `noraise` 不等于不可取消（`@async.sleep` 可被取消）；`nocancel` 才是承诺不取消。
- 清理块里的异步操作同样可能被取消；需要必须完成的异步清理时用 `@async.protect_from_cancel`。
- 只有确实要显式处理取消时用 `@async.handle_cancellation(…)`（取消时返回 `None`，不重置取消状态）。
- `defer` 用于任何退出路径的清理；`errdefer` 用于错误或**取消**时的清理（见 03 主题）。
  在 async 里用 catch-all 只做清理再重抛会触发 warning 98 `cancellable_defer` / 92 `fragile_catch_all`。

## 常用组合子

| API | 作用 |
| --- | --- |
| `@async.sleep(ms)` | 睡眠（可取消） |
| `@async.now()` | 当前时间（`Int64`） |
| `@async.with_timeout(ms, async () -> X)` | 超时则抛 `TimeoutError` 并取消子任务 |
| `@async.with_timeout_opt(ms, …)` | 超时返回 `None` |
| `@async.retry(method, max_retry?, fatal_error?, f)` | 自动重试（`RetryMethod` 控制退避） |
| `@async.all(ArrayView[async () -> X], max_concurrency?)` | 并发执行全部并收集 |
| `@async.any(tasks, max_concurrency?, allow_failure?)` | 任一完成即返回 |
| `@async.protect_from_cancel(f)` | 让清理完成（返回 `nocancel`） |
| `@async.handle_cancellation(f)` | 显式捕获取消，返回 `X?` |
| `@async.Mutex` / `@async.Timer` / `@async.Cond` / `@async.Queue` / `@async.Semaphore` | 同步原语 |

```moonbit
///|
async fn with_retry() -> Unit {
  @async.retry(
    @async.RetryMethod::FixedDelay(100),
    max_retry=3,
    () => {
      @async.sleep(100)
    },
  )
}
```

> `RetryMethod` 的构造子：`Immediate`、`FixedDelay(ms)`、
> `ExponentialDelay(initial~, factor~, maximum~)`；其它组合子签名用 `moon ide doc '@async'` 对照当前工具链。

## IO 子包

`moonbitlang/core/async` 还提供事件循环与 IO，按需 import 子包（默认别名取最后一段）：

| 子包 | 内容 |
| --- | --- |
| `async/fs` | 文件读写、目录遍历等 |
| `async/process` | `Cmd` / `spawn` / `run` / `spawn_orphan`；进程 IO（见 10 主题） |
| `async/stdio` | `stdin` / `stdout` / `stderr` 的异步读写 |
| `async/http` | HTTP/HTTPS 客户端（native 等） |
| `async/socket` / `async/tcp` / `async/websocket` | 网络（按当前包列表用 `moon ide doc ''` 查） |
| `async/js_async` | JS Promise 互操作（JS 后端） |

> IO 相关 API 在 JS 后端通常不可用（浏览器等环境无此能力）；以 `moon ide doc '@async/…'` 与实际目标后端为准。

## 常见坑

- **写 `await`**：不存在；async 函数直接调用。
- **给 async 函数加 `raise`**：默认已可抛错，不要写；需要不抛错才写 `noraise`。`noraise` 仍可能被取消。
- **库包定义 `fn main` / 可执行包不定义 `fn main`**：分别报 E4069 / E4067。
- **忘记 import `core/async`**：`async test` / `@async.*` 都不可用；测试里可在 `} for "test"` 导入。
- **共享状态并发**：async 测试默认并行；全局可变状态、固定端口、固定临时文件名要么隔离要么 `--no-parallelize`。
- **用普通 `catch` 抓取消**：抓不到；用 `defer`/`errdefer` 清理，`handle_cancellation` 才显式处理取消。
- **超时任务不传 `no_wait`**：`with_task_group` 会等待所有子任务；`with_timeout` 等模式用 `no_wait` 让超时后取消睡眠任务。
- **在 `.mbtx` 里跑 native IO**：`moonx` 固定跑 wasm；改用 `moon run --target native script.mbtx`。
- **`core/async` API 变动**：实验期，升级工具链后先跑 `moon ide doc '@async'` 核对签名。
