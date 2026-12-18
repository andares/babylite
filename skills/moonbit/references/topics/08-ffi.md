# 08 · FFI 与后端导出

> **检索词**：FFI / extern / 外部函数 / `#external` / C 绑定 / JS 互操作 / wasm 导入 / `FuncRef` / 回调 /
> `#export_name` / `foreign_library` / native-stub / `#borrow` / `#owned` / 引用计数
> **来源**：
> <https://docs.moonbitlang.com/en/latest/language/ffi.html> ·
> <https://docs.moonbitlang.com/en/latest/language/attributes.html> ·
> <https://docs.moonbitlang.com/en/latest/toolchain/wasm/index.html>

## 后端

| 后端 | 产物 / 说明 |
| --- | --- |
| `wasm` | 线性内存 WebAssembly（含 bulk-memory / multi-value / reference-types）；可执行包由宿主调 `_start`（跑 `init` + `main`） |
| `wasm-gc` | 带 GC 的 Wasm（struct/array 引用类型，默认不用线性内存；JS string builtins） |
| `js` | 生成 JS（CommonJS / ES Module / IIFE，由 `options(link: { "js": { format: ... } })` 选择） |
| `native` | 走 C 或新 native 后端，工具链自动编译链接；`moon build --target native` 默认产出可执行，`foreign_library` 产静态库 `.a`/`.lib` |
| `llvm` | **实验性、仅 nightly**，不支持 FFI；`--target all` 不含 llvm |

- 纯 Wasm 后端里 `println` 依赖宿主 `spectest.print_char`；要可移植就别在最终 Wasm 产物里依赖
  `println` 或 `env` 包；可用 `wasm-merge` 之类工具合并。
- native 调试/发布可能走不同编译器后端（`MOONBIT_NEW_NATIVE=0/1` 可强制）；以 `moon build --help` 为准。

## 声明外部类型与函数

### 外部类型

```moonbit
///|
#external
type Ptr                        // 不透明外部类型；属性写在 type 之前
// wasm / wasm-gc: externref；js: any；native: void*
```

### 导入外部函数

```moonbit
// JS：模块名 + 函数名 → Math.cos / 也行内联 JS lambda
fn cos(d : Double) -> Double = "Math" "cos"

extern "js" fn js_add(a : Int32, b : Int32) -> Int32 =
  #|(a, b) => a + b

// C：按符号名导入（链接时解析）
extern "C" fn put_char(ch : UInt32) -> Unit = "my_put_char"

// Wasm / Wasm GC：宿主模块函数或内联 wasm
fn host_cos(d : Double) -> Double = "env" "cos"

extern "wasm" fn wasm_identity(d : Double) -> Double =
  #|(func (param f64) (result f64))
```

- 声明的签名必须与真实外部函数一致；**无返回值写 `-> Unit`**（对应 C `void` / Wasm 无结果）。
- **不支持多态外部函数**（泛型 extern 不行）。
- 内联 `extern "wasm"` 不要写函数名；`extern "js"` 写 JS lambda（`#|...` 多行串）。

### ABI 类型映射（摘要）

| MoonBit | Wasm | Wasm GC | JS | C (native) |
| --- | --- | --- | --- | --- |
| `Bool` | `i32` | `i32` | `boolean` | `int32_t`（**不是 C `bool`**） |
| `Int32` / `UInt32` | `i32` | `i32` | `number` | `int32_t` / `uint32_t` |
| `Int64` / `UInt64` | `i64` | `i64` | `number` | `int64_t` / `uint64_t` |
| `Float` / `Double` | `f32`/`f64` | `f32`/`f64` | `number` | `float` / `double` |
| 常量 `enum` | `i32` | `i32` | `number` | `int32_t` |
| `#external type T` | `externref` | `externref` | `any` | `void*` |
| `String` | — | `externref`（启用 JS string builtin 时） | `string` | 无稳定 ABI（用 `Bytes`/`moonbit_string_t`） |
| `FixedArray[Byte]` / `Bytes` | — | — | `Uint8Array` | `uint8_t*` |
| `FixedArray[T]` | — | — | `T[]`（数组边界请用 `FixedArray`，`Array` 表示不稳定） | `T*` |
| `Ref[T]` | — | — | — | `T*`（如 `Ref[Int32]` → `int32_t*`） |
| `FuncRef[T]` | `funcref` | `funcref` | `Function` | 函数指针 |

未列出的类型**没有稳定 ABI**，不要跨 FFI 依赖其内存布局（带载荷的 struct/enum 布局不稳定）。

### 常量 enum 的整数值

```moonbit
///|
pub enum Flags {
  None = 0
  Read
  Write
  Ten = 10
}
```

常量 enum（所有构造子无载荷）在全部后端都编译为整数；未指定的值 = 前一个 + 1（首个为 0）。
适合绑定 C 的flags/枚举。

### 回调与 `FuncRef`

```moonbit
extern "C" fn register_callback_ffi(
  call_closure : FuncRef[(() -> Unit) -> Unit],
  closure : () -> Unit,
) -> Unit = "register_callback"

fn register_callback(callback : () -> Unit) -> Unit {
  register_callback_ffi(fn(f) { f() }, callback)
}
```

