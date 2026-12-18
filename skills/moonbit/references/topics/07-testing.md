# 07 · 测试、文档与基准

> **检索词**：测试 / test / `moon test` / 快照 / snapshot / `inspect` / `debug_inspect` / `json_inspect` /
> `--update` / 黑盒 / 白盒 / `_test.mbt` / `_wbtest.mbt` / property / quickcheck / doc test / `mbt check` /
> `.mbt.md` / bench / coverage
> **来源**：
> <https://docs.moonbitlang.com/en/latest/language/tests.html> ·
> <https://docs.moonbitlang.com/en/latest/language/docs.html> ·
> <https://docs.moonbitlang.com/en/latest/language/benchmarks.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/moon/coverage.html>

## 测试块

```moonbit
///|
test "test_name" {
  assert_eq(1 + 1, 2)
  assert_true([1, 2, 3].length() == 3)
}

///|
test "panic_test" {
  let _ : Int32 = Option::None.unwrap()   // 名字以 "panic" 开头：期望 panic 才通过
}

///|
test {                                     // 名字可省略
  inspect("ok", content="ok")
}
```

- `test` 块本质是 `() -> Unit raise Error` 函数；`assert_eq` / `assert_true` / `assert_false` 来自标准库。
- 需要行号/快照记录等能力时，给测试块加 `@test.Test` 参数（需在 `moon.pkg` 加
  `import { "moonbitlang/core/test" }` 或 `} for "test"`）：

```moonbit
///|
test "with test object" (t : @test.Test) {
  t.write("hello ")
  t.writeln("world")
  t.snapshot(filename="out.txt")          // 写入包目录下 __snapshot__/out.txt
}
```

- **测试的当前工作目录是模块根**（不是包目录）；相对路径按模块根解析。
- 测试并行执行；共享端口/文件/环境变量的测试用 `options("max-concurrent-tests": 2)` 或
  `--no-parallelize` 限制。
- 被 `#skip` / `#skip("reason")` 标记的测试默认按 skipped 计数（仍类型检查）；`--include-skipped` 强制跑。

## 黑盒测试与白盒测试

| 文件 | 能访问什么 | 依赖配置 | 调用方式 |
| --- | --- | --- | --- |
| `<pkg>_test.mbt` | 只有 public 成员（黑盒） | `import { … } for "test"`（自动包含被测包） | **必须写 `@pkg.fn`**，否则 warning 25 `test_unqualified_package` |
| `<pkg>_wbtest.mbt` | 同包私有成员（白盒） | `import { … } for "wbtest"` | 直接 `fn(...)` |
| 内联 `test { }` | 所在文件所在包（白盒） | — | 直接调用 |
| `///` 文档测试 / `.mbt.md` | 黑盒 | 同上 | `@pkg.fn` |

- 默认写黑盒测试验证公开 API；只有私有实现需要验证时才写白盒。
- 测试相关 import 写在 `moon.pkg` 的 `import { … } for "test"` / `for "wbtest"`，
  例如 `quickcheck`、`bench`、`core/test`。
- 生成的 `.mbti` 只含 public API；黑盒测试能看到的就是用户能看到的。

## 快照测试（推荐默认）

三种快照，均由 `moon test --update` / `-u` 自动重写 `content=`：

```moonbit
///|
#derive(Debug, ToJson)
pub(all) struct Point {
  x : Int32
  y : Int32
}

///|
test "snapshots" {
  let p = Point::{ x: 1, y: 2 }
  inspect(p.x, content="1")                    // 需要 Show；简单值/字符串
  debug_inspect(p, content=(                    // 需要 Debug；结构化调试首选
    #|{ x: 1, y: 2 }
  ))
  json_inspect(p, content={ "x": 1, "y": 2 })  // 需要 ToJson；复杂嵌套更可读
}
```

