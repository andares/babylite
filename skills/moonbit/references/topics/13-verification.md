# 13 · 形式化验证（`moon prove`，实验性）

> **检索词**：形式化验证 / formal verification / prove / `moon prove` / 契约 / contract / `proof_require` /
> `proof_ensure` / `proof_assert` / `.mbtp` / 谓词 / predicate / 引理 / lemma / 循环不变量 / invariant /
> Why3 / Z3 / CVC5 / Alt-Ergo
> **来源**：
> <https://docs.moonbitlang.com/en/latest/language/verification.html> ·
> <https://www.moonbitlang.cn/blog/moonbit-1-0-rc>

> ⚠️ **状态**：实验性功能，语法与工具链仍在演进。本主题的示例句式来自官方文档（RC 时期），
> 本仓环境没有 Why3/Z3，**未在本机跑过 `moon prove`**；实际使用前先按安装版本核对并跑通一个最小例子。

## 它做什么

`moon prove` 让你写**可执行的 MoonBit 代码 + 逻辑侧的规格（契约/谓词/引理）**，把证明义务下推给
Why3，再由 SMT 求解器（Z3 / CVC5 / Alt-Ergo）验证：

- 前置条件成立时函数体安全执行；
- 每条返回路径都满足后置条件；
- `proof_assert` 成立；
- 循环不变量初始成立且保持；
- 支持终止度量的循环会检查递减；
- 边界检查等安全性质。

`moon check` 只做类型检查；`moon prove` 才尝试证明契约。

## 环境与启用

1. 安装 Why3（推荐通过 `opam`，推荐固定版本 **1.7.2**）与至少一个求解器（`z3` / `cvc5` / `alt-ergo`）。
2. 在需要验证的**每个包**的 `moon.pkg` 中启用：

```moonbit
// moon.pkg
proof_enabled = true
```

3. 模块根运行 `moon prove`（可传包路径，只证该包；其依赖被假设而非重证）。

> 启用后包内可同时有普通 `.mbt` 与证明逻辑 `.mbtp`；证明启用是包级的，多个包分别开启。

## 文件分层：`.mbt`（程序侧）与 `.mbtp`（逻辑侧）

- `.mbt`：可执行代码、契约、循环不变量、局部证明步骤。程序侧定义可被普通 MoonBit 调用。
- `.mbtp`：谓词、抽象模型、引理、表示不变量等逻辑侧定义；**不是运行时函数**，不能当普通代码调用。
- 两侧通过契约桥接；需要同一函数在两侧都可用时用 `#proof_pure`（见下）。
- 逻辑侧**不能**随便调用程序侧任意函数；程序侧也不在运行时调用逻辑侧。

## 契约语法

```moonbit
///|
// 程序侧函数 + 契约（where 块）
pub fn binary_search(
  xs : FixedArray[Int32],
  key : Int32,
) -> Int32? where {
  proof_require: sorted(xs),                       // 前置条件
  proof_ensure: result => binary_search_ok(xs, key, result),  // 后置条件（result 指返回值）
} {
  ...
}
```

- `proof_require:` 可多条；`proof_ensure:` 用 `result => 谓词(..., result)`。
- `.mbtp` 侧谓词是逻辑定义（可含全称量词 `∀`、`→`、逻辑比较等）：

```moonbit
// 逻辑侧：谓词与模型（.mbtp）
predicate in_bounds(xs : FixedArray[Int32], i : Int32) {
  (0 <= i) && (i < xs.length())
}

predicate sorted(xs : FixedArray[Int32]) {
  ∀ i : Int32, ∀ j : Int32,
    in_bounds(xs, i) && in_bounds(xs, j) && (i <= j) → xs[i] <= xs[j]
}

predicate binary_search_ok(
  xs : FixedArray[Int32],
  key : Int32,
  result : Option[Int32],
) {
  match result {
    None => ∀ i : Int32, in_bounds(xs, i) → xs[i] != key
    Some(result) => in_bounds(xs, result) && xs[result] == key
  }
}
```

- 可读性优先：谓词命名成语义名（`sorted`、`*_inv`、`*_post`、`model(...)`），不要写超长内联公式。

## 局部证明与循环

