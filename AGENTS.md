# AGENTS.md

给在本仓库工作的 agent 的项目说明。**先读完本文件再动手改任何东西。**

> ## ⛔ 发布权：只能由仓库所有者（人类）执行
>
> **人类专属操作**（agent 一律不得执行，也不得"为了验证"在临时目录、副本、容器、worktree 里执行）：
>
> 1. **推送**：`git push`（含 `--tags`、`--force`）、`git push --delete`、创建或删除远端 tag / 分支；
> 2. **发布**：`pnpm release`、`pnpm publish`、`npm publish`、`pnpm unpublish`、`npm deprecate`；
> 3. **GitHub Release**：创建、修改、删除（包括 `pnpm gh-release`）。
>
> **agent 可以做的**：`pnpm verify`、`pnpm pack --dry-run`、`pnpm release <bump> --dry-run`、
> `pnpm release <bump> --prepare-only`（只到本地 commit + tag，不推）、修改版本号与文档、
> **本地 `git commit`**、本地打 tag（可选）。做完本地提交后停下，把"已完成 N 个本地提交 + tag，请推送"
> 报告给人类。
>
> 原因：npm 版本号一旦发布**永久不可复用**，公开包可被任何人下载；远端 push 会立刻改变
> 所有人都能看到的状态。本仓库已经因为一个 agent 在 `/tmp` 副本里跑 release 脚本，误发了
> `@andares/babylite@1.0.1`（2026-09-14）——**在副本里跑同样是真的发布到公开 registry**。
>
> 这条**只靠纪律执行，脚本不自设门**：2026-10-17 按所有者要求拆掉了脚本里的终端检查与确认提问——
> 每次发版多一道交互的代价高于它挡住的错误。也就是说，**本文件就是唯一的约束**，没有机制兜底：
> 读到这条即视为已知悉，而越界一次就是真实、不可回滚的公开操作（npm 版本号永久占用、远端状态立刻改变）。

## 项目是什么

本仓库是一个**开发知识类综合 agent skill 库**：把开发中反复要查的知识——API 速查、机制/数值速查、排错清单与陷阱——
沉淀成离线、可被 agent 检索的 skill。单一公开仓库承载**多个** skill，可按同一套协议继续新增；当前有三个：

| skill | 解决什么 | 资料形态 |
| --- | --- | --- |
| `babylite` | 写/调/迁移 Babylon Lite（`@babylonjs/lite`）代码时，离线查到"用哪个 API、参数怎么传、坑在哪" | 官方 61 页文档快照 + 13 主题效果索引 |
| `gamedev-cheatsheet` | 游戏机制怎么写、参数给多少、为什么手感/性能不对 | 40 个概念的**自撰**蒸馏笔记 + 3 份清单 |
| `moonbit` | MoonBit 1.0 RC 代码怎么写/测/调/自动化，用哪个 `moon` 命令、清单字段、core API、诊断修复 | 13 个主题的**自撰**蒸馏笔记（语言 / 类型 trait / 标准库 / 错误 / 测试 / FFI / async / `.mbtx` / code-mode / 诊断 / prove），按 `moon 0.1.20261207` + `moonc v1.0.0-rc2` 校准 |