| 函数 | 约束 | 用途 |
| --- | --- | --- |
| `inspect(value, content="…")` | `Show` | 简单值（字符串/数字/手工 `Show`）；别用来打印数组/结构体（会触发 Show 弃用警告 20） |
| `debug_inspect(value, content="…")` | `Debug` | **自有数据类型的默认**；先 `#derive(Debug)`，并（若要点调）`extend T with Debug::{to_repr}` |
| `json_inspect(value, content=…)` | `ToJson` | 深层嵌套结构；`#derive(ToJson)` 或手写 `ToJson` 只保留关键字段 |
| `@test.T::snapshot(filename="…")` | 任意输出 | `t.write` / `t.writeln` 写内容，落盘到 `__snapshot__/<filename>`（在包目录） |

工作流：

```bash
moon test <path>              # 先看现状；缺 content 会失败并提示
moon test <path> --update     # 自动填/改 content= 与快照文件
git diff <path>               # review 变化是否预期
moon test <path>              # 再跑一遍确认
```

> 只更新**有意改变**的快照；`--update` 不是“让它过”的按钮。快照文件与 `content=` 都在 diff 里可见。

## 属性测试（QuickCheck）

在普通 `test` 块里用 `@quickcheck`（需 `import { "moonbitlang/core/quickcheck" } for "test"`）：

```moonbit
///|
test "add zero is identity" {
  @quickcheck.check(
    fn(x : Int32) -> Bool {
      x + 0 == x
    },
    count=100,
    seed=42,
  )
}
```

- 输入类型须实现 `Arbitrary`（生成）、`Shrink`（缩小反例）、`Debug`（展示）；常见内置类型已提供；
  自定义类型用 `#derive(Arbitrary, Shrink, Debug)`（同样需要 quickcheck import）。
- `check` 返回 `Bool` 或 raising；返回 `false` / 抛错即失败。`report` 返回结果而不失败，适合把
  反例记录到快照里演示。
- 属性要确定且不改输入；一旦发现反例，把它固化成普通 example test（回归测试），保留属性测试继续
  探索其它输入。生成的用例与 shrink 结果可能随版本变化；复现要固定 seed、settings、版本。
- `Int32` 生成值包含接近边界的值；`x + 1 > x` 在 `Int32` 不成立（2147483647 + 1 回绕）。

## 文档测试与 `.mbt.md`

### `///` 文档注释里的文档测试

````moonbit
///|
/// 把数组元素求和。
///
/// # Example
/// ```mbt check
/// test {
///   inspect(@mylib.sum([1, 2, 3]), content="6")
/// }
/// ```
pub fn sum(xs : Array[Int32]) -> Int32 {
  xs.fold(init=0, (a, b) => a + b)
}
````

- `mbt check` 代码块由 `moon check` 类型检查、由 `moon test` 执行；**文档测试是黑盒**，要写 `@pkg.fn`。
- `mbt`（无 check）只编译不创建测试入口；要断言就在块里写 `test { … }` / `async test`。
- 不想被检查的示例用其它语言标签（如 `c`）或 `mbt nocheck`。
- 文档测试不继承被文档函数的 `#cfg`；需要后端限制时把 `#cfg` 写在测试块上。

### 可执行 Markdown（`.mbt.md`）

`README.mbt.md` 等文件既是文档也是测试，代码围栏语言决定行为：

| 围栏 | 行为 |
| --- | --- |
| `mbt` | 编译，但不创建 test 入口 |
| `mbt check` | 编译并作为文档测试运行（里面写 `test { … }` / `async test`） |
| `mbt nocheck` | 只展示，不编译/不测试 |
| `moonbit` | 普通文档代码块，不编译 |

- 项目内：`moon check` / `moon test` 会覆盖包内 `.mbt.md`；单独文件可直接
  `moon check README.mbt.md`、`moon test README.mbt.md`。
- 独立 `.mbt.md` 可用 frontmatter 声明导入与后端：