```moonbit
// 局部事实（在函数体中）
proof_assert ∀ idx : Int32, (0 <= idx) && (idx < h + 1) → xs[idx] < key

// 循环不变量：在循环尾部 where { ... }
for i = 0, j = xs.length(); i < j; {
  ...
} nobreak {
  None
} where {
  proof_invariant: 0 <= i,
  proof_invariant: i <= j,
  proof_invariant: j <= xs.length(),
  proof_invariant: ∀ idx : Int32, (0 <= idx) && (idx < i) → xs[idx] < key,
  proof_invariant: ∀ idx : Int32, (j <= idx) && (idx < xs.length()) → key < xs[idx],
  proof_yield: res => binary_search_ok(xs, key, res),   // break 出来的值满足
  proof_reasoning: (
    #| 循环维护候选窗口 `[i, j)`；i 之前的元素都 < key，j 之后都 > key。
    #| 每次取中点 h 分三种情况缩窗口。
  ),
}
```

| 注解 | 作用 |
| --- | --- |
| `proof_assert <公式>` | 在当前位置要求证明的中间事实 |
| `proof_invariant: <公式>` | 每次迭代边界都成立的不变量 |
| `proof_yield: v => <公式>` | `break` 产出的值满足的性质 |
| `proof_reasoning: "…"` / 多行串 | 给证明思路的结构化说明（不影响可执行语义） |

## 其它证明注解

| 属性/注解 | 作用 / 限制 |
| --- | --- |
| `#proof_pure` | 标记无副作用函数，让同一个定义同时供程序侧与逻辑侧使用；目前限普通顶层函数/方法，不支持契约、直接/相互递归 |
| `proof_decrease: <测度>` | 给递归定义提供终止度量 |
| `proof_axiomatized` | 把函数契约或引理声明为**受信假设**而非证明；进入信任面，慎用 |
| `#proof_external(module, symbol)` | 把抽象 MoonBit 类型映射到 Why3 理论类型（如 `set.Fset.fset`） |
| `#proof_import(module)` | 为 Why3 模块里的操作声明证明侧 stub（参数顺序须与 Why3 符号一致） |

`#proof_external` / `#proof_import` 只影响验证 lowering，不是运行时 FFI；它们的签名映射是受信边界。

## 信任模型与限制（写规格前先知道）

- **整数按数学整数建模**：当前不证明机器整数溢出。程序在证明模型里正确，仍要在执行层处理范围/溢出。
- `proof_axiomatized` 的项、`#proof_external` / `#proof_import` 的映射是**受信假设**，不在系统内证明。
- 推荐**函数式证明风格 + 基于模型的规格**；可变状态/原地 `FixedArray` 更新支持有限：
  可变状态应保持局部；`FixedArray` 的逃逸使用目前不支持。
- 逻辑侧与程序侧分开；不要用逻辑侧定义做运行时依赖。
- 当前 `moon prove` 只证明启用包；依赖假设不重证。
- 实验性：语法、Why3 集成、证明体验都可能变；遇到前端 lowering 限制或超时，先缩小例子/补充中间
  `proof_assert` 或拆引理。

## 推荐的规格风格

1. 先写小的算法证明（如二分查找），再上数据结构/协议。
2. 数据结构用**模型式验证**：`model(x)` 抽象模型 → `*_inv(x)` 表示不变量 → 每个操作按模型写后置条件。
3. 谓词命名清晰、稳定（`*_inv`、`*_post`）；少写巨大内联公式，多用小引理。
4. 在构造步骤、分支合并、循环更新后补 `proof_assert`，帮求解器连接实现与规格。
5. 递归 helper 想清楚 `#proof_pure` 与 `proof_decrease`，否则证明难维护。
6. 证明通过只是规格下的保证；补普通 example/property 测试验证规格写对了、运行行为没跑偏。

## 相关资源

- 官方验证文档：<https://docs.moonbitlang.com/en/latest/language/verification.html>
- 更多已验证程序与证明库：<https://github.com/moonbit-community/verified>
- 1.0 RC 博客示例（`moon prove` 的动机与价值）：<https://www.moonbitlang.cn/blog/moonbit-1-0-rc>
