# 20 · 有限状态机（Finite State Machine, FSM）

> 角色同一时刻只有一个状态，转移由 `(状态, 事件)` 表显式定义；表里没有的事件被忽略。
> 源页（含可视化示例）：https://gamedev-cheatsheet.com/concepts/state-machine/

## 要解决什么

- `isJumping / isAttacking / isDead` 一堆布尔同时为真，组合爆炸。
- 动作打断规则散落在各处 `if` 里，改一个动作就破坏另一个。
- 想加"受击不能攻击、空中不能闪避"这类规则时有地方可写。

## 参数起点

| 项 | 起点 | 说明 |
| --- | --- | --- |
| 状态 | 5–10 个（Idle/Move/Jump/Attack/Hit/Dead） | 太多考虑分层 |
| 转移表 | `transitions[state][event] = next` | 显式列出，未列出=忽略 |
| 钩子 | `enter / update / exit` | exit 里清计时与标志 |
| 拆分 | 移动与武器各一台机器 | 别把所有组合枚举成状态 |

## 实现骨架

```js
const next = transitions[current]?.[event]
if (next) {
  states[current].exit()
  current = next
  states[current].enter()
}

function update(dt) { states[current].update(dt) }
```

## 坑

- **把重要规则藏在布尔里**："能否攻击"既看状态又看若干 flag，最后没人说得清。
- **一台机器管所有维度**（移动+武器+动画）：状态数爆炸；正交维度拆成多台或分层。
- **转移表没覆盖"取消窗口"**：攻击后摇可被闪避取消之类的规则要显式建模。
- **enter/exit 不对称**：enter 里加的监听/计时，exit 没清 → 跨状态泄漏。
- **状态里直接写渲染逻辑**：状态只描述行为，视觉由表现层读状态决定。

## 自检

- 打印状态序列：任何时刻只有一个状态，且每次转移都能在表里找到来源。
- 非法事件不改变行为（例如空中按攻击）。
- 新增一个状态只需改表与钩子，不用改其他状态的代码。

## 相关概念

[15 输入缓冲](15-input-buffering.md) · [18 无敌帧](18-invincibility-frames.md) · [21 命中框](21-hitbox-hurtbox.md)