```markdown
---
moonbit:
  import:
    - path: moonbitlang/core/ref
      alias: ref
  backend: native
---

```mbt check
test {
  let cell = @ref.Ref::{ val: 41 }
  inspect(cell.val + 1, content="42")
}
```
```

- 新项目模板里 `README.md` 是指向 `README.mbt.md` 的软链；Windows 上建软链可能需要管理员/开发者模式。
- 文档测试和 `.mbt check` 里**不要用未限定的同包函数**（`test_unqualified_package` 警告）——写 `@pkg.fn`。

## 基准测试

```moonbit
///|
test "bench sum" (b : @bench.T) {        // 需 import "moonbitlang/core/bench"
  b.bench(
    fn() {
      let _ = b.keep(sum([1, 2, 3, 4, 5]))
    },
    name="sum",
  )
}
```

- 跑法：`moon bench`（支持 `-p <pkg>` / `-f <file>` / `-i <idx>` / `--release`）。
- `@bench.T::bench(f, name?=..., count?=...)` 自动增加迭代直到计时稳定；`b.keep(x)` 防止纯计算被优化掉。
- 批量对比用 `name`；要原始统计用 `@bench.single_bench`（`Summary` 可能序列化为 JSON）。

## 覆盖率

```bash
moon test --enable-coverage               # 插桩跑测试
moon coverage analyze                     # 重新带插桩跑并分析
moon coverage report -f summary           # 每文件 覆盖/总数
moon coverage report -f html              # _coverage/index.html
moon coverage report -f cobertura -o cov.xml
moon coverage report -f coveralls -o coveralls.json
moon coverage clean
```

- 覆盖率基于**分支**（branch coverage）；`#coverage.skip` 跳过整个函数的插桩；弃用函数默认不计。
- `moon coverage analyze > uncovered.log` 可当未覆盖清单交接。

## 测试命令与参数

```bash
moon test                          # 全模块
moon test src/foo                  # 指定包目录
moon test src/foo/foo_test.mbt     # 指定文件
moon test script.mbtx              # 只测该 .mbtx（脚本须定义 fn main；不执行 main）
moon test --filter 'Float::*'      # 按测试名 glob 过滤（* 与 ?）
moon test -p foo                   # 指定包
moon test -i 0                     # 只跑单文件第 0 个测试（或 0-2 范围）
moon test --doc-index 0            # 只跑单文件第 0 个 doc test
moon test --outline                # 列出会跑哪些测试后退出
moon test -v                       # 显示测试名
moon test --no-parallelize         # 串行执行测试可执行文件
moon test --deny-warn              # 警告当错误（CI）
moon test --target native          # 指定后端（native JS 差异时）
moon test --test-failure-json      # 失败信息 JSON
```

## 常见坑

- **黑盒测试未加 `@pkg.`**：warning 25；公开 API 测试写 `@pkg.fn`。
- **`@test` 没 import**：用 `(t : @test.Test)` / `@test.assert_eq` 时要在 `moon.pkg` 加
  `"moonbitlang/core/test"`（prelude 里的 `inspect`/`debug_inspect`/`json_inspect` 不需要）。
- **用 `inspect` 打印结构体/数组**：触发 Show 弃用警告且输出不稳定；用 `debug_inspect` + `#derive(Debug)`。
- **`#derive(Show)` 做调试**：已弃用（warning 27）。
- **快照测试失败直接 `--update`**：先看 diff 确认变化是预期的；`--update` 只更新内容，不判断正确性。
- **测试相对路径**：基于模块根，不是测试文件所在目录。
- **属性测试没 import quickcheck**：`#derive(Arbitrary)` / `@quickcheck` 都会报 E4037。
- **benchmark 的纯函数被优化掉**：用 `b.keep(result)`；`@bench.single_bench` 没有独立 `keep`。
- **doc test 里用私有函数**：文档测试是黑盒，只能访问 public。
