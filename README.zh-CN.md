# babylite — 游戏开发与 MoonBit agent skill 合集

[![skills.sh](https://skills.sh/b/andares/babylite)](https://skills.sh/andares/babylite)
[![npm](https://img.shields.io/npm/v/@andares/babylite.svg)](https://www.npmjs.com/package/@andares/babylite)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[English](README.md) · **中文**

面向做游戏和写 MoonBit 的一组 **agent skill**。每个 skill 是一个目录：`SKILL.md` 入口 + `references/` 资料包，
agent 可以离线读取、grep，并按"跳数"逐层检索。

| Skill | 回答什么问题 | 装了什么 |
| --- | --- | --- |
| [`babylite`](skills/babylite/SKILL.md) | "`@babylonjs/lite` 里哪个 API 能做这个效果？有什么坑？" | 官方 61 页文档快照 + 13 个主题的效果索引 |
| [`gamedev-cheatsheet`](skills/gamedev-cheatsheet/SKILL.md) | "这个玩法机制怎么写？参数给多少？为什么手感不对？" | 40 个概念的蒸馏笔记（3D / 手感 / 系统 / 性能）+ Unity/Godot C# 对照 + 3 份清单 |
| [`moonbit`](skills/moonbit/SKILL.md) | "MoonBit 1.0 RC 代码怎么写、怎么测、怎么调、怎么自动化？用哪个 moon 命令 / 清单字段 / core API？" | 13 个主题的蒸馏速查（语言、trait、标准库、错误、测试、FFI、async、`.mbtx` 自动化、code-mode 解析、诊断、prove），按 `moon 0.1.20261207` / `moonc v1.0.0-rc2` 校准 |

```bash
npx @andares/babylite install        # 全部 skill → ~/.agents/skills/<name>
npx @andares/babylite list           # 看看这个合集装了什么
```

## 为什么需要它们

**`babylite`** —— `@babylonjs/lite` 是 Babylon.js 的 WebGPU 原生渲染器，API 形态是**工厂函数 + 纯数据实体**
（`createEngine` / `createSceneContext` / `addToScene` / `registerScene` / `startEngine`），
和 `@babylonjs/core` 的类式 API（`new Scene(engine)` / `new PBRMaterial()`）完全不同。
模型对完整 Babylon.js 的记忆在这里是**负资产**：它写出来的类式代码在 Lite 里根本不存在。
这个 skill 把官方文档做成离线包 + 效果索引，顺手纠正"想 `new` 一个类"的反射。

**`gamedev-cheatsheet`** —— 手感与性能问题要用数字回答，不是形容词：土狼时间 0.10–0.15 s、
命中冻结 50–100 ms、一帧 16.67 ms、LOD 带 10% 迟滞带。
<https://gamedev-cheatsheet.com/> 用 39 个概念 + 交互动画把这些讲清楚；
本 skill 把它们蒸馏成**一概念一文件**的笔记（**自撰措辞，不转载原文**，见[版权](#版权与来源)），
附引擎无关伪代码、默认数值、坑与自检。

**`moonbit`** —— MoonBit 1.0 RC 于 2026-11-26 发布（1.0 正式版计划 2027-02-18），而模型对 MoonBit 的记忆
常常停留在 0.x：RC2 不再接受旧的 `moon.mod.json` / `moon.pkg.json` 清单，移除了 `try?` / `fn!()` / `fn()?`，
`#derive(Show)` 做调试已弃用，trait 的 `impl` 也不会自动变成可点调用的方法（要 `extend`）。
这个 skill 把 RC2 的语言、工具链、清单、标准库、async/FFI、测试与诊断蒸馏成离线笔记，
并单开一条路径讲 agent 自动化：`.mbtx` 脚本模式与 code-mode 解析（JSON 模式、`lexscan`、位模式）。
精确 API 仍以本机工具链（`moon ide doc` + `pkg.generated.mbti`）为准，不维护会过期的签名表。

## 目录结构

```text
skills/
├── babylite/
│   ├── SKILL.md                 # 入口：检索协议 + 高频陷阱表
│   └── references/
│       ├── INDEX.md             # 第 1 跳：效果词（中/英）→ API 范围 + 主题 + 原文档 URL
│       ├── README.md            # 速查自身的使用说明与数据来源
│       ├── topics/              # 第 2 跳：13 个主题（API 表 + 最小示例）
│       └── raw-doc/             # 第 3 跳：官方 61 页 markdown 快照（可 grep）
├── gamedev-cheatsheet/
│   ├── SKILL.md                 # 入口：检索协议 + 陷阱表 + 数值优先铁律
│   ├── scripts/
│   │   └── fetch-gamedev.mjs    # 抓上游个人快照（产物 git-ignored）
│   └── references/
│       ├── INDEX.md             # 第 1 跳：症状/触发词 → 概念文件 + 关键数字
│       ├── README.md            # 来源、蒸馏策略、刷新方式
│       ├── concepts/            # 第 2 跳：40 个概念笔记（数值、骨架、坑、自检）
│       ├── engines/             # 第 3 跳：Unity / Godot C# 对照与例程
│       └── checklists/          # 第 3 跳：帧预算、手感调参、性能复查
└── moonbit/
    ├── SKILL.md                 # 入口：检索协议 + 陷阱表 + MoonBit 1.0 RC 基线
    └── references/
        ├── INDEX.md             # 第 1 跳：任务/症状触发词 → 主题 + 关键命令/事实
        ├── README.md            # 来源、RC2 基线、验证范围、刷新方式
        └── topics/              # 第 2 跳：13 个蒸馏主题（规则、示例、坑、源 URL）
bin/babylite.mjs                 # 安装器 CLI（把 skill 复制进 agent 的 skill 目录）
scripts/                         # 校验 / 发布 / GitHub Release
```

分层原则：**`INDEX.md` 回答"该看哪个概念/API"**，**`topics/` 与 `concepts/` 回答"具体怎么写"**，
**`raw-doc/` 与 `checklists/`（如有）回答"边界情况与完整清单"**。
`moonbit` 的第 3 跳不是快照而是本机工具链：`moon ide doc`、`moon explain` 与项目的 `pkg.generated.mbti`。

## 安装

skill 就是一个目录（`SKILL.md` + `references/`）。装一次到共享目录即可 —— 不用按 agent 分别装，也不用 `-a`。

### 推荐：共享目录

```bash
npx @andares/babylite install            # 全部 skill → ~/.agents/skills/<name>
npx @andares/babylite install babylite   # 只装其中一个
npx @andares/babylite install --project  # → ./.agents/skills/<name>（仅当前项目）
```

> ⚠️ **不要在本仓库内运行 `npx @andares/babylite …`**：包名与本地项目同名，npm 会解析成本地这个包，
> 然后去找不存在的 `./node_modules/.bin/babylite`，报 `sh: 1: babylite: not found`（`npx --package …` 同样）。
> 换个目录运行；如果人在本仓库里，直接 `node bin/babylite.mjs install`。这是 npm 的行为，不是本包的问题。

`.agents/skills/` 是生态正在收敛的共享目录，一次安装会被下列 agent 发现：

- **全局** `~/.agents/skills/`：Pi、DSH、Zed、Cline、Warp 等
- **项目级** `.agents/skills/` 覆盖更广：Codex、Cursor、GitHub Copilot、Gemini CLI、OpenCode、Kilo Code 等
- Pi 另外接受 `~/.pi/agent/skills/`；DSH 另外接受 `~/.dsh/skills/` —— 一般用不上

安装器只往目标目录写 `SKILL.md` + `references/`：**不执行包内脚本、不联网**。同一个 skill 的旧安装原地更新；
不是它创建的目录必须 `--force` 才覆盖。**目标是符号链接时一律拒绝**：软链本身就算一种安装，
写穿链接会改写——甚至删掉——它指向的目录（通常是 git checkout，会变成半坏的 working tree）。

### 通过 `skills` CLI

本仓库是**多 skill 合集**：每个 skill 在 `skills/<name>/SKILL.md`，仓库根**故意不放** `SKILL.md`
（根 skill 会遮蔽所有嵌套 skill —— 已用 `skills@1.7.6` 实测，只会报 "Found 1 skill"）。
所以 CLI 会列出全部三个让你选，或者显式 `--skill`：

```bash
npx skills add andares/babylite --list                 # 看有哪些 skill
npx skills add andares/babylite --skill babylite       # 装其中一个
npx skills add andares/babylite --all                  # 全装，装给所有探测到的 agent，不提问
npx skills update -g                                   # 以后更新
npx skills remove -g babylite                          # 卸掉一个
```

CLI 会**自动探测**你装了哪些 agent，在它们各自目录里铺软链（含 Claude Code）——一份正本 + 链接，不复制多份
（`--copy` 才是真复制）。

> ⚠️ 不要用 `-g -a universal`：它把 `universal` 的**全局**路径映射到 `~/.config/agents/skills/`，
> 不在共享约定上，Pi 与 DSH 都不读。（它的项目级路径 `.agents/skills/` 是对的。）

### 手动安装 / 固定版本

```bash
npx @andares/babylite install babylite --to /tmp/skills-test   # 指定确切目录
npx @andares/babylite@2.0.0 install                            # 用包版本固定
```

## 使用

装好后 agent 会自动加载对应 skill 并按其检索协议走。人工查看内容：

```bash
# babylite：用效果反查 API（中/英关键词都行）
grep -n "thin instance\|大规模实例" skills/babylite/references/INDEX.md

# gamedev-cheatsheet：用症状反查概念
grep -n "跳跃\|jump\|buffer" skills/gamedev-cheatsheet/references/INDEX.md
sed -n '1,40p' skills/gamedev-cheatsheet/references/concepts/coyote-time.md

# moonbit：从任务/症状或诊断反查主题
grep -n "自动化\|snapshot\|E4015" skills/moonbit/references/INDEX.md
sed -n '1,40p' skills/moonbit/references/topics/04-types-traits.md

# gamedev-cheatsheet：可选，抓一份上游页面个人副本（git-ignored，不进包）
node skills/gamedev-cheatsheet/scripts/fetch-gamedev.mjs
grep -rn "coyote" skills/gamedev-cheatsheet/references/raw-doc/
```

在消费 `babylite` 的项目里，**最权威的签名来源是该项目的 `node_modules/@babylonjs/lite/**.d.ts`**，
与安装版本严格一致。这个 skill 追求"离线、快"，不是"权威"：优先级是
`node_modules` 源码 > `raw-doc` 快照 > `topics`/`INDEX` > 模型记忆。
`moonbit` 的权威签名来源则是本机工具链（`moon version --all`、`moon ide doc`）与项目的
`pkg.generated.mbti`；这个 skill 是离线导航图。

## 快照时效

| Skill | 依据 | 抓取/蒸馏日期 | 上游位置 |
| --- | --- | --- | --- |
| `babylite` | <https://doc.babylonjs.com/lite/> 左侧菜单全部页面，61 页 + `_nav-index.md` | 2026-08-29 | 每个 `raw-doc` 文件保留 `title` / `source` / `section` |
| `gamedev-cheatsheet` | <https://gamedev-cheatsheet.com/> 的 39 个概念页 | 2026-12-18 | 每篇笔记末尾有源页 URL；逐字原文不随包分发 |
| `moonbit` | MoonBit 1.0 RC2 官方文档 <https://docs.moonbitlang.com/en/latest/> 与 1.0 RC 博客，对照 `moon 0.1.20261207` / `moonc v1.0.0-rc2` 实测 | 2026-12-18 | 每个主题列出来源 URL；自撰蒸馏，不转载上游原文 |

**上游比快照快。** 本地查不到、或怀疑已变更时就去上游读；冲突以上游为准。
`babylite` 的协议里写明了何时离开快照（本地没有；项目装的版本更新；想确认"现在支不支持"；用户要最新文档）。

## 版权与来源

- **`babylite`**：文档文本归 Babylon.js 项目（公开文档随 Babylon.js 以 Apache-2.0 发布），
  快照每个文件头保留原始 URL。
- **`gamedev-cheatsheet`**：概念清单、默认数值与交互动画来自 **Nicolas Zullo** 的 **Game Dev Cheat Sheet**
  （<https://gamedev-cheatsheet.com/>，[@NicolasZu](https://x.com/NicolasZu)），该站**没有开放许可**。
  因此本仓库**不转载**它的文字：笔记是自己的归纳（事实与数字不受版权保护，表达是自撰的），
  每个概念挂源页链接。skill 自带 `skills/gamedev-cheatsheet/scripts/fetch-gamedev.mjs`（装好后可直接跑它），抓的是
  **个人使用、git-ignored** 的副本，也不进 npm 包。若作者日后给出授权，才可以把逐字快照纳入分发。
- **`moonbit`**：事实蒸馏自 MoonBit 官方文档（<https://docs.moonbitlang.com/en/latest/>，源仓库
  <https://github.com/moonbitlang/moonbit-docs>）与 1.0 RC 博客。`moonbit-docs` 中 2024-07-04 及之后新增的散文为
  **CC BY-SA 4.0**、代码示例为 **Apache-2.0**、更早的散文保留版权；因此本仓库**不转载**其原文，
  笔记是自撰表述，每个主题都挂来源链接。示例均在本机 1.0 RC2 工具链实测（例外：需要 Why3/Z3 的
  `moon prove`，以及按官方 FFI 文档整理的 ABI 表）。
- 本仓库的整理内容以 [MIT](LICENSE) 发布。

## 开发与发布（维护者）

本仓库自身开发**只用 pnpm**（`packageManager` 固定，锁文件是 `pnpm-lock.yaml`）；包仍然发布到 npm registry。
上面的用户安装命令不受此约束。

### 正常发版：`pnpm release` → tag → GitHub Actions → npm

正常发版使用 [`.github/workflows/publish.yml`](.github/workflows/publish.yml) 与 npm trusted publishing：
不需要 npm token、发布时不需要 2FA，并自动附带 provenance 证明。tag 约定为 **`vX.Y.Z`**，对应
`@andares/babylite@X.Y.Z`。仓库所有者在默认分支上只需执行一条命令：

```bash
pnpm release patch               # 2.0.1 → 2.0.2；minor / major 同理
```

脚本会先做 push 预检与校验，递增 `package.json` 和**每个** `skills/<name>/SKILL.md` 的
`metadata.version`，在 `CHANGELOG.md` 顶部插入条目，创建 release commit 与 tag，再推送分支和这一个 tag。
tag 触发 CI：frozen lockfile 安装、资料包校验、tag/版本/默认分支检查、tarball 检查，最后执行
`npm publish <tarball> --provenance --access public`。脚本默认最多等待十分钟，确认 npm 版本与 provenance
都已落地后再创建 GitHub Release。

```bash
pnpm release patch --dry-run     # 只打印计划，不改任何东西
pnpm release patch --prepare-only  # 只做本地 commit + tag，打印推送命令
pnpm release patch --no-wait     # 推完即返回；不轮询 npm，也不自动建 Release
```

`--no-push` 会被明确拒绝，因为它过去的本地直发行为绕过了 OIDC。使用 `--no-wait` 后，或 GitHub Release
创建缺失/失败时，在 CI 绿色后执行 `pnpm gh-release vX.Y.Z` 补建。Release 仍使用 `GITHUB_TOKEN`
（fine-grained：`Contents: Read and write`；classic：`repo`），与 npm 认证无关。

**一次性的 npm 配置**（仓库所有者执行；需 npm ≥ 11.15 与安全密钥/通行密钥 2FA）：

```bash
npm trust github @andares/babylite --repo andares/babylite --file publish.yml --env npm --allow-publish
```

`--file` 就是 `.github/workflows/publish.yml`，`--env` 必须等于工作流里的 `environment: npm`。
信任配置创建后两天内若没有一次成功发布就会过期，所以应在第一次 CI 发版前再配置；过期后在 npmjs.com
删除并重建即可。

### 其他维护命令

```bash
pnpm install                     # 无依赖，仅同步锁文件
pnpm verify                      # 跨所有 skill 校验链接 / 路径 / 版本
pnpm fetch-gamedev               # 刷新个人用的上游快照（git-ignored）
pnpm gh-release v2.0.1           # 给已推送的 tag 补建 GitHub Release
pnpm tag-current                 # 仅给当前版本打本地 tag（已存在则跳过）
```

GitHub Release notes 取自对应的 `CHANGELOG.md` 小节。`pnpm gh-release` 是幂等的；加 `--update` 可用
changelog 重写已有 notes。

> ⛔ 推送与发布是仓库所有者专属。agent 可以跑 `pnpm verify`、`pack --dry-run`、
> `pnpm release <bump> --dry-run`、`pnpm release <bump> --prepare-only`（只做本地 commit/tag），
> 任何改变公开状态的操作都不行。细节与回滚见 `AGENTS.md`。
