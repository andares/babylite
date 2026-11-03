# 本 skill 的内容来源与维护方式

## 这是什么

`gamedev-cheatsheet` 是**自撰的蒸馏笔记**，覆盖游戏开发中 34 个高频概念（3D/渲染 8 · 手感 10 · 系统 9 · 性能 7）。
每个概念一个文件（`concepts/NN-*.md`），内容结构固定：

1. **要解决什么** —— 现象与判断标准；
2. **参数起点** —— 可直接拿来试的数值区间；
3. **实现骨架** —— 引擎无关伪代码 / JS，不是某个引擎的 API；
4. **坑** —— 常见错误与它们的后果；
5. **自检** —— 怎么验证改对了；
6. **相关概念** —— 同一问题链上的其它概念。

## 引擎对照层（`engines/`）

- `engines/compare.md`：34 个概念 → Unity / Godot 4 的 API 名对照与差异说明。
- `engines/unity.md` / `engines/godot.md`：C# 短例程（移动、土狼时间、射线、命中冻结、无敌帧、相机、对象池、
  状态机、防隧穿），以及各引擎特有坑。
- **未经编译验证**：仓库里没有 Unity / Godot 环境。版本基线 Unity 2022.3 LTS+ / Godot 4.3+ (.NET)，
  属性可能随版本变化，使用前按安装版本核对。这一层只解决"怎么接线"，数值与机制仍以 `concepts/` 为准。

## 数据来源与版权（重要）

- 概念清单、默认数值区间与视觉示例来自 **Game Dev Cheat Sheet** <https://gamedev-cheatsheet.com/>，
  作者 **Nicolas Zullo**（[@NicolasZu](https://x.com/NicolasZu)）。
- 该站点**没有开放许可**（无 LICENSE / CC 声明），因此本仓库**不转载它的文字、prompt 或图像**。
  这里写的是自己的归纳与实现骨架；每个概念文件末尾给出该概念的源页 URL，供查阅原文与交互式示例。
- 若上游作者给出授权，可把逐字快照正式纳入分发；在那之前保持"蒸馏 + 链接"的形态。

## 快照与时效

- 本 skill 蒸馏所依据的上游内容，抓取日期为 **2026-11-03**（34 个概念页）。
- 站点会更新（新增概念、调整数值），本仓库的笔记未必同步。
- **需要逐字原文时抓本地副本**（脚本随 skill 分发：`scripts/fetch-gamedev.mjs`；产物不入 git、不进 npm 包）：

```bash
node scripts/fetch-gamedev.mjs            # → skills/gamedev-cheatsheet/references/raw-doc/
node scripts/fetch-gamedev.mjs --check    # 只检查快照是否过期
```

  产物包含每页的 `title / source / section / number / fetched` 元信息与 `_nav-index.md`（34 行菜单索引），
  可 `grep` 全文；它是**个人参考副本**，不要在公开仓库或发布物里带上它。

## 维护本 skill

1. 重新蒸馏或新增概念：改 `concepts/NN-*.md`，并在 `INDEX.md` 增加一行（触发词 → 文件 → 源页）。
2. 同步刷新 `SKILL.md` 的 `metadata.docs-snapshot` 与本文件里的日期。
3. 跑 `pnpm verify`（校验链接、路径、版本、索引一致性）。
4. `raw-doc/` 永远不提交（见仓库根 `.gitignore`）。
