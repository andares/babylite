# 06 · 错误处理（checked errors）

> **检索词**：错误 / error / 异常 / exception / `raise` / `suberror` / `Error` / `Failure` / `fail` / `try` / `catch` /
> `noraise` / `try!` / `raise?` / `Result` / 错误多态
> **来源**：
> <https://docs.moonbitlang.com/en/latest/language/error-handling.html> ·
> <https://docs.moonbitlang.com/en/latest/language/fundamentals.html>

## 核心模型

MoonBit 用的是**检查到的错误（checked error）**，不是未检查异常：

- 所有错误值都是内置 `Error` 的子类型；`Error` 本身不能直接构造，要先定义具体错误类型（`suberror`）。
- 可抛错的函数在**签名里**写 `raise`（或 `raise MyError`），调用方传播时**直接普通调用**即可，
  不需要 `try` / `!` / `?`（这些旧语法已移除/弃用）。
- `raise` 省略错误类型等价于 `raise Error`（任意错误）。
- 错误是一种**效果（effect）**，和 `async` / `noraise` / `nocancel` 并列；编译器会跟踪。
- **没有** `try?`、`expr?`、`fn!()`；`try!` 不是传播，而是“出错就中止（panic）”。

## 定义错误类型

```moonbit
///|
suberror ValueError {                    // 多个构造子（和 enum 一样）
  ValueError(String)
  EmptyInput
}

///|
suberror E2                              // 单构造子、无载荷
// 等价于 suberror E2 { E2 }

///|
#derive(Debug, Eq)
pub(all) suberror ParseError {
  InvalidChar(pos~ : Position, Char)     // 构造子字段可用标签（label~ : T）
  InvalidEof(pos~ : Position)
  InvalidNumber(pos~ : Position, String)
}
```

- 构造子大写开头；标签字段声明用 `label~ : Type`，调用与模式匹配用 `label=value` 或 `label~` 简写。
- 错误类型可自动提升为 `Error`（`let e : Error = ValueError("x")`），也可用模式匹配收回具体类型。
- `Failure` 是内置错误类型；**优先用 `fail(msg)`**：它自动带上调用处 `SourceLoc` 并构造 `Failure`。

## 抛出与传播

```moonbit
///|
pub fn div(a : Int32, b : Int32) -> Int32 raise DivError {
  if b == 0 {
    raise DivError("division by zero")     // 也常写 raise DivError::DivError("...")
  }
  a / b
}

///|
// 只传播：直接调用，不需要任何标记
pub fn use_div(a : Int32, b : Int32) -> Int32 raise DivError {
  let x = div(a, b)
  x * 2
}

///|
// 不抛错必须显式 noraise
pub fn add(a : Int32, b : Int32) -> Int32 noraise {
  a + b
}
```

| 签名写法 | 含义 |
| --- | --- |
| `-> T raise MyError` | 可能抛 `MyError` |
| `-> T raise` | 可能抛任意 `Error`（等价 `raise Error`） |
| `-> T noraise` | 保证不抛错（调用可抛错 API 会编译错误，除非本地 catch 掉） |
| `fn[T : Error] f(...) -> T raise E` | 泛型错误（错误类型作类型参数） |
| `f : (T) -> U raise?` / `-> U raise?` | **错误多态**：是否抛错由传入的实参决定；`raise?` 表示“可选效果” |

错误多态例子（高阶函数保留/消除错误能力）：

```moonbit
///|
fn[T] map_poly(array : Array[T], f : (T) -> T raise?) -> Array[T] raise? {
  let mut res = []
  for x in array {
    res.push(f(x))
  }
  res
}

fn[T] map_noraise(array : Array[T], f : (T) -> T noraise) -> Array[T] noraise {
  map_poly(array, f)
}
```

## 处理错误

### `try … catch … noraise`

```moonbit
try div(42, 0) catch {
  DivError(s) => println(s)
  _ => println("other error")
} noraise {
  v => println(v)                  // 无错误时执行；不需要时可省略 noraise 块
}
```

- `catch` 里按 `Error` 值模式匹配；**最终必须 `_`**（`Error` 可包含多种 suberror）。
- 只匹配某一种 suberror 的全部构造子：`DivError::_ as e`，但仍然要跟 `_` 分支。
- `try` 主体是简单表达式时可省略大括号甚至 `try`：