- `FuncRef[T]` 表示**无捕获**闭包（closed function）；捕获局部变量会类型错误（E4151）。
- 需要把带状态的 MoonBit 闭包传给 C：把 `(FuncRef, state)` 分开传，C 侧自己保管 state 再调。
- Wasm 后端的闭包回调依赖导入 `moonbit:ffi.make_closure(funcref, closure)`，宿主需提供
  `funcref.bind(null, closure)` 的绑定；JS 后端原生支持闭包。

## 导出函数（给外部宿主调用）

```moonbit
// moon.pkg
pkgtype(kind: "foreign_library")
```

```moonbit
///|
#export_name("add")
pub fn add_one(value : Int32) -> Int32 {
  value + 1
}
```

- `#export_name` 用于 `foreign_library` 包里的**public 非泛型函数**，不能用于方法、可选参数函数、
  无体声明；名字在包内唯一。native 要求合法 C 符号，Wasm 导出名可为任意 UTF-8。
- 需要按后端不同名/不同集合时用：
  ```moonbit
  options(
    link: {
      "wasm": { exports: [ "add", "fib:test" ] },
      "js": { format: "esm" },
    },
  )
  ```
- 导出声明只作用于产出该产物的包；依赖包里的导出不会自动进入下游包里，需要在下游写 wrapper 再导出。
- **native 静态库**：`moon build --target native --release` 产出 `.a`（Windows `.lib`）；
  宿主调用前必须先 `moonbit_init()`；编译示例：

```bash
cc -I "$MOON_HOME/include" host.c path/to/lib.a -lm -o host
```

## C stub 与链接选项

```moonbit
// moon.pkg
options(
  "native-stub": [ "stub.c", "helpers.c" ],     // 随包编译的 C 包装函数
  link: {
    "native": {
      "cc-link-flags": "-lfoo",                 // 传给链接器
    },
  },
)
```

- C 头文件在 `$MOON_HOME/include/moonbit.h`（`#include "moonbit.h"`），包含类型定义、`moonbit_decref` /
  `moonbit_incref`、`moonbit_make_external_object` 等。
- 需要链接系统库时把 `-l<lib>` 写进 native `cc-link-flags`；`cc` / `cc-flags` 也可配置编译器与编译选项。

## 生命周期与所有权

- MoonBit 有 GC；Wasm 线性内存与 C 后端使用编译器优化的**引用计数**，Wasm GC / JS 复用宿主 GC。
- **外部资源释放**（C 后端）：`moonbit_make_external_object(finalize, payload_size)` 创建带 finalizer
  的对象；finalize 只释放 payload 里的资源，**不要**自己释放对象本身。MoonBit 侧用抽象类型
  `type T` 绑定返回值，避免被当普通数据忽略。
- **传递 MoonBit 对象到 C**：默认是 **owned** 调用约定——callee 负责 `moonbit_decref` 参数；
  存进数据结构或再次传给 MoonBit 函数前要 `moonbit_incref`；读字段/返回/传其他 C 函数不操作。
- 只读参数用 `#borrow(...)`：

```moonbit
#borrow(filename)
extern "C" fn open_ffi(filename : Bytes, flags : Int32) -> Int32 = "open"
```

  规则：borrow 参数在 callee 里不 `decref`；存进结构/传给 MoonBit 函数/返回都要 `incref`。
- `#owned(params..)` 显式声明 owned（如把闭包所有权交给 C）；默认语义正从 owned 迁移到 borrow。
- 需要保持含义时优先用 `#borrow`，避免手写 stub 做 decref。

## 常见坑

- **`Bool` 在 C 是 `int32_t`**，不是 C99 `_Bool`（1 字节）——直接连 C 的 bool 参数要写 stub。
- **返回 `Unit` 对应 C `void`**；签名写错会静默破坏 ABI。
- **JS 数组边界用 `FixedArray[T]`**：可增长的 `Array[T]` 表示不是稳定 FFI 契约；`FixedArray[Byte]`
  是 `Uint8Array`，其它 `FixedArray[T]` 是 `Array`，只依赖两者共有 API（别用 `push`/`pop`）。
- **`#external type` 不做引用计数**；带资源的指针要在 C 侧用 `moonbit_make_external_object` 配 finalizer，
  MoonBit 侧用抽象类型而不是 `#external`。
- **带载荷的 struct/enum 布局不稳定**，不要跨语言按字段偏移读写。
- **`moonbit.h` 与运行时初始化**：native 宿主调用导出函数前必须 `moonbit_init()`；debug 静态库可能还要
  额外 backtrace 依赖，发给外部宿主用 release 产物。
- **Wasm 可移植性**：`println` 依赖 `spectest.print_char`，`env` 包依赖 MoonBit 运行时宿主函数。
- 本主题只覆盖语言层 FFI；C 绑定完整工作流可参考官方 `moonbitlang/skills` 的 `moonbit-c-binding`
  （外部仓库），但具体语法以本机 `moon version --all` 与官方 docs 为准。