- 仓库形态：每个 skill 一个独立主题目录 `skills/<name>/`（`SKILL.md` 入口 + `references/` 知识层）。
  新增 skill **不需要**改安装器 / 校验 / 发布脚本（它们都遍历 `skills/*/SKILL.md`），按[新增一个 skill](#新增一个-skill)
  补齐 `skills/<name>/`、`package.json` 的 `files` 白名单、双 README 与本文件表格即可。
- 交付形态：`skills/<name>/SKILL.md` + `skills/<name>/references/`，仓库根**没有** `SKILL.md`（原因见约定 1）。
- 分发渠道：
  - **公开 GitHub 仓库 → skills.sh**：skills.sh 自动索引公开仓库里所有 `skills/<name>/SKILL.md`，
    用户用 `npx skills add andares/babylite --skill <name>`（或 `--all`）安装；
  - **npm 包 `@andares/babylite`**（含安装器 CLI，`npx @andares/babylite install [<skill>]`）。
- **被 skills.sh 发现 / 被 `npx skills` 安装的前提**：仓库公开；每个 skill 有 `skills/<name>/SKILL.md`；
  frontmatter `name` 为 kebab-case 且等于目录名；`description` 前 200 字符内有触发词；仓库根**没有** `SKILL.md`
  （约定 1）；`package.json` 的 `files` 覆盖该 skill 的实际文件（约定 10）。
- **共享目录事实（别再搞错）**：`~/.agents/skills/`（全局）与 `.agents/skills/`（项目级）是生态正在收敛的
  共享 skill 目录，**Pi 与 DSH 都读它**。所以推荐装一次到 `~/.agents/skills/`；不需要按 agent 分别安装，
  也不需要写 `-a`（`skills` CLI 默认自动探测已装 agent）。该 CLI 只对**不在**此约定里的 agent 才需要用到
  （如 Claude Code 的 `~/.claude/skills/`）；注意它的 `universal` **全局**路径是 `~/.config/agents/skills/`，
  不在这套约定上。
- 目标使用者：在被开发项目中写代码的 agent（不是本仓库的开发工具）。
- 不提供：`@babylonjs/lite` / MoonBit 的源码、可运行示例工程、上游站点的逐字原文。本仓库**只有文档 + 一个安装器**。

`babylite`：Babylon Lite 是 Babylon.js 的 WebGPU 原生渲染器，API 形态是**工厂函数 + 纯数据实体**，
与 `@babylonjs/core` 的类式 API 完全不同——这正是需要一个专门速查 skill 的原因。

`gamedev-cheatsheet`：每个机制用数字说话（土狼时间 0.10–0.15 s、命中冻结 50–100 ms、一帧 16.67 ms）。
概念出处是 Nicolas Zullo 的 <https://gamedev-cheatsheet.com/>（**无开放许可**），本仓库只做蒸馏，
不转载原文——这是约定 15，不是建议。

`moonbit`：MoonBit 1.0 RC（2026-11-26 发布，1.0 正式版计划 2027-02-18）的工具链与语言速查，
重点纠正 0.x 模型记忆：RC2 拒绝旧 `moon.mod.json` / `moon.pkg.json` 清单（用 `moon fmt` 迁移）、
移除 `try?` / `fn!()` / `fn()?`、`#derive(Show)` 调试弃用（改 `Debug`）、trait `impl` 需 `extend` 才能点调用。
官方文档 `moonbit-docs` 的散文（2024-07-04 起）是 CC BY-SA 4.0、代码示例是 Apache-2.0，所以本仓库同样
**只做自撰蒸馏 + 链接来源**，不转载原文；`moon prove` 示例因环境缺 Why3/Z3 未本机实测（在主题里标注）。

## 目录结构

```text
.
├── .github/workflows/publish.yml      # 正常发版：tag 推送 → OIDC trusted publishing（无 token）
├── skills/
│   ├── babylite/
│   │   ├── SKILL.md                  # skill 入口（检索协议 + 高频陷阱）
│   │   └── references/
│   │       ├── INDEX.md              # 第 1 跳：效果词 → API 范围 + 主题文件 + 原文档 URL
│   │       ├── README.md             # 速查自身的使用说明、铁律、数据来源
│   │       ├── topics/               # 第 2 跳：13 个主题（API 范围表 + 最小示例 + 源页清单）
│   │       └── raw-doc/              # 第 3 跳：官方 61 页 markdown 快照（可 grep）+ _nav-index.md
│   ├── gamedev-cheatsheet/
│   │   ├── SKILL.md                  # skill 入口（检索协议 + 陷阱表 + 数值优先铁律）
│   │   └── references/
│   │       ├── INDEX.md              # 第 1 跳：症状/触发词 → 概念文件 + 关键数字 + 源页
│   │       ├── README.md             # 来源、蒸馏策略、版权说明、刷新方式
│   │       ├── concepts/             # 第 2 跳：40 个概念笔记（<slug>.md，无编号；数值区间 / 骨架 / 坑 / 自检）
│   │       ├── engines/              # 第 3 跳：Unity / Godot C# 对照表与例程（示例，未编译验证）
│   │       └── checklists/           # 第 3 跳：帧预算、手感调参、性能复查
│   └── moonbit/
│       ├── SKILL.md                  # skill 入口（铁律 + 检索协议 + 高频陷阱 + 开发闭环）
│       └── references/
│           ├── INDEX.md              # 第 1 跳：任务/症状触发词 → 主题 + 关键命令/事实 + 来源 URL
│           ├── README.md             # 来源、RC2 基线、验证范围、刷新方式
│           └── topics/               # 第 2 跳：13 个主题（规则表 + 最小示例 + 坑 + 来源 URL）
├── AGENTS.md                         # 本文件：项目说明与维护流程
├── README.md                         # 面向人的介绍（**英文，默认展示的那一份**，见约定 14）
├── README.zh-CN.md                   # 同一份说明的中文版
├── CHANGELOG.md                      # 版本变更记录（每个 release 自动 prepend 一节，见约定 17）
├── LICENSE
├── package.json                      # npm 包 @andares/babylite（发布与版本，见约定 9–10）
├── pnpm-lock.yaml                    # pnpm 锁文件（本仓库只用 pnpm）
├── bin/babylite.mjs                  # 安装器 CLI：把 skill 复制进 agent 的 skill 目录
└── scripts/
    ├── verify-docs.mjs               # 校验：布局、链接、路径、版本、双 README、CHANGELOG
    ├── publish.mjs                   # 一键 CI 发版（递增版本 → commit + tag → 推 tag → 等待 npm）
    ├── github-release.mjs            # 给已推送的 tag 建/补建 GitHub Release（幂等）
    └── tag-current.mjs               # 给当前版本打本地 tag（已存在则跳过）
skills/gamedev-cheatsheet/scripts/
└── fetch-gamedev.mjs                 # 随 skill 分发：抓上游概念页到本地快照（<slug>.md；产物 git-ignored，不进包）
```

每个 skill 内部的分层含义相同：
**`INDEX.md` 是第 1 跳（"该看哪个"）**，**`topics/` 或 `concepts/` 是第 2 跳（"怎么写"）**，
**`raw-doc/` 或 `checklists/` 是第 3 跳（"边界与完整清单"）**；`moonbit` 的第 3 跳是本机工具链
（`moon ide doc` / `moon explain` / `pkg.generated.mbti`），因为它没有可随包分发的原始文档快照。

## 包管理器：只用 pnpm

本仓库**自己的开发流程只用 pnpm**，不要用 npm/yarn 跑本仓库的命令：

| 场景 | 用 | 不要用 |
| --- | --- | --- |
| 安装/同步锁文件 | `pnpm install` | `npm install`、`yarn` |
| 跑脚本 | `pnpm verify` / `pnpm release` / `pnpm tag-current` | `npm run ...` |
| 打包检查 | `pnpm pack --dry-run --json` | `npm pack` |
| 发版 | `pnpm release <bump>`（推 tag，由 CI 发布） | 本地 `pnpm publish` / `npm publish` |
| 锁文件 | `pnpm-lock.yaml` | `package-lock.json`、`yarn.lock` |

- `package.json` 的 `packageManager` 固定 pnpm 版本；`verify-docs.mjs` 会检查该字段、
  `pnpm-lock.yaml` 是否存在，以及有没有混进 npm/yarn 的锁文件。
- **`prepublishOnly` 生命周期钩子名不改**：它是 npm 与 pnpm 共用的标准钩子名，`pnpm publish` 同样会触发。

### pnpm（包管理器）与 npm（registry）不是一回事

本包**发布到 npm registry**（`npmjs.com`、`img.shields.io/npm/...` 徽章、`npx @andares/babylite install`
这类**用户侧**安装命令都保持 npm/npx 写法，这是发行渠道，不改）。上表里的 pnpm 只约束**本仓库的开发与发布流程**。

## 不得破坏的约定

1. **仓库根不得出现 `SKILL.md`**：`skills` CLI（vercel-labs，v1.7.6 实测）在发现根目录 `SKILL.md` 后，
   会把它当成唯一 skill，**`skills/<name>/` 下的全部被遮蔽**（同样的仓库删掉根 `SKILL.md` 后列出 2 个）。
   所有 skill 只能放在 `skills/<name>/`。`verify-docs.mjs` 会拦这一条。
2. **路径一律相对各 skill 的 base directory**（即 `skills/<name>/`）。
   `references/INDEX.md`、`references/raw-doc/architecture/06-pbr-material.md` 这类写法在 `SKILL.md`、topics、
   concepts 中都表示"相对该 skill 目录"。不要引入 `../`、绝对路径或 `babylite/` 前缀。
   仓库根的文档（README/AGENTS）要引用时写全 `skills/<name>/references/...`。
3. **raw-doc 的文件名与官方 URL 路径一一对应**，且每个文件头部的 YAML 保留 `title` / `source` / `section`。
   改文件名或删字段会让 `INDEX.md` 里的原文档 URL 无法与本地文件互查。
4. **不要手改 raw-doc 的正文**。它是快照，只允许整体替换（刷新）；要补充解读请写进 `topics/`。
   `gamedev-cheatsheet` 的 `references/raw-doc/` 更严格：它是**抓取产物、git-ignored、不进包**（约定 15）。
5. **topics 头部必须列出该主题的源页快照路径**；`gamedev-cheatsheet` 的每个概念文件必须在末尾给出源页 URL。
   这是蒸馏层与来源之间唯一定位关系。
6. **`babylite` 速查不给完整签名表**。精确签名属于被开发项目的
   `node_modules/@babylonjs/lite/**.d.ts`；不要把猜测的签名写进 topics 当作事实。
7. **`babylite` 判据优先级**：`node_modules` 源码 > `raw-doc` 快照 > `topics`/`INDEX` 蒸馏 > 模型记忆。
   凡写入本仓库的 API 事实，必须能在 `raw-doc` 中找到出处。
   **`gamedev-cheatsheet` 的数值是"起点"不是"定律"**，不得写成"必须如此"。
8. **每个 `SKILL.md` 的 frontmatter 必须保持有效**：`name` 为 kebab-case，且**必须等于其目录名**；
   `description` 面向触发匹配、前 200 字符内出现最关键触发词。frontmatter 解析失败会导致整个 skill 被静默丢弃。
9. **版本号只有一个事实来源，但有多个副本**：`package.json` 的 `version` 与**每个** `skills/<name>/SKILL.md`
   的 `metadata.version` 必须全部相等。改版本请走 `pnpm release`（它同时写全部），不要手改其一；
   `verify-docs.mjs` 会拦截不一致。
10. **`package.json` 的 `files` 必须覆盖每个 skill 的实际文件**（`SKILL.md`、`references/INDEX.md`、
   `references/README.md`，以及 `topics/` `concepts/` `checklists/` 等子目录）——`files` 是白名单，
   漏掉一个子目录就会“装出来的 skill 缺资料”。由于白名单会**覆盖 `.gitignore`/`.npmignore`**（已实测），
   抓取产物绝不能被任何一个条目覆盖：`verify-docs.mjs` 会逐个文件检查覆盖情况，并拦住“会发布抓取快照”的写法。
11. **安装器只做复制，不做别的**：`bin/babylite.mjs` 只往目标 skill 目录写该 skill 的 `SKILL.md` + `references/`，
    不得执行包内脚本、不得联网、不得越出目标目录；覆盖他人目录必须要求 `--force`。
    目标是**符号链接**（或真实路径就是该 skill 源目录）时必须**直接拒绝**：软链本身就算一种安装
    （通常是跟着 `git pull` 走的 checkout），写穿链接会改写——甚至删掉——链接背后的目录，
    而指向本源时更会把正在复制的源删掉（2026-10-17 查明并修好）。
12. **本仓库只用 pnpm**：不要引入 `package-lock.json`/`yarn.lock`，不要用 `npm run`/`npm publish` 跑本仓库流程；
    用户侧的 `npx ...` 安装说明不在此约束内。
13. **推送与发布只能由人类执行**（本文件最重要的一条）：agent 不得运行 `git push`（含 `--tags`/`--force`）、
    创建或删除远端 tag / GitHub Release（含 `pnpm gh-release`），也不得运行 `pnpm release`、`pnpm publish`、
    `npm publish`、`pnpm unpublish`——包括在临时目录、副本、容器、worktree 里"为了验证"地跑。
    agent 做到**本地 commit** 为止，然后向人类报告并请求推送。
    例外：`pnpm release <bump> --prepare-only` 只做本地准备，不推也不发布，agent 可以跑。
    **脚本已不自设门**（见文首「发布权」）：没有第二道保险，这条禁令完全依赖纪律执行。
14. **README 是一对**：`README.md` 是英文（默认，GitHub / npm 展示的那份），`README.zh-CN.md` 是中文版；
    两版章节结构保持一致、改动同步更新，并在文首**互相链接**。`verify-docs.mjs` 会检查。
15. **`gamedev-cheatsheet` 不得转载上游原文**：<https://gamedev-cheatsheet.com/> 无开放许可（默认版权保留）。
    仓库里只放自己的归纳与实现骨架，概念数值/事实可以用，**句子与 prompt 原文不能抄**；
    抓取产物 `skills/gamedev-cheatsheet/references/raw-doc/` 必须留在 `.gitignore` 里，且**不得被 `files` 覆盖**
    （它是 `files` 白名单之外的东西，不要为了“方便发布”把 `skills` 整个目录写进去）。
    若日后拿到作者授权，改这条约定后才可以把逐字快照纳入分发。
16. **引擎例程只是接线骨架，且必须标注"未经编译验证"**：`skills/gamedev-cheatsheet/references/engines/`
    下的 Unity / Godot C# 示例**不得**被描述成"官方推荐签名"或"已测试"；每个文件要保留版本基线
    （Unity 2022.3 LTS+ / Godot 4.3+ (.NET)）与免责声明，机制与数值仍以 `concepts/` 为准。
    `verify-docs.mjs` 会检查这些文件是否仍带声明。
17. **`CHANGELOG.md` 顶部版本 = `package.json` 版本**：每个 release 由 `publish.mjs` 在顶部插入一节
    （自上个 tag 以来的提交主题，与 GitHub Release 同一段范围），不要手改历史条目；
    `verify-docs.mjs` 会对照两处版本，因此 `prepublishOnly` 能把"漏写条目"的发布拦下来。
18. **`gamedev-cheatsheet` 的概念身份是 slug，不是编号**：上游会重排概念序号，所以本地蒸馏层
    （`references/concepts/<slug>.md` 文件名、标题、`INDEX.md` 链接与一切交叉引用）**一律不带编号**；
    slug 与上游概念 URL 路径一致。raw-doc 快照 frontmatter 里的 `number` 只是上游当前序号（展示用），
    更新时忽略编号变化。`verify-docs.mjs` 会拦带数字前缀的概念文件名。

## 作为使用方（在被开发项目中）

agent 被加载某个 skill 后，按它的 `SKILL.md` 检索协议走：

- `babylite`：`references/INDEX.md` → `references/topics/NN-*.md` → `references/raw-doc/**` →
  项目内 `node_modules/@babylonjs/lite/**.d.ts`。核心提醒：**先在本 skill 内查，不要先联网**；
  只有本地快照确实没有、或怀疑已随版本变更时，才去官方最新文档 <https://doc.babylonjs.com/lite/>；
  Lite 用工厂函数，不要写 `@babylonjs/core` 的类式代码。
- `gamedev-cheatsheet`：`references/INDEX.md` → `references/concepts/<slug>.md` → `references/checklists/*.md` →
  （可选的本地快照）→ <https://gamedev-cheatsheet.com/>。核心提醒：**用数字回答**，引擎无关；
  视觉表现与碰撞判定分离。

## 作为维护方（更新本仓库）

### 新增一个 skill

1. 建 `skills/<kebab-name>/SKILL.md`（frontmatter `name` 必须等于目录名，`description` 面向触发匹配、
   前 200 字符内出现最关键触发词，`metadata.version` 与 `package.json` 版本一致）与 `references/INDEX.md`
   （以及 `references/README.md`、按需的 `topics/` / `concepts/` / `checklists/` 等子目录）。
2. `SKILL.md` 里必须出现 `references/INDEX.md`，并写清"触发 → 跳数 → 何时停"。
3. 把该 skill 的全部文件/子目录加进 `package.json` 的 `files` 白名单（白名单逐项列出，漏掉子目录就装不出完整 skill；
   `verify-docs.mjs` 会拦）。
4. 同步双 README（`README.md` / `README.zh-CN.md`）的 skill 表格与目录结构；在本文件「项目是什么」的
   skill 表格与「目录结构」里登记。
5. 不需要改 `verify-docs.mjs` / `bin/babylite.mjs` / `publish.mjs`：它们都遍历 `skills/*/SKILL.md`，
   新 skill 自动被校验、安装器识别、发版脚本管理。
6. 跑 `pnpm verify` 全绿；本地验证安装器：`node bin/babylite.mjs list` 与
   `node bin/babylite.mjs install <name> --to /tmp/<name>-test`。
7. 推送到公开 GitHub 后（人类操作），skills.sh 会索引 `skills/<name>/SKILL.md`，用户即可
   `npx skills add andares/babylite --skill <name>` 安装；npm 渠道需发版后
   `npx @andares/babylite install <name>` 才会带上新 skill。

### 刷新 `moonbit`（工具链 / 官方文档变更时）

1. 在 `/tmp` 安装与目标版本一致的工具链（不要动 `~/.moon`）：
   `HOME=/tmp/moonbit-home MOON_HOME=/tmp/moon-home bash -c 'curl -fsSL https://cli.moonbitlang.com/install/unix.sh | bash'`，
   然后 `/tmp/moon-home/bin/moon version --all` 确认 `moon` / `moonc` 版本；官方文档源在
   <https://github.com/moonbitlang/moonbit-docs>（`next/` 为当前文档）。
2. 在 `/tmp` 建最小模块/`.mbtx` 脚本，重跑 `skills/moonbit/references/topics/` 中的示例与关键 API
   （`moon check` / `moon test --update` / `moon run` / `moonx`），用 `moon ide doc` 核对接口名；
   涉及实验性 `core/async` 的以 `moon ide doc '@async'` 为准。
3. 按变化更新主题、`INDEX.md`、`SKILL.md` 的铁律/陷阱/命令；把 `SKILL.md` 的 `metadata.docs-snapshot`
   改为日期并在 `skills/moonbit/references/README.md` 写出该日期（`verify-docs.mjs` 会检查）；
   在 README 里同步版本基线（如 `moon 0.1.20261207` / `moonc v1.0.0-rc2`）。
4. 不要转载官方文档原文（散文 CC BY-SA 4.0）；新增事实必须能在官方文档或本机工具链实测中找到依据。
5. 跑 `pnpm verify`，全绿才算完成。

### 刷新 `babylite`（上游文档变更时）

1. 重新抓取 https://doc.babylonjs.com/lite/ 左侧菜单全部页面，产出新的 `skills/babylite/references/raw-doc/`
   快照；保持"文件名 ↔ URL 路径"对应与文件头 `title` / `source` / `section` 元信息。
2. 更新 `skills/babylite/references/raw-doc/_nav-index.md` 的菜单索引表。
3. 依据新快照重新蒸馏 `skills/babylite/references/INDEX.md` 与 `skills/babylite/references/topics/`，
   并同步更新每个 topic 头部的"源页快照"路径清单。
4. 更新三处版本标记：`skills/babylite/SKILL.md` 的 `metadata.docs-snapshot`、
   `skills/babylite/references/README.md` 的抓取时间与页数、本文件（如有变化）。
5. 跑 `pnpm verify`，全绿才算完成。

### `gamedev-cheatsheet`：抓取、重建与更新

**数据流向**：上游站点 → `scripts/fetch-gamedev.mjs` → `references/raw-doc/`（本地快照，git-ignored / 不进 npm 包）
→ 自撰蒸馏 → `references/concepts/<slug>.md` + `INDEX.md` + `SKILL.md`（入库）。raw-doc 只是可重建的本地缓存，
不是仓库的源数据。

#### 抓取与重建（raw-doc 丢失 / 库迁出）

- 一条命令重建：`pnpm fetch-gamedev`（= `node skills/gamedev-cheatsheet/scripts/fetch-gamedev.mjs`）。
  从 <https://gamedev-cheatsheet.com/> 首页动态发现全部概念卡片（不依赖旧快照；上游新增概念无需改脚本），
  抓取每个概念页写到 `references/raw-doc/<slug>.md` + `_nav-index.md`；同时清掉本地已不存在的旧快照文件。
  产物 git-ignored、不进 npm 包（约定 15，`verify-docs.mjs` 检查）。
- 选项：`--check`（只比对不写，逐条列出 `missing` / `changed` / `extra` 并以退出码 1 表示有差异）、
  `--dir <dir>`（写到别的目录）、`--delay <ms>`（页间延迟，默认 150）、`--quiet`。
- 抓取器无第三方依赖（Node 18+ `fetch`），用正则解析站点静态 HTML。上游改版时的修复点：
  - 首页卡片：`<article class="card" data-slug data-category>`，含 `<span class="card__num">` 与
    `<h3 class="card__title">`；`readHome()` 取不到卡片会报 `no concept cards found on the home page — markup changed?`。
  - 概念页必填：`<h1>` 标题、`p.card__text` 摘要、`code.prompt__code` prompt——缺任一报
    `unexpected page shape (title=… summary=… prompt=…)` 并退出，不会写半页。
  - 可选区：`p.hero__kicker`（section 名）、`p.card__tagline`、`div.concept-guide` 里的 `<section>`
    （`<h2>` + `<pre><code>` + 段落/链接）、相关概念链接 `a[href="/concepts/<slug>/"] > strong + span`。
  - 盲区：脚本只抓首页卡片里的概念；sitemap（<https://gamedev-cheatsheet.com/sitemap.xml>）里存在但首页
    没有卡片的页面不会进快照——怀疑漏页时拿 sitemap 交叉核对。
- 快照格式：文件名 `<slug>.md`（slug = 上游 URL 路径，无编号）；frontmatter 保留
  `title` / `source` / `section` / `number`（上游当前序号，仅展示）/ `fetched`（抓取日期）；`_nav-index.md` 是菜单索引。
  不要手改快照正文（只能整份重抓）。

#### 蒸馏规范（重建 `concepts/`、`INDEX.md` 时照此写）

- **身份只用 slug，不用编号**（约定 18）：文件名 `references/concepts/<slug>.md`，slug 与上游 URL 路径一致；
  编号不进入文件名、标题、链接文字或交叉引用（上游会重排）。`INDEX.md` 的概念链接指向 `concepts/<slug>.md`，链接文字用 slug。
- 每个概念一文件，固定结构：`# 中文名（English Name）` → `> 源页（含可视化示例）：<上游 URL>` →
  `要解决什么` → `参数起点`（表：项 / 起点 / 说明）→ `实现骨架`（引擎无关伪代码）→ `坑` → `自检` → `相关概念`。
- `INDEX.md` 分 4 类（3D & 渲染 / Game feel / Systems / Performance），每概念一行：
  症状/触发词（中·英）→ 概念链接指向 `concepts/<slug>.md`（文字用 slug）→ 关键数字一句话 → 源页 URL。
- 约定 15 红线：**蒸馏只用自己的措辞**，不得抄 raw-doc 的句子或 prompt 原文；数值/事实可用；每篇保留源页 URL。
- 新增或更新概念后同步：`SKILL.md` 的 `metadata.docs-snapshot`（改成抓取日期）与 `references/README.md` 的
  日期/概念数；必要时更新 `SKILL.md` frontmatter `description` 的概念关键词、`engines/compare.md`（及
  `unity.md` / `godot.md`）、`checklists/`，以及全仓库写死的概念计数（`SKILL.md`、两版 README、本文件）。
  `verify-docs.mjs` 会检查 `docs-snapshot` 日期必须出现在 `references/README.md` 里。

#### 更新流程（口令：`更新gamedev cheatsheet`）

当崔总说「更新gamedev cheatsheet」/「更新 gamedev cheatsheet」时，按这个固定流程执行（不要反问，直接做）：

1. 备份旧快照（若有）：`cp -a skills/gamedev-cheatsheet/references/raw-doc /tmp/raw-doc.prev`。
2. 比对与重新抓取：`pnpm fetch-gamedev --check` 看 `missing` / `changed` / `extra`；再 `pnpm fetch-gamedev`
   覆盖抓取（会清理多余旧文件）；有旧快照时 `diff -ru /tmp/raw-doc.prev skills/gamedev-cheatsheet/references/raw-doc`
   看具体文字变化。
3. 按 slug 对齐（不看编号）分类处理：
   - 新增概念（raw 有、`concepts/<slug>.md` 无）→ 按上面的蒸馏规范新写一篇，并在 `INDEX.md` 对应分类加一行；
   - 变化概念 → 用新快照核对自己写过的数字/骨架/坑/自检，只改被上游改动或过期的部分；
   - 消失概念（`extra`）→ 确认上游下架后在 `concepts/`、`INDEX.md`、engines/checklists 交叉引用中同步清理；
   - 编号/排序变化 → 忽略（本地无编号）。
4. 同步文档与元数据（见上节），并同步所有写死的概念计数。
5. 跑 `pnpm verify` 全绿，抽查改动链接。
6. 本地 `git commit`（不 push；发布权归崔总），向崔总汇报改了哪些概念。

### 校验

```bash
pnpm verify          # 等价 node scripts/verify-docs.mjs
```

校验内容：仓库根没有 `SKILL.md`；每个 `skills/<name>/SKILL.md` frontmatter 必需字段、kebab-case 名称、
名称与目录名一致、`metadata.version` 与 `package.json` 一致；每个 skill 都有 `references/INDEX.md` 且
`SKILL.md` 指向它；`INDEX.md` 中的相对链接存在；topic 头部/概念文件列出的 `references/raw-doc/**` 路径
（若该 skill 带快照）存在；全仓库 markdown 内部链接可解析；文档中不存在 `babylite/` 前缀或指向仓库外的
相对路径；`raw-doc` 页数与 `_nav-index.md` 记录一致；`gamedev-cheatsheet` 概念文件名必须是无编号的 slug；`package.json` 名称/版本/`files`/`bin` 一致；
`packageManager` 固定 pnpm、`pnpm-lock.yaml` 存在且没有混入 npm/yarn 锁文件；两份 README 互相链接；
`CHANGELOG.md` 顶部版本等于 `package.json` 版本。

### 发布与分发

> ⛔ 下面这些命令**只能由仓库所有者（人类）执行**。agent 只允许跑 `--dry-run`、`--prepare-only`
> （后者只到本地 commit + tag）与 `pnpm verify`。

**正常发版（2026-11 起）：`pnpm release` 准备并推 tag，CI 执行发布。**
仓库所有者在默认分支执行 `pnpm release <major|minor|patch>`；脚本自动同步 `package.json`、每个
`skills/<name>/SKILL.md` 的 `metadata.version` 与 `CHANGELOG.md`，commit + tag 后推送分支和该 tag。
tag 触发 `.github/workflows/publish.yml`，由它用 OIDC trusted publishing 发布 `@andares/babylite`
（**无 token、无发布时 2FA、自动带 provenance**）。脚本默认等待 npm 版本与 provenance 均已可见，
再创建 GitHub Release。本地 npm token 不参与正常发版，只留作读取与应急 staging（`npm stage publish`）。

**一次性信任配置**（npm ≥ 11.15 + 通行密钥/安全密钥 2FA）：

```bash
npm trust github @andares/babylite --repo andares/babylite --file publish.yml --env npm --allow-publish
```

`--file` 对应 `.github/workflows/publish.yml`，`--env` 对应工作流里的 `environment: npm`；两者改名必须同步
重建信任配置，否则发布会报 ENEEDAUTH。**配置后两天内必须完成一次成功发布**，否则配置过期，只能删除重建。

**CI 侧的硬校验**：frozen lockfile 安装与 `pnpm verify` 必须通过；tag 去掉 `v` 必须等于 `package.json`
版本；tag 必须在默认分支上；tarball 必须带每个 skill 与 `bin/babylite.mjs`。发布命令是
`npm publish <tarball> --provenance --access public`，**不要设置 `NPM_TOKEN` / `NODE_AUTH_TOKEN`**。
版本已存在时跳过发布，便于用 `workflow_dispatch` 从同一个 tag 重跑。

**紧急路径**：CI 不可用时才用本地 staging——`pnpm pack` 后 `npm stage publish <tgz>`
（需要本地 token + 2FA，再人工审批）；它不产生 provenance，不要用它替代正常发版。

#### 一键 CI 发版命令与失败处理

```bash
pnpm release patch                  # 2.0.1 → 2.0.2（也支持 minor / major）
pnpm release patch --dry-run        # 只打印计划，不改任何东西（agent 可以跑）
pnpm release patch --prepare-only   # 只到本地 commit + tag，不推、不发布（agent 可以跑）
pnpm release patch --no-wait        # 推完即返回；不轮询 npm，也不自动建 Release
pnpm release patch --yes            # 兼容占位：不再提问/检查终端，加不加都一样
pnpm gh-release v2.0.1              # 给已推送的 tag 补建 GitHub Release（幂等）
pnpm gh-release v2.0.1 --update     # 重写已存在 Release 的 notes（取自 CHANGELOG.md）
pnpm tag-current                    # 仅给当前版本打本地 tag（已存在则跳过）
```

`scripts/publish.mjs` 的步骤：**默认分支、重复 tag、npm 版本与 push 预检**
→ 校验（`verify-docs.mjs` + `pnpm pack --dry-run --json` 检查 tarball 内容）
→ 同时递增 `package.json`、**每个** `skills/<name>/SKILL.md` 的 `metadata.version`，并在 `CHANGELOG.md`
顶部插入本版条目（自上个 tag 以来的提交主题；与 Release notes 同一段范围）→ `chore: release vX.Y.Z` commit
→ `tag-current.mjs` 打 `vX.Y.Z` → **`git push origin <branch> refs/tags/vX.Y.Z`（发版动作）**
→ 轮询 npm 确认版本与 provenance → `scripts/github-release.mjs` 建 GitHub Release
（`GITHUB_TOKEN`，best-effort，失败只警告；notes 取 `CHANGELOG.md` 对应小节）。

**本脚本不再执行 `pnpm publish` / `npm publish`。** 旧的 `--no-push` 本地直发语义已移除，传它会直接报错；
只想准备到本地 tag 用 `--prepare-only`。`--no-wait` 跳过 npm 轮询与自动 Release，CI 绿色后用
`pnpm gh-release vX.Y.Z` 补建。

预检存在的理由：tag 一旦推上去就会触发公开 CI 发布；非默认分支、tag/版本冲突、push 不通或远端领先
必须在产生 release commit 之前暴露。默认等待最多 10 分钟；超时会返回非零，且**不会**误报 npm 发布成功。

**Release 缺失怎么补**：`pnpm gh-release vX.Y.Z` 是幂等的——已存在就跳过；tag 不在 `origin` 上则拒绝
（否则 API 会拿默认分支 HEAD 新建一个 tag，把 Release 指到错提交）。
典型来源：发布时没设 `GITHUB_TOKEN`，或版本早于这一步存在（`v1.0.1` 就是"有 tag、没有 Release"）。

**Release notes 取自 `CHANGELOG.md`** 对应小节（同一段提交范围）；已存在的 Release 不动，
要把它现有的 notes 重写成 changelog 内容就加 `--update`。

**Token 权限（漏掉就会 403）**：`GITHUB_TOKEN` 必须能**写** Release —— fine-grained token 要
`Contents: Read and write`（Releases 属于 Contents 权限）；classic token 要 `repo`。

**`git push && pnpm release` 不是流程**：分支与 tag 的 push 已经在 release 脚本里。

本地 commit + tag 后、尚未推送时回滚：`git tag -d vX.Y.Z && git reset --hard HEAD~1`。
tag 已推送后，CI 失败或等待超时**不要**靠重跑 `pnpm release`（那会递增下一版）或删除远端 tag 修复；
修好原因后从同一 tag 重跑 publish 工作流，已存在版本会被跳过。

**发布前的身份校验（重要）**：`publish.mjs` 在改动任何文件之前会确认 `origin` 存在且与
`package.json` 的 `repository.url` 指向同一仓库；不匹配就中止。原因是 **npm 版本号一旦发布就不可复用**，
在临时克隆或副本里误跑一次就会永久占掉一个版本（本仓库已被这个坑咬过一次：`1.0.1` 于 2026-09-14 被误发布）。

**两个渠道的关系**：

| 渠道 | 来源 | 安装方式 | 说明 |
| --- | --- | --- | --- |
| skills.sh | 公开 GitHub 仓库 | `npx skills add andares/babylite --skill <name>` | 索引仓库中**所有** `skills/*/SKILL.md`；发布 = push 到公开仓库 |
| npm registry | package.json | `npx @andares/babylite install [<name>]` | 包装到 `node_modules/`，agent 不扫描该目录，故包内 `bin` 负责复制 |

skills.sh 注意点：

- 榜单按 `skills` CLI 的匿名安装遥测排序；**仓库要先被装过一次**才会出现在榜单/仓库页上。
- 本仓库多 skill，安装时要么选一个（`--skill`），要么 `--all`；不加参数会提示选择。
- 可选：仓库根加 `skills.sh.json` 自定义仓库页分组；目前不需要。
- 若仓库转为私有，skills.sh 将不再能索引。
- 不得提交隐藏安装脚本或凭证收集代码；`bin/babylite.mjs` 的行为约束见约定 11。

### 本地安装与更新（走标准 CLI，不要自写脚本）

```bash
npx skills add andares/babylite -g --all        # 全局：全部 skill → ~/.agents/skills/*，
                                               # 并给探测到的 agent（含 Claude Code）铺相对软链
npx skills add andares/babylite -g --skill babylite   # 只装一个
npx skills list -g                             # 核对已装
npx skills update -g                           # 更新全局已装 skill
npx skills remove -g babylite                  # 卸载
```

- `-g` = 用户级（不带则是项目级 `./.agents/skills/`）；`-y` 跳过确认；`--copy` 改为逐 agent 复制而不软链。
- 不加 `-a`：CLI 自己探测已装 agent；**不要**用 `-a universal`（它的全局路径是 `~/.config/agents/skills/`，不在约定上）。
- npm 渠道另有 `npx @andares/babylite install`（把包体复制进 skill 目录；`bin/babylite.mjs`）——
  与上一条平行，不是第二个自写安装器。
- **不要把 `~/.agents/skills/babylite` 软链到本仓库**：那会让"已安装的 skill"变成工作区的实时视图，
  任何改动直接进入 agent 上下文（安装器也会拒绝写穿这种软链目标）。要在改动后自测，装到临时目录：
  `node bin/babylite.mjs install --to /tmp/babylite-skill-test`。

### 改动前的检查清单

- 改文档后必须重跑 `pnpm verify`，并人工抽查 3 个链接可达。
- `gamedev-cheatsheet` 概念文件名/标题/链接只用 slug，不带编号（约定 18）。
- 新增 API 事实必须同时在 `topics/` 与该主题的 `raw-doc` 源页中可查；只有 topics 有、raw-doc 没有的，视为待核实。
- `gamedev-cheatsheet` 新增内容必须核对约定 15：只有自己的措辞，没有上游句子；源页链接在。
- 不要在 `references/` 下新增二进制、图片或大规模冗余文件：skill 会在安装时整体复制。
- 改 README 的内容时**两版一起改**，并确认文首互链仍在（约定 14；`pnpm verify` 会拦）。

## 来源与许可

- **`babylite`** 文档内容来自 Babylon.js 官方文档 https://doc.babylonjs.com/lite/
  （Apache-2.0 项目的公开文档），抓取快照时间为 2026-08-29；每页头部保留 `source:` 原始 URL。
  上游更新快于本快照，以官方文档为准；本 skill 的价值是**离线与检索速度**，不是权威性。
- **`gamedev-cheatsheet`** 概念出处为 Game Dev Cheat Sheet <https://gamedev-cheatsheet.com/>，
  作者 Nicolas Zullo，**无开放许可**：本仓库只收录自撰蒸馏与源链接，不转载原文（约定 15）。
  蒸馏所依据的页面抓取日期为 2026-12-18。
- 本仓库代码与整理内容以 MIT 许可发布（见 `LICENSE`）。