```moonbit
let a = div(42, 0) catch { _ => 0 }          // catch 表达式直接产出值
println(div(42, 0)) catch { _ => println("Error") }
```

- `try` 块里可能抛多种错误时，编译器用 `Error` 作公共类型；handler 用 `_ => …` 或 `e => raise e` 重新抛出。

### 转成 `Result`

```moonbit
let res : Result[Int32, DivError] = Ok(div(6, 0) * div(6, 3)) catch {
  error => Err(error)
}
match res {
  Ok(v) => println(v)
  Err(DivError(message)) => println(message)
}
```

> ⚠️ 仅当“成功/失败要作为普通数据流动”时才让 API 返回 `Result[T, E]`（其中 `E` 是错误类型）；
> 可失败函数优先 `-> T raise E`，否则触发 warning 78 `result_error_return`。

### 调用 `Result` API

`Result::unwrap()` 出错会 panic；`unwrap_or(0)` / `unwrap_or_else(...)` / `map` / `map_err` /
`to_option` 按需用；`Result::unwrap_or_error()` 把 `Err(e)` 转回 `raise e`（需 `E : Error`）。

### 遇错中止：`try!` 与 `fail`

```moonbit
fn must_parse(s : String) -> Int32 {
  let x = try! @string.parse_int(s)       // 抛错就中止（panics），签名无 raise
  x + 1
}
```

- `try! expr` 把可抛错调用变成“中止”。它**不传播**错误；只想传播就别写 `try!`。
- `fail("message")` 构造 `Failure` 并中止当前路径；返回类型由上下文推断（泛型 `T raise Failure`）。
- 测试里期望 panic：测试名以 `"panic"` 开头（见 07 主题）。

## 匹配 `Error`

```moonbit
fn is_div_error(err : Error) -> Bool {
  match err {
    DivError::_ as _e => true          // 匹配该 suberror 的任意构造子，并收窄类型
    _ => false
  }
}

fn handle(err : Error) -> Unit {
  match err {
    ValueError::ValueError(msg) => println(msg)
    ValueError::EmptyInput => println("empty")
    Failure(msg) => println(msg)
    _ => println("other")
  }
}
```

- `#non_exhaustive` suberror 在 `Error` 上匹配时用 `Type::_` 覆盖未来构造子；
  **不要**用 `Type::..`（那是匹配具体非穷尽类型用的）。
- 自定义错误转回具体类型：`guard! e is CustomError(m)` 或 `match e { CustomError(m) => … _ => … }`。

## 常见坑与迁移

| 症状 | 正确做法 |
| --- | --- |
| `f!()` / `f()?` 解析失败（E3002） | 1.0 RC 已移除；传播直接 `f()`；需要中止用 `try! f()` |
| `try? f()` 解析失败并提示 removed | 改为 `try Ok(f()) catch { e => Err(e) }`；不关心错误值改为 `try Some(f()) catch { _ => None }` |
| `Result[T, E]`（E 是错误类型）警告 78 | API 改 `T raise E`；只有要把结果当数据保存/传递时才返回 `Result` |
| `raise` 函数里写了 `try f()` 才能传播 | 不需要；直接 `f()`。`try … catch` 只在要就地处理时用 |
| `catch` 没有 `_` 分支 | `Error` 是开放类型，必须兜底；或精确匹配后 `e => raise e` |
| `errdefer` 没触发（warning 91） | body 不可能抛错；删掉 `errdefer`，或检查是否该用 `defer` |
| catch-all 只做清理再抛（warning 92） | 改用 `defer` / `errdefer` |
| 在 `fail()` 后类型推断报 `unresolved_type_variable` | 给表达式/变量补类型注解（`fail` 返回泛型 `T`） |
| async 函数里写了 `raise` | async 函数默认带 raise 效果，不要写 `raise`；要保证不抛才写 `noraise`（见 09 主题） |

## 来源与进一步阅读

- 错误处理完整文档：<https://docs.moonbitlang.com/en/latest/language/error-handling.html>
- 错误码解释：`moon explain --diagnostic <code|name>` 或
  `https://docs.moonbitlang.com/en/latest/language/error_codes/E####.html`
- 相关主题：测试里的错误断言见 `references/topics/07-testing.md`；async 取消与清理见
  `references/topics/09-async.md`。
