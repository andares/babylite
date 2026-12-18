# 本 skill 的内容来源与维护方式

## 这是什么

`moonbit` 是 **MoonBit 开发的自撰蒸馏速查**，面向“读/写/重构/自动化 MoonBit 项目”的 agent：

- `SKILL.md`：入口——铁律、检索协议、高频陷阱表、开发闭环命令。
- `references/INDEX.md`：第 1 跳索引——按任务/症状/触发词（中/英）定位主题与关键命令/事实。
- `references/topics/01-*.md` … `13-*.md`：第 2 跳主题——规则表、最小示例、坑、来源 URL。
- 不做完整签名表：精确 API 以本机工具链 `moon ide doc` 与项目的 `pkg.generated.mbti` 为准。

## 版本基线与时效

- 校准日期：**2026-12-18**。
- 工具链基线：**MoonBit 1.0 RC2** —— `moon 0.1.20261207` / `moonc v1.0.0-rc2+ca74ebe6d`。
- 1.0 RC 发布于 2026-11-26；1.0 正式版计划 **2027-02-18**。届时核心库稳定版同步推出；
  当前 `moonbitlang/core/async` 与 `moonbitlang/core/archive` 仍可能有小幅 API 调整，其余 core 包已稳定。
- 版本漂移检查：在任何 MoonBit 项目里跑 `moon version --all`；与上述基线不一致时，优先相信本机工具链，
  再用官方文档复核本 skill 里的具体说法。

## 示例是怎么验证的

- 语言/类型/错误/测试/脚本/解析/async 等主题里的可运行片段，均在 `/tmp` 下用上述 RC2 工具链实际
  `moon check` / `moon test` / `moon run` / `moonx` 跑过（wasm-gc 或 native，按主题标注）。
- 关键接口名（`@json.parse`、`Json::stringify`、`@lexbuf.StringScanner`、`@process.spawn`、
  `@async.with_timeout`、`RetryMethod` 等）用 `moon ide doc` 对照 RC2 工具链核对。
- 例外：
  - `13-verification.md` 的 `moon prove` 示例来自官方文档，**本机未安装 Why3/Z3，未经 `moon prove` 实测**；
  - `08-ffi.md` 的 ABI 表与外部函数声明按官方 FFI 文档整理，未逐个后端编译验证；
  - 文中明确标注“按 `moon ide doc` 确认”的 API（如部分 `core/async` 组合子）以当前工具链为准。

## 来源与版权

- 事实与语法来源：MoonBit 官方文档 <https://docs.moonbitlang.com/en/latest/>（源仓库
  <https://github.com/moonbitlang/moonbit-docs>）与 1.0 RC 博客
  <https://www.moonbitlang.cn/blog/moonbit-1-0-rc>，以及本机 RC2 工具链实测。
- `moonbit-docs` 的许可：2024-07-04 及之后新增的散文为 **CC BY-SA 4.0**，代码示例为 **Apache-2.0**，
  更早的散文保留版权。因此本 skill **不转载官方文档原文**：全部是自撰的归纳、示例与中文表述，
  每个主题只列来源 URL；需要逐字原文时直接读官方文档/源仓库。
- 本仓库整理内容按根目录 `LICENSE`（MIT）发布。

## 官方在线入口

- 文档首页：<https://docs.moonbitlang.com/en/latest/>
- 语言文档：<https://docs.moonbitlang.com/en/latest/language/index.html>
- 工具链文档：<https://docs.moonbitlang.com/en/latest/toolchain/index.html>
- `moon` 命令参考：<https://docs.moonbitlang.com/en/latest/toolchain/moon/commands.html>
- 语言/核心库 API 文档：<https://mooncakes.io/docs/moonbitlang/core/>
- 错误码索引：<https://docs.moonbitlang.com/en/latest/language/error_codes/index.html>
- 交互式 tour：<https://tour.moonbitlang.com/>
- 官方 agent skills（外部仓库，可参考 C 绑定/迁移等专题）：<https://github.com/moonbitlang/skills>

## 维护本 skill

1. 工具链升级后（尤其是 1.0 正式版 / `core/async` API 变更）：
   - 在 `/tmp` 建最小项目跑 `moon version --all`，对照 `references/topics/01-workflow.md` 的命令与基线；
   - 重跑主题中代码片段的 `moon check` / `moon test`；对不再通过的 API 用 `moon ide doc` 查新签名并更新；
   - 更新 `SKILL.md` frontmatter 的 `metadata.docs-snapshot` 与本文件里的日期/版本基线。
     注意：`verify-docs.mjs` 会检查 `metadata.docs-snapshot` 里的日期必须出现在本文件中。
2. 新增/调整主题：在 `references/topics/` 写/改文件，在 `references/INDEX.md` 对应分类加/改行，
   在 `SKILL.md` 的主题路由表登记；所有主题文件头部列出来源 URL。
3. 写示例时优先用官方文档的现成写法，并在 RC2 上验证；带 `...` 的伪代码明确标注，不要冒充可运行代码。
4. 跑 `pnpm verify`（校验 frontmatter、链接、路径、版本、快照日期、`package.json` `files` 覆盖等）。
5. 更新 `SKILL.md` 的 `description` 触发词时保持前 200 字符覆盖核心触发词（MoonBit、`.mbt`、`.mbtx`、
   `moon.mod`、`moon.pkg`、`moon`）。

## 版本与约定（与仓库保持一致）

- frontmatter `metadata.version` 必须等于 `package.json` 的 `version`（当前仓库策略：新增 skill 不改版本号，
  发版由 `pnpm release` 统一递增所有 `skills/*/SKILL.md`）。
- 仓库根**不能**有 `SKILL.md`；所有路径相对各 skill base directory（不要写 `../` 或 `moonbit/` 前缀）；
  仓库根文档引用时写全 `skills/moonbit/references/...`。
- `package.json` 的 `files` 必须覆盖本 skill 的所有文件（`SKILL.md`、`references/INDEX.md`、
  `references/README.md`、`references/topics`）。
