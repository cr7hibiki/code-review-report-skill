---
name: code-review-report
description: |
  Review git changes with a senior-engineer lens and output a single self-contained, human-friendly HTML report styled after Swiss International Style (strict 12-column grid, left-aligned Helvetica-family sans typography, pure black #000000 and white #ffffff with signal red #ff0000 as the only accent, zero border radius, no shadows, no decorative illustration, filterable index table and ledger notes). Covers SOLID/architecture, security and race conditions, error handling, performance, boundary conditions, and removal candidates, graded P0–P3 with file:line evidence and concrete fixes. Use this skill whenever the user asks for a code review, PR/branch/diff review, a review of uncommitted or staged changes, a pre-merge or pre-push check, or an HTML review report — including casual asks like "review my changes", "look over this diff", "审一下这次改动", "代码审查", "代码评审", "review 报告", "生成 HTML 审查报告". Default is review-only: inspect the diff, generate the HTML report, give a brief verdict, and wait before editing source files.
---

# Code Review Report（瑞士国际主义 · Swiss International Style）

本 skill 为**单文件自包含规范**：审查方法、设计契约与可直接套用的 HTML 报告骨架全部在本页中，不依赖外部脚本或网络资源。

**默认只做审查（review-only）**：先看改动、出报告、报结论；在用户看完发现并选定处理范围之前，**不要修改仓库源码**。

## 交付物

1. `code-review-report.html`（或用户指定的路径）—— 单文件离线 HTML 审查报告，零外部字体/脚本/图片/CDN，从 `file://` 直接打开即可阅读与交互。
2. 一段简短的聊天回复：**必须包含一个可点击的直达链接**（如 `[打开代码审查报告](file:///C:/abs/path/code-review-report.html)`），再给结论（`APPROVE` / `REQUEST_CHANGES` / `COMMENT`）、各级别数量、仅列出 P0/P1 阻断项（带 `path:line`），并询问下一步动作。

---

## 一、审查流程

### 1. 划定范围（Preflight）

在目标仓库执行只读命令，摸清真实改动：

```bash
git status -sb
git diff --stat
git diff --numstat
git diff
git diff --cached   # 暂存区同样属于本次审查
```

- **命名范围优先**：用户指定了分支、提交、范围、PR 或路径时，精确审查该范围（`git log --oneline <base>..<head>`、`git diff <base>...<head>`、`git diff -- <paths>`）。
- **无改动时**：检查暂存区与 `HEAD~1..HEAD`；若都为空，直接告知并向用户确认审查目标，绝不编造。
- **大 diff**（>500 行或 >20 文件）：按模块分组通读核心改动并扫描其余文件；在「审阅范围」里写明哪些文件已通读、哪些仅扫描，不可静默抽样。
- **未跟踪文件**：属于本次改动的新文件须一并阅读，并在范围中注明。
- **读上下游**：凡涉及签名、契约、权限、数据库 schema 或共享状态的变化，先搜调用方和类型定义再下结论。

### 2. 四轴审查清单

只报告**本次改动引入或暴露的问题**；与 diff 无关的存量问题只在「未覆盖与边界」记一句，不占 finding。

| 维度 | 核心排查点 | 关键追问 |
|---|---|---|
| **SOLID 与架构** | SRP 职责混杂、OCP 硬编码分支扩张、LSP 覆写违约、ISP 臃肿接口、DIP 直接耦合具体 IO；长函数、特征依恋、重复规则、为单一调用造的过度抽象 | 这个模块唯一的变更理由是什么？删掉这层抽象会不会更清晰？ |
| **安全与可靠性** | SQL/NoSQL/命令注入、XSS、SSRF、路径穿越、原型污染；缺失鉴权/RBAC、IDOR 越权、信任客户端字段；JWT 弱校验、硬编码密钥与日志泄漏 PII；**竞态（TOCTOU、先查后改无事务/行锁、共享可变状态、重试非幂等）**；外部调用缺超时/限流/资源释放 | 两个并发请求同时打到这里会怎样？不可信输入能直达查询、路径或 HTML 吗？ |
| **质量与边界** | 空 `catch`/吞异常、过宽捕获、错误响应泄漏内部堆栈、异步漏 `await`、半写入状态；**N+1 查询**、热路径重计算、无界集合/缓存、`SELECT *`、请求路径阻塞 IO；`null`/空数组解引用、`0`/`""`/`false` 误判、除零/金额浮点、越界与时区 | 失败时调用方知道吗？数据量 ×100 或传空值/0/负数会怎样？ |
| **清理与迭代** | 改动遗留的死代码、被取代的旧路径、永远为 false 的开关、弃用配置；按「立即可删（remove）」或「延后清理（defer，写清前置条件与验证方式）」分类 | `rg` 全仓确认是否还有动态/路由/导出引用？ |

**不报什么**：无关存量债、无规范依据的纯风格偏好、没有第二个用例的假想抽象、未确认却写成事实的猜测。

### 3. 严重度与结论口径

| 等级 | 图形刻度 | 含义（影响 × 可能性 × 影响面） | 处置 |
|---|---|---|---|
| **P0 阻断** | `■■■■` | 可利用安全漏洞、数据丢失/损坏、宕机或资损竞态 | 阻断合并 |
| **P1 高** | `■■■□` | 明确功能 bug、权限缺口、显著竞态、契约破坏、实测性能回退 | 合并前修复 |
| **P2 中** | `■■□□` | 有实际成本的设计/维护问题、低波及面边界 bug | 建议修复或排期 |
| **P3 低** | `■□□□` | 命名、小清理、可选可读性建议 | 可选 |

- **一根因一条**：同一根因引发的多处症状并入一条 finding 的「证据」，不拆条凑数。
- **四要素齐全**：真实 `path:line`、代码事实（`证据`）、受众与后果（`影响`）、可执行改法（`建议修复`，必要时附代码或 `diff` 片段）。
- **置信度诚实**：`高`（源码已坐实）/ `中`（依赖未完全追踪的运行时）/ `低`（需确认，并在修复里写清确认点）。
- **结论规则**：存在任意 P0/P1 → `REQUEST_CHANGES`（`建议修改后再合并`）；仅 P2/P3 且值得提醒 → `COMMENT`（`仅供评审参考`）；无阻断且可合并 → `APPROVE`（`可以合并`）。
- **零发现同样有价值**：没有跨过报告门槛的问题时，findings 留空并给 `APPROVE`，不要硬凑 P3。

---

## 二、报告设计契约（瑞士国际主义 · Swiss International Style）

报告采用瑞士国际主义网格版视觉，**美学让位于可读性**：

| 维度 | 规范 | 约束与原因 |
|---|---|---|
| **色彩与表面** | 纸面纯白 `#ffffff`；正文与栏线纯黑 `#000000`；信号红 `#ff0000` 作唯一强调色，仅用于编号、激活线、关键数据（P0 数字）与删除标记；浅灰 `#f0f0f0` 仅用于 hover 底色；栏线灰 `#d4d4d4` 用于行内分隔；镉黄 `#ffcc00` 仅作 `COMMENT` 结论色块；全站不出现渐变、阴影与半透明叠色 | 印刷级黑白对比；红只做点状强调，不与其它强调色同屏竞争 |
| **排版** | 全站无衬线：`'Helvetica Neue', Inter, Arial, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif`；仅 `400` 与 `700` 两档字重；层级由字号承担：`56px/700` 主标题、`32px/700` 章节标题、`20px/700` 发现标题、`15px/400` 正文、`11px/700/0.08em` 大写标签；全部左对齐，永不居中；代码用等宽栈并带 `"Microsoft YaHei"` 兜底 | 理性主义的字号跨度与客观信息层级；中文正文锐利可读 |
| **形状与焦点** | 所有块、按钮、输入框严格 `border-radius: 0px`；无阴影、无渐变、无装饰插画；分隔只用 `1px`/`2px` 黑线与 `#d4d4d4` 灰线，不用卡片框；键盘焦点统一 `2px solid #000000`，`outline-offset: 2px` | 结构本身即装饰；键盘与读屏友好 |
| **布局与组件** | 12 栏网格，栏间距 `24px`，页面上限 `1200px`，区块间距 `96px`，元素间距 `16px`。桌面顺序：**8 栏结论区（`11px` 大写 kicker + `56px` 主标题 + 副题 + 结论色块 + 摘要）+ 4 栏元信息与四格统计 → 通栏索引表（行高约 64px，左侧 2px 灰线，hover 变红线并浅灰底） → 逐条详录（按 `P0 → P3` 排序，顶部 `1px` 黑线分隔） → 审阅手记（范围表、四轴检查、验证边界、清理计划、分条手记）**；零发现时呈现大字 `APPROVE` 无阻断版块；窄屏按单栏纵向排布 | 首屏立见结论与数据；长报告可筛选、可折叠、可随手记注 |
| **交互反馈** | hover 只激活结构线（左侧/底部引导线变红、底色变 `#f0f0f0`），不做位移、不加阴影；筛选 chip 按下时底线加粗到 `3px` 并变红；选中条目左侧竖线变红 | 交互保持结构感，动效克制在 200ms 颜色过渡 |
| **非颜色冗余** | 严重度必配文字（`P0 阻断`…）+ 刻度符号（`■■■■`…）；检查状态必配符号（`✓`/`!`/`~`）+ 文字；结论必配英文代码（`APPROVE` / `COMMENT` / `REQUEST_CHANGES`）+ 中文说明 | 不以颜色作为唯一提示 |

### 可读性底线

报告不是用来炫耀纹饰的，读者应当能在 10 秒内回答「哪里有问题、为什么、怎么改」。因此：

- **结论先行**：每张发现卡片在标题后紧跟一句话摘要 `{{FINDING_SUMMARY_HTML}}`（1–2 句、尽量 ≤80 个汉字），说清「哪个对象 + 什么事实 + 什么后果 + 修复方向」；证据只是支撑，不要把整个推理过程堆在最前面。
- **收窄行宽**：正文 `.prose` 最大宽度 `42em`（约 40 个中文字符）、字号 `15px`、行高 `1.6`；不要再让长段落横跨 1000px 宽。
- **少即是多**：每条发现正文只保留「证据 / 影响 / 建议修复」三块，字段标签只用中文，不写英文双标、不加装饰圆点、不加横线框；发现块去掉外框与底色，块间以 `1px` 黑线分隔；分类与置信度改为标题行上的无边框灰字。
- **低优折叠**：`P3` 卡片除第一条外默认折叠；读者先看索引与摘要，需要时再展开细节。
- **标签降噪**：除严重度文字标注、下划线按钮与提示外不再给标签套框；卡片底部不重复展示标签。

---

## 三、HTML 报告骨架（复制并填充）

写报告时直接基于下方完整骨架生成目标 HTML 文件。**严禁保留任何 `{{...}}` 占位符，严禁引入外部 URL/CDN，所有代码与文本写入 HTML 前必须转义 `&` `<` `>` `"`。**

### 发现写作规范

- **标题**：写「对象 + 具体问题」，使用具体名词与动词，例如「优惠券查询把请求参数直接拼进 SQL」；不要写「存在安全隐患」「需要关注」这类空话。
- **一句话摘要 `{{FINDING_SUMMARY_HTML}}`**：1–2 句、尽量 ≤80 个汉字，依次说清事实与后果，最后给修复方向。它应当能独立读懂，不必依赖下面的证据。
- **证据 `{{EVIDENCE_HTML}}`**：只保留决定性问题成立的 1–2 个事实和必要的短代码片段；能用 `path:line` 说明的不要大段抄代码。每段尽量 ≤3 行。
- **影响 `{{IMPACT_HTML}}`**：写具体后果（谁会遇到、在什么调用路径下、损失什么），以及为什么是这个严重度；不要写笼统的「可能影响稳定性」。
- **建议修复 `{{FIX_HTML}}`**：给可直接执行的步骤；代码示例不超过约 15 行，放在模板自带的 snippet 代码块中，同一段代码只出现一次。
- 一段话里连续内联代码不要超过 3 处；长代码、改写 diff 一律放进 `.code-block`。宁可用短句与列表，也不要把多个结论塞进一整段。

### 占位符与填充规则

1. **排序与编号**：按 `P0 → P1 → P2 → P3` 稳定排序，依次编号 `F-01`、`F-02`…，对应卡片 `id="finding-1"`、`id="finding-2"`…。
2. **结论类 `{{ASSESSMENT_CLASS}}`**：`APPROVE` → `approve`（`可以合并`）；`REQUEST_CHANGES` → `request`（`建议修改后再合并`）；`COMMENT` → `comment`（`仅供评审参考`）。
3. **重复块**：
   - **索引行 `<tr class="register-row">`** 与 **详录卡片 `<article class="finding">`** 按发现数逐条复制；`data-search` 填入该条小写的「编号 + 标题 + 分类 + 路径 + 标签」，供即时搜索同时过滤表格和卡片。
   - **多路径**：同一发现有多个位置时，卡片里每个位置放一个独立 `<button type="button" class="path-chip" data-copy="路径">路径</button>`；索引表里每个位置放一个 `<span>路径</span>`。
   - **代码示例去重**：证据里的现有代码放 `EVIDENCE_HTML` 的 `.code-block`；修复示例放模板自带的 `.code-block`（`FIX_HTML` 只写说明与步骤，不要再嵌 `.code-block`），避免同一段代码在卡片里出现两次；没有示例时删除该 `code-block`。
   - **枚举占位符**：`{{CHECK_STATUS}}` 填 `clear` / `issues` / `partial`（分别配符号 `✓` / `!` / `~`）；`{{FILE_STATUS_CLASS}}` 填 `modified` / `added` / `deleted` / `renamed`，`{{FILE_STATUS_ZH}}` 填对应中文。
   - **代码块**：语言为 `diff` 时，对每一行先 HTML 转义，再将 `+` 行（非 `+++`）包 `<span class="diff-line diff-add">...</span>`、`-` 行（非 `---`）包 `<span class="diff-line diff-del">...</span>`、`@@` 行包 `<span class="diff-line diff-hunk">...</span>`，行间保留真实 `\n`（不要在 span 内放换行），确保一键复制保真。
   - **零发现（Clean Review）**：`<tbody>` 与详录卡片区留空，脚本会自动隐藏索引筛选控件与空表，并展开大字 `APPROVE` 无阻断版块（`.clean-plate`）。
   - **一句话摘要 `{{FINDING_SUMMARY_HTML}}`**：每条发现都必须填写；允许 `<code class="inline">` 与 `<strong>`，不要放整块 `div.code-block`。
   - **低优折叠**：`P3` 卡片在模板脚本里默认折叠（首条除外），无需手工写 `is-collapsed`；`P0`/`P1`/`P2` 保持展开，除非用户明确要求收起。
   - **文件表 / 检查维度 / 验证与边界 / 清理计划**：按实际内容增删行；没有清理计划时删除整个 `<div class="note-block" id="removal-block">...</div>`。

### 完整自包含 HTML 骨架

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>{{TITLE}} — Code Review</title>
<style>
:root{
  --ink:#000; --paper:#fff; --red:#ff0000; --yellow:#ffcc00;
  --rule:#d4d4d4; --hover:#f0f0f0; --muted:#555;
  --font-sans:'Helvetica Neue',Inter,Arial,'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans CJK SC',sans-serif;
  --font-mono:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,'PingFang SC','Microsoft YaHei',monospace;
  --page-max:1200px; --sec-gap:96px; --el-gap:16px; --col-gap:24px;
}
*{box-sizing:border-box}
[hidden]{display:none!important}
html{scroll-behavior:smooth}
body{
  margin:0; background:var(--paper); color:var(--ink);
  font-family:var(--font-sans); font-size:15px; line-height:1.5;
  -webkit-font-smoothing:antialiased; text-rendering:optimizeLegibility;
}
::selection{background:var(--ink);color:var(--paper)}
a{color:inherit}
#hero,#index,#findings,#notes,.finding{scroll-margin-top:64px}
a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{
  outline:2px solid var(--ink); outline-offset:2px;
}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.skip{position:absolute;left:-9999px;top:0;z-index:60;background:var(--paper);color:var(--ink);border:2px solid var(--ink);padding:8px 14px;font-size:13px}
.skip:focus{left:16px;top:10px}

/* Top bar */
.topbar{
  position:sticky; top:0; z-index:40;
  background:var(--paper); border-bottom:1px solid var(--ink);
}
.topbar-in{
  max-width:var(--page-max); margin:0 auto; padding:0 48px; height:48px;
  display:flex; align-items:center; justify-content:space-between; gap:16px;
}
.brand{
  display:inline-flex; align-items:center; gap:10px; min-width:0; text-decoration:none;
  font-size:11px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--ink);
}
.brand-mark{flex:none;width:10px;height:10px;background:var(--red)}
.brand-sub{color:var(--muted);letter-spacing:0;text-transform:none;font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.topnav{display:flex;align-items:center;gap:0;flex:none}
.topnav a{
  padding:12px; font-size:11px; font-weight:700; letter-spacing:.08em;
  text-transform:uppercase; color:var(--muted); text-decoration:none;
  border-bottom:2px solid transparent;
  transition:color 200ms ease,border-color 200ms ease;
}
.topnav a:hover{color:var(--ink)}
.topnav a.is-active{color:var(--ink);border-bottom-color:var(--red)}

/* Main layout: 12-column grid */
.wrap{max-width:var(--page-max);margin:0 auto;padding:64px 48px 96px}
.section{margin-top:var(--sec-gap);border-top:1px solid var(--ink);padding-top:24px}
.kicker{
  display:inline-flex; align-items:center; gap:8px;
  font-size:11px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--ink);
}
.kicker::before{content:"";width:24px;height:2px;background:var(--ink);flex:none}
.sec-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:24px}
.sec-title{margin:8px 0 0;font-size:32px;line-height:1.05;font-weight:700;letter-spacing:-.01em;color:var(--ink)}
.sec-title em{display:block;font-style:normal;margin-top:6px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.sec-meta{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}

/* Hero: 8 columns conclusion, 4 columns metadata and stats */
.hero{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:var(--col-gap);align-items:start}
.hero-lead{grid-column:span 8;min-width:0}
.hero-side{grid-column:span 4;min-width:0}
.hero-title{
  margin:16px 0 0; font-size:56px; line-height:1.02; font-weight:700;
  letter-spacing:-.02em; color:var(--ink); overflow-wrap:anywhere;
}
.hero-sub{margin:16px 0 0;font-size:20px;line-height:1.4;font-weight:400;color:var(--ink);max-width:32em}

/* Verdict color field */
.verdict{margin-top:32px;padding:24px;display:flex;align-items:flex-start;gap:16px}
.verdict-request{background:var(--red);color:var(--paper)}
.verdict-approve{background:var(--ink);color:var(--paper)}
.verdict-comment{background:var(--yellow);color:var(--ink)}
.verdict-mark{
  flex:none; width:32px; height:32px; display:grid; place-items:center;
  border:2px solid currentColor; font-family:var(--font-mono); font-size:16px; font-weight:700; line-height:1;
}
.verdict-title{margin:0;font-size:20px;font-weight:700;letter-spacing:.01em}
.verdict-note{margin:6px 0 0;font-size:15px;line-height:1.5;color:inherit}

/* Summary */
.summary-box{margin-top:32px}
.summary-text{margin:0;font-size:15px;line-height:1.6;color:var(--ink);max-width:42em}
.obs-list{margin:12px 0 0;padding-left:20px;font-size:15px;line-height:1.6;color:var(--ink)}
.obs-list li{margin:4px 0}
.obs-list li::marker{color:var(--ink)}

/* Properties */
.props{margin:0;padding:0;border-top:1px solid var(--ink);display:grid;gap:0}
.prop{display:flex;align-items:baseline;gap:16px;padding:10px 0;border-bottom:1px solid var(--rule);font-size:13px;min-width:0}
.prop dt{flex:none;width:56px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink)}
.prop dd{margin:0;min-width:0;color:var(--ink);overflow-wrap:anywhere}
.mono-val{font-family:var(--font-mono);font-size:12px;color:var(--ink)}

/* Stat strip */
.stat-row{
  margin-top:24px; display:grid; grid-template-columns:repeat(2,minmax(0,1fr));
  border-top:2px solid var(--ink); border-left:1px solid var(--rule);
}
.stat{
  display:flex; flex-direction:column; gap:8px; padding:16px;
  background:transparent; border:0; border-right:1px solid var(--rule); border-bottom:1px solid var(--rule);
  color:var(--ink); text-align:left; font-family:inherit; cursor:pointer;
  transition:background-color 200ms ease;
}
.stat:hover:not(:disabled){background:var(--hover)}
.stat.is-zero{opacity:.35;cursor:default}
.stat-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.stat-name{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.stat-pips{font-family:var(--font-mono);font-size:10px;letter-spacing:1px}
.stat-num{font-size:32px;line-height:1;font-weight:700;font-variant-numeric:tabular-nums}
.stat-P0:not(.is-zero) .stat-num{color:var(--red)}
.stat.is-active,.stat.is-active .stat-name,.stat.is-active .stat-num,.stat.is-active .stat-pips{color:var(--paper)}
.stat.is-active{background:var(--ink)}

/* Inline code & underline buttons */
code.inline{
  font-family:var(--font-mono); font-size:.85em; color:var(--ink);
  background:transparent; padding:0; border-bottom:1px solid var(--rule);
  overflow-wrap:anywhere; word-break:break-word;
}
.btn{
  display:inline-flex; align-items:center; gap:6px; min-height:28px; padding:4px 0;
  background:transparent; border:0; border-bottom:2px solid var(--ink); border-radius:0;
  color:var(--ink); font-family:inherit; font-size:11px; font-weight:700;
  letter-spacing:.08em; text-transform:uppercase; text-decoration:none; cursor:pointer; white-space:nowrap;
  transition:border-color 200ms ease,color 200ms ease;
}
.btn:hover{border-bottom-color:var(--red);color:var(--ink)}
.btn[aria-pressed="true"]{border-bottom-width:3px;border-bottom-color:var(--red)}
.btn.is-empty{opacity:.35}
.btn-quiet{border-bottom-color:var(--rule);color:var(--muted)}
.btn-quiet:hover{border-bottom-color:var(--red);color:var(--ink)}
.btn.is-copied{border-bottom-color:var(--red);color:var(--red)}
.chip-n{font-family:var(--font-mono);font-size:11px;color:var(--muted)}

/* Tags & severity labels (text only, no pills) */
.tag{
  display:inline-flex; align-items:center; gap:6px; padding:0; border:0;
  font-size:11px; font-weight:700; letter-spacing:.08em; white-space:nowrap; text-transform:uppercase;
}
.tag-neutral{color:var(--muted)}
.tag-P0{color:var(--red)}
.tag-P1,.tag-P2,.tag-P3{color:var(--ink)}
.pips{font-family:var(--font-mono);font-size:10px;letter-spacing:1px}
.note-mark{display:inline-block;width:8px;height:8px;background:var(--ink);vertical-align:middle;margin-left:6px}

/* Index list table */
.toolbar{display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap;margin-bottom:16px}
.filter-row{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.search-wrap{display:flex;align-items:center;gap:8px;flex:1 1 260px;max-width:360px}
.search-input{
  width:100%; height:32px; padding:0 8px; background:var(--paper); color:var(--ink);
  border:0; border-bottom:1px solid var(--ink); border-radius:0; font-family:inherit; font-size:13px;
}
.search-input::placeholder{color:var(--muted)}
.result-bar{
  display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap;
  margin-bottom:16px; font-size:11px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--muted);
}
.step-nav{display:inline-flex;align-items:center;gap:16px}
.table-wrap{overflow-x:auto;border-top:1px solid var(--ink)}
.register{width:100%;border-collapse:collapse;font-size:13px;line-height:1.5}
.register th{
  padding:12px 16px; text-align:left; font-size:11px; font-weight:700;
  letter-spacing:.08em; text-transform:uppercase; color:var(--ink);
  border-bottom:1px solid var(--ink); background:transparent; white-space:nowrap;
}
.register td{padding:16px;border-bottom:1px solid var(--rule);vertical-align:top;transition:background-color 200ms ease}
.register tbody tr:last-child td{border-bottom:0}
.register-row td:first-child{border-left:2px solid var(--rule)}
.register-row:hover td{background:var(--hover)}
.register-row:hover td:first-child,.register-row.is-current td:first-child{border-left-color:var(--red)}
.register-row.is-current td{background:var(--hover)}
.register-row.is-current .id-code{color:var(--red)}
.col-id{width:96px;white-space:nowrap}
.col-sev{width:160px;white-space:nowrap}
.col-cat{width:140px;white-space:nowrap;color:var(--muted);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.id-code{font-family:var(--font-sans);font-size:11px;font-weight:700;letter-spacing:.08em;color:var(--red);font-variant-numeric:tabular-nums}
.row-link{color:var(--ink);font-size:20px;font-weight:700;line-height:1.2;text-decoration:none}
.row-link:hover{text-decoration:underline;text-decoration-color:var(--red);text-underline-offset:4px}
.row-locs{margin-top:8px;display:flex;flex-wrap:wrap;gap:2px 8px;font-family:var(--font-mono);font-size:12px;color:var(--muted)}
.row-locs span+span::before{content:"·";margin-right:8px;color:var(--muted)}
.empty-bar{
  margin-top:16px; padding:16px 0; border-top:1px solid var(--rule); border-bottom:1px solid var(--rule);
  display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; font-size:13px;
}

/* Findings */
.filter-banner{
  margin-bottom:24px; padding:12px 0; border-top:1px solid var(--ink); border-bottom:1px solid var(--rule);
  display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; font-size:13px;
}
.finding{border-top:1px solid var(--ink);padding:24px 0 0;max-width:none}
.finding + .finding{margin-top:48px}
.finding-meta{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.finding .btn{border:0;border-bottom:1px solid transparent;padding:2px 0;min-height:24px;font-size:11px;font-weight:700;letter-spacing:.08em;color:var(--muted);background:transparent}
.finding .btn:hover{background:transparent;color:var(--ink);border-bottom-color:var(--ink)}
.finding .btn.is-copied{color:var(--red);border-bottom-color:var(--red)}
.finding .finding-id-btn{color:var(--red);font-family:var(--font-mono)}
.finding .finding-toggle{color:var(--muted)}
.finding.is-collapsed .finding-body,.finding.is-collapsed .finding-foot{display:none}
.finding-tags{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.finding-right{margin-left:auto;display:inline-flex;align-items:center;gap:12px}
.finding-title{
  margin:12px 0 0; font-size:20px; line-height:1.35;
  font-weight:700; color:var(--ink); overflow-wrap:anywhere;
}
.finding-summary{margin:12px 0 0;font-size:15px;line-height:1.6;color:var(--ink);max-width:44em}
.finding-locs{margin-top:12px;display:flex;flex-wrap:wrap;gap:12px}
.path-chip{
  display:inline-flex; align-items:center; padding:2px 0;
  background:transparent; border:0; border-bottom:2px solid var(--ink);
  color:var(--ink); font-family:var(--font-mono); font-size:12px; cursor:pointer;
  max-width:100%; overflow-wrap:anywhere; text-align:left;
  transition:border-color 200ms ease,color 200ms ease;
}
.path-chip:hover{color:var(--red);border-bottom-color:var(--red)}
.path-chip.is-copied{color:var(--red);border-bottom-color:var(--red)}

.finding-body{margin-top:24px}
.field + .field{margin-top:24px}
.field-label{
  margin:0 0 8px; display:block;
  font-family:var(--font-sans); font-size:11px; font-weight:700;
  letter-spacing:.08em; text-transform:uppercase; color:var(--ink);
}
.prose{font-size:15px;line-height:1.6;color:var(--ink);max-width:42em}
.prose p{margin:0 0 12px}
.prose p:last-child{margin-bottom:0}
.prose ul{margin:0 0 12px;padding-left:20px}
.prose li{margin:4px 0}
.prose li::marker{color:var(--ink)}

/* Code blocks */
.code-block{margin-top:16px;border-top:1px solid var(--ink);border-bottom:1px solid var(--rule);background:transparent}
.code-head{
  display:flex; align-items:center; justify-content:space-between; gap:12px;
  padding:8px 0; border-bottom:1px solid var(--rule);
  font-size:11px; color:var(--muted);
}
.code-head-l{display:flex;align-items:center;gap:8px;min-width:0}
.code-lang{font-family:var(--font-mono);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink)}
.code-cap{color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.code-pre{
  margin:0; padding:12px; overflow-x:auto;
  font-family:var(--font-mono); font-size:12.5px; line-height:1.6; color:var(--ink); white-space:pre; tab-size:2;
}
.code-pre::-webkit-scrollbar{height:6px}
.code-pre::-webkit-scrollbar-thumb{background:var(--rule)}
.diff-line{display:inline-block;min-width:calc(100% + 24px);margin:0 -12px;padding:0 12px}
.diff-add{background:var(--hover);color:var(--ink)}
.diff-del{color:var(--red)}
.diff-hunk{color:var(--muted)}

.finding-foot{
  margin-top:24px; display:flex; align-items:center; justify-content:flex-end; gap:16px; flex-wrap:wrap;
}
.card-nav{display:flex;align-items:center;gap:16px;margin-left:auto;flex-wrap:wrap}

/* Clean review plate: typographic APPROVE block */
.clean-plate{border-top:2px solid var(--ink);padding:24px 0 0;max-width:42em}
.clean-plate-title{margin:12px 0 0;font-size:56px;line-height:1;font-weight:700;letter-spacing:-.02em}
.clean-plate-body{margin:16px 0 0;font-size:15px;line-height:1.6;color:var(--ink)}

/* Notes, tables, checks, ledger notes */
.notes-grid{display:grid;gap:48px}
.note-h{
  margin:0 0 16px; font-size:20px; font-weight:700; color:var(--ink);
  display:flex; align-items:baseline; justify-content:space-between; gap:16px; flex-wrap:wrap;
}
.files-table{width:100%;border-collapse:collapse;font-size:13px}
.files-table th{
  padding:8px 8px 8px 0; text-align:left; font-size:11px; font-weight:700;
  letter-spacing:.08em; text-transform:uppercase; color:var(--ink);
  border-bottom:1px solid var(--ink); background:transparent;
}
.files-table td{padding:10px 8px 10px 0;border-bottom:1px solid var(--rule)}
.files-table tbody tr:last-child td{border-bottom:0}
.f-path{font-family:var(--font-mono);font-size:12px;overflow-wrap:anywhere}
.f-num{font-family:var(--font-mono);font-size:12px;text-align:right;white-space:nowrap;width:64px}
.files-table th.f-num{text-align:right}
.f-add{color:var(--ink);font-weight:700}
.f-del{color:var(--red);font-weight:700}
.f-zero{color:var(--muted)}
.f-status{display:inline;padding:0;border:0;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink)}
.f-status-added{color:var(--ink)}
.f-status-deleted{color:var(--red)}
.f-status-renamed{color:var(--muted)}

.check-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--ink)}
.check-item{display:flex;align-items:flex-start;gap:16px;padding:12px 0;border-bottom:1px solid var(--rule)}
.check-item:last-child{border-bottom:0}
.check-badge{
  flex:none; min-width:88px; padding:0; border:0;
  font-family:var(--font-sans); font-size:11px; font-weight:700;
  letter-spacing:.08em; text-transform:uppercase; text-align:left;
}
.check-clear{color:var(--ink)}
.check-issues{color:var(--red)}
.check-partial{color:var(--muted)}
.check-label{display:block;font-size:13px;font-weight:700;color:var(--ink)}
.check-note{display:block;margin-top:4px;font-size:13px;color:var(--muted)}

.verif-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
.verif-card{border:0;border-top:1px solid var(--ink);background:transparent;padding:16px 0 0}
.verif-title{margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink)}
.cmd-list{list-style:none;margin:0;padding:0;display:grid;gap:4px;font-family:var(--font-mono);font-size:12px}
.cmd-list li{display:flex;gap:8px;overflow-wrap:anywhere}
.cmd-list li::before{content:"$";color:var(--muted)}
.verif-list{margin:0;padding-left:18px;font-size:13px;line-height:1.6;color:var(--ink)}
.verif-list li::marker{color:var(--ink)}

.field-notes{border:0;border-top:1px solid var(--ink);background:transparent;padding:16px 0 0}
.fn-bar{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:12px}
.fn-select{
  height:32px; padding:0 8px; background:var(--paper); color:var(--ink);
  border:1px solid var(--ink); border-radius:0; font-family:inherit; font-size:13px;
}
.fn-hint{font-size:11px;color:var(--muted)}
.fn-area{
  width:100%; min-height:160px; padding:12px; resize:vertical;
  background:var(--paper); border:1px solid var(--ink); border-radius:0;
  color:var(--ink); font-family:var(--font-sans); font-size:15px; line-height:1.6;
}
.fn-area::placeholder{color:var(--muted)}

.colophon{
  margin-top:64px; padding-top:16px; border-top:1px solid var(--ink);
  display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;
  font-size:11px; color:var(--muted);
}
.colophon p{margin:0 0 4px}

/* Responsive */
@media (max-width:900px){
  .topbar-in{padding:0 24px}
  .wrap{padding:48px 24px 64px}
  .hero-lead,.hero-side{grid-column:span 12}
  .hero-title{font-size:40px}
  .section{margin-top:64px;padding-top:16px}
  .verif-grid{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:640px){
  .topbar-in{padding:0 16px}
  .brand-sub{display:none}
  .topnav a{padding:12px 8px}
  .wrap{padding:32px 16px 48px}
  .section{margin-top:48px}
  .hero-title{font-size:32px}
  .verdict{padding:16px}
  .verdict-title{font-size:16px}
  .search-wrap{max-width:none;flex:1 1 100%}
  .finding{padding:16px 0 0}
  .finding-title{font-size:18px}
  .register thead{display:none}
  .register,.register tbody,.register tr,.register td{display:block;width:100%}
  .table-wrap{border-top:1px solid var(--ink);overflow:visible}
  .register-row{border-top:1px solid var(--rule);border-left:2px solid var(--rule);padding:12px 16px}
  .register-row td{border:0;padding:2px 0;background:transparent}
  .register-row td:first-child{border-left:0}
  .register-row:hover{background:var(--hover)}
  .register-row:hover td,.register-row.is-current td{background:transparent}
  .register-row:hover,.register-row.is-current{border-left-color:var(--red)}
  .register-row.is-current{background:var(--hover)}
  .col-id,.col-sev,.col-cat{width:auto;white-space:normal}
  .clean-plate-title{font-size:40px}
}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *,*::before,*::after{transition:none!important}
}
@media print{
  .topbar,.skip,.toolbar,.step-nav,.filter-banner,.card-nav,.copy-btn,.field-notes,.colophon-top{display:none!important}
  .finding.is-collapsed .finding-body,.finding.is-collapsed .finding-foot{display:block!important}
  .finding{break-inside:avoid}
  body{background:#fff}
}
</style>
</head>
<body id="top">
<a class="skip" href="#main">跳到正文</a>

<header class="topbar">
  <div class="topbar-in">
    <a class="brand" href="#top"><span class="brand-mark" aria-hidden="true"></span><span>SWISS REVIEW</span><span class="brand-sub">/ {{TITLE}}</span></a>
    <nav class="topnav" aria-label="报告导航">
      <a href="#hero" data-sec="hero">概览</a>
      <a href="#index" data-sec="index">索引</a>
      <a href="#findings" data-sec="findings">详录</a>
      <a href="#notes" data-sec="notes">手记</a>
    </nav>
  </div>
</header>

<main id="main" class="wrap">

  <!-- 1. 首屏：8 栏结论区，4 栏元信息与四格统计 -->
  <section id="hero" class="hero" aria-labelledby="doc-title">
    <div class="hero-lead">
      <span class="kicker">CODE REVIEW · 审查报告</span>
      <h1 class="hero-title" id="doc-title">{{TITLE}}</h1>
      <p class="hero-sub">{{SUBTITLE}}</p>

      <div class="verdict verdict-{{ASSESSMENT_CLASS}}" role="note" aria-label="审查结论">
        <span class="verdict-mark" aria-hidden="true">{{ASSESSMENT_MARK}}</span>
        <div>
          <p class="verdict-title">{{ASSESSMENT_EN}} · {{ASSESSMENT_ZH}}</p>
          <p class="verdict-note">{{ASSESSMENT_NOTE}}</p>
        </div>
      </div>

      <div class="summary-box">
        <p class="summary-text">{{SUMMARY_HTML}}</p>
        <!-- 有关键观察时保留，否则删除 ul -->
        <ul class="obs-list">{{KEY_OBSERVATIONS_LI}}</ul>
      </div>
    </div>

    <aside class="hero-side">
      <dl class="props">
        <div class="prop"><dt>仓库</dt><dd><span class="mono-val">{{REPOSITORY}}</span></dd></div>
        <div class="prop"><dt>分支</dt><dd><span class="mono-val">{{BASE}} → {{BRANCH}}</span></dd></div>
        <div class="prop"><dt>提交</dt><dd><span class="mono-val">{{COMMIT}}</span></dd></div>
        <div class="prop"><dt>日期</dt><dd>{{GENERATED_AT}}</dd></div>
      </dl>

      <div class="stat-row" role="group" aria-label="按严重度筛选">
        <button type="button" class="stat stat-P0" data-stat-sev="P0"><span class="stat-top"><span class="stat-name">P0 阻断</span><span class="stat-pips" aria-hidden="true">■■■■</span></span><span class="stat-num">0</span></button>
        <button type="button" class="stat stat-P1" data-stat-sev="P1"><span class="stat-top"><span class="stat-name">P1 高</span><span class="stat-pips" aria-hidden="true">■■■□</span></span><span class="stat-num">0</span></button>
        <button type="button" class="stat stat-P2" data-stat-sev="P2"><span class="stat-top"><span class="stat-name">P2 中</span><span class="stat-pips" aria-hidden="true">■■□□</span></span><span class="stat-num">0</span></button>
        <button type="button" class="stat stat-P3" data-stat-sev="P3"><span class="stat-top"><span class="stat-name">P3 低</span><span class="stat-pips" aria-hidden="true">■□□□</span></span><span class="stat-num">0</span></button>
      </div>
    </aside>
  </section>

  <!-- 2. 通栏发现索引表 -->
  <section id="index" class="section" aria-labelledby="index-title">
    <div class="sec-head">
      <div>
        <span class="kicker">REGISTER · INDEX</span>
        <h2 class="sec-title" id="index-title">发现索引<em>Register</em></h2>
      </div>
      <span class="sec-meta" id="index-meta">可检索 · 联动详录</span>
    </div>

    <div id="index-controls">
      <div class="toolbar">
        <div class="filter-row" role="group" aria-label="严重度筛选">
          <button type="button" class="btn filter-chip" data-filter="all" aria-pressed="true">全部 <span class="chip-n">0</span></button>
          <button type="button" class="btn filter-chip" data-filter="P0" aria-pressed="false">P0 阻断 <span class="chip-n">0</span></button>
          <button type="button" class="btn filter-chip" data-filter="P1" aria-pressed="false">P1 高 <span class="chip-n">0</span></button>
          <button type="button" class="btn filter-chip" data-filter="P2" aria-pressed="false">P2 中 <span class="chip-n">0</span></button>
          <button type="button" class="btn filter-chip" data-filter="P3" aria-pressed="false">P3 低 <span class="chip-n">0</span></button>
        </div>
        <div class="search-wrap">
          <label class="sr-only" for="index-search">检索发现</label>
          <input id="index-search" class="search-input" type="search" placeholder="筛选标题、分类或路径…" autocomplete="off" spellcheck="false">
          <button type="button" id="index-clear" class="btn btn-quiet" hidden>清除</button>
        </div>
      </div>
      <div class="result-bar">
        <span id="index-count" aria-live="polite">显示 0 / 0 条</span>
        <div class="step-nav">
          <button type="button" id="step-prev" class="btn btn-quiet">← 上一条</button>
          <button type="button" id="step-next" class="btn btn-quiet">下一条 →</button>
        </div>
      </div>
    </div>

    <div class="table-wrap" id="index-table-wrap">
      <table class="register" id="index-table">
        <thead>
          <tr><th scope="col">编号</th><th scope="col">发现与位置</th><th scope="col">等级</th><th scope="col">分类</th></tr>
        </thead>
        <tbody>
          <!-- 每条发现复制一份 <tr>；零发现时留空 tbody -->
          <tr class="register-row" data-id="finding-1" data-severity="{{SEV}}" data-search="{{SEARCH_LOWER}}">
            <td class="col-id"><span class="id-code">F-01</span><span class="note-mark" hidden aria-label="已有手记"></span></td>
            <td>
              <a class="row-link" href="#finding-1">{{FINDING_TITLE}}</a>
              <div class="row-locs"><span>{{PATH_1}}</span></div>
            </td>
            <td class="col-sev"><span class="tag tag-{{SEV}}"><span class="pips" aria-hidden="true">{{SEV_PIPS}}</span>{{SEV}} · {{SEV_ZH}}</span></td>
            <td class="col-cat">{{CATEGORY}}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="empty-bar" id="index-empty" hidden>
      <span id="index-empty-text">没有匹配的发现。</span>
      <button type="button" class="btn" id="index-reset">清除筛选</button>
    </div>
  </section>

  <!-- 3. 逐条详录（零发现时自动展示大字 APPROVE 无阻断版块） -->
  <section id="findings" class="section" aria-labelledby="findings-title">
    <div class="sec-head">
      <div>
        <span class="kicker">PLATES · FINDINGS</span>
        <h2 class="sec-title" id="findings-title">逐条详录<em>Findings</em></h2>
      </div>
      <div class="step-nav">
        <span class="sec-meta" id="findings-meta">P0 → P3</span>
        <button type="button" class="btn btn-quiet" id="toggle-all" hidden>全部收起</button>
      </div>
    </div>

    <div class="filter-banner" id="filter-banner" hidden>
      <span id="filter-banner-text"></span>
      <button type="button" class="btn" id="findings-reset">显示全部</button>
    </div>

    <!-- 零发现无阻断版块（由脚本在 findings=0 时自动显现） -->
    <div class="clean-plate" id="clean-plate" hidden>
      <span class="kicker">CLEAR · APPROVE</span>
      <p class="clean-plate-title">APPROVE</p>
      <p class="clean-plate-body">未发现达到报告门槛的问题——这轮改动是否已补齐运行时与边界验证？本次审阅覆盖范围内未检出 P0–P3 级别缺陷。审阅范围、四轴检查覆盖与未验证边界记录在下方「审阅手记」中，合并前请结合测试与线上观测确认。</p>
    </div>

    <!-- 每条发现复制一份 <article>；零发现时删除示例 article -->
    <article class="finding" id="finding-1" data-severity="{{SEV}}" data-search="{{SEARCH_LOWER}}">
      <header>
        <div class="finding-tags">
          <span class="tag tag-{{SEV}}"><span class="pips" aria-hidden="true">{{SEV_PIPS}}</span>{{SEV}} · {{SEV_ZH}}</span>
          <span class="finding-meta">{{CATEGORY}}</span>
          <span class="finding-meta">置信度 {{CONFIDENCE_ZH}}</span>
          <div class="finding-right">
            <span class="note-mark" hidden aria-label="已有手记"></span>
            <button type="button" class="btn btn-quiet finding-id-btn" data-anchor="finding-1">F-01</button>
            <button type="button" class="btn btn-quiet finding-toggle" aria-expanded="true" aria-controls="fb-1">收起</button>
          </div>
        </div>
        <h3 class="finding-title">{{FINDING_TITLE}}</h3>
        <p class="finding-summary">{{FINDING_SUMMARY_HTML}}</p>
        <div class="finding-locs">
          <button type="button" class="path-chip" data-copy="{{PATH_1}}" title="点击复制路径">{{PATH_1}}</button>
        </div>
      </header>

      <div class="finding-body" id="fb-1">
        <div class="field">
          <h4 class="field-label">证据</h4>
          <div class="prose">{{EVIDENCE_HTML}}</div>
        </div>
        <div class="field field-impact">
          <h4 class="field-label">影响</h4>
          <div class="prose">{{IMPACT_HTML}}</div>
        </div>
        <div class="field field-fix">
          <h4 class="field-label">建议修复</h4>
          <div class="prose">
            {{FIX_HTML}}
            <!-- 有代码或 diff 示例时保留，否则删除 code-block -->
            <div class="code-block">
              <div class="code-head">
                <div class="code-head-l"><span class="code-lang">{{SNIPPET_LANG}}</span><span class="code-cap">{{SNIPPET_LABEL}}</span></div>
                <button type="button" class="btn btn-quiet copy-btn">复制</button>
              </div>
              <pre class="code-pre"><code>{{SNIPPET_CODE_ESCAPED}}</code></pre>
            </div>
          </div>
        </div>
      </div>

      <footer class="finding-foot">
        <div class="card-nav">
          <button type="button" class="btn btn-quiet jump-note" data-note-key="finding-1">记一条手记</button>
          <a class="btn btn-quiet" href="#index">↑ 索引</a>
          <!-- 首条省略上一条，末条省略下一条 -->
          <a class="btn btn-quiet" href="#finding-2">下一条 →</a>
        </div>
      </footer>
    </article>
  </section>

  <!-- 4. 审阅手记：范围、检查、边界、清理与分条手记 -->
  <section id="notes" class="section" aria-labelledby="notes-title">
    <div class="sec-head">
      <div>
        <span class="kicker">FIELD NOTES · LEDGER</span>
        <h2 class="sec-title" id="notes-title">审阅手记<em>Field Notes</em></h2>
      </div>
      <span class="sec-meta">范围 · 检查 · 边界</span>
    </div>

    <div class="notes-grid">
      <div class="note-block">
        <h3 class="note-h">审阅范围</h3>
        <p class="summary-text">{{SCOPE_SUMMARY_HTML}}</p>
        <div class="table-wrap" style="margin-top:12px">
          <table class="files-table">
            <thead><tr><th scope="col">文件</th><th scope="col">状态</th><th scope="col" class="f-num">+</th><th scope="col" class="f-num">−</th></tr></thead>
            <tbody>
              <tr><td class="f-path">{{FILE_PATH}}</td><td><span class="f-status f-status-{{FILE_STATUS_CLASS}}">{{FILE_STATUS_ZH}}</span></td><td class="f-num f-add">+{{ADDED}}</td><td class="f-num f-del">−{{REMOVED}}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="note-block">
        <h3 class="note-h">检查维度</h3>
        <ul class="check-list">
          <li class="check-item"><span class="check-badge check-{{CHECK_STATUS}}">{{CHECK_SYMBOL}} {{CHECK_ZH}}</span><div><span class="check-label">{{CHECK_LABEL}}</span><span class="check-note">{{CHECK_NOTE_HTML}}</span></div></li>
        </ul>
      </div>

      <div class="note-block">
        <h3 class="note-h">验证与边界</h3>
        <div class="verif-grid">
          <div class="verif-card">
            <h4 class="verif-title">已运行命令</h4>
            <ul class="cmd-list"><li>{{CMD_RAN}}</li></ul>
          </div>
          <div class="verif-card">
            <h4 class="verif-title">未覆盖与残余风险</h4>
            <ul class="verif-list"><li>{{LIMIT_ITEM}}</li></ul>
          </div>
        </div>
      </div>

      <!-- 若无清理计划，删除整个 removal-block -->
      <div class="note-block" id="removal-block">
        <h3 class="note-h">清理与迭代计划</h3>
        <div class="verif-card">{{REMOVAL_HTML}}</div>
      </div>

      <div class="note-block">
        <h3 class="note-h">评审手记本<span class="sec-meta">刷新后清空</span></h3>
        <div class="field-notes">
          <div class="fn-bar">
            <label class="sr-only" for="fn-select">选择手记条目</label>
            <select id="fn-select" class="fn-select"></select>
            <span class="fn-hint" id="fn-status">仅存于当前页面内存，刷新后清空；有内容条目将标记实心方块</span>
          </div>
          <textarea id="fn-area" class="fn-area" placeholder="在此记下与团队确认的决定、延后理由或待补测试…"></textarea>
        </div>
      </div>
    </div>

    <footer class="colophon">
      <div>
        <p>{{COLOPHON_META}}</p>
        <p>静态离线单文件 HTML · 瑞士国际主义网格版式（左对齐 · 无衬线 · 黑 / 白 / 红）。</p>
      </div>
      <a class="btn btn-quiet colophon-top" href="#top">↑ 回到顶部</a>
    </footer>
  </section>

</main>

<script>
(function () {
  "use strict";
  var qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rows = qa(".register-row");
  var cards = qa("article.finding");
  var total = rows.length;
  var input = document.getElementById("index-search");
  var clearBtn = document.getElementById("index-clear");
  var resetBtn = document.getElementById("index-reset");
  var findingsResetBtn = document.getElementById("findings-reset");
  var countEl = document.getElementById("index-count");
  var emptyEl = document.getElementById("index-empty");
  var emptyText = document.getElementById("index-empty-text");
  var controls = document.getElementById("index-controls");
  var tableWrap = document.getElementById("index-table-wrap");
  var cleanPlate = document.getElementById("clean-plate");
  var filterBanner = document.getElementById("filter-banner");
  var filterBannerText = document.getElementById("filter-banner-text");
  var toggleAllBtn = document.getElementById("toggle-all");
  var fnSelect = document.getElementById("fn-select");
  var fnArea = document.getElementById("fn-area");
  var state = { sev: "all", q: "", activeIdx: -1 };
  var notes = {};

  // 1. 统计同步（四格统计 + 筛选 chips 计数）
  var counts = { P0: 0, P1: 0, P2: 0, P3: 0 };
  rows.forEach(function (r) { var s = r.getAttribute("data-severity"); if (counts[s] != null) counts[s]++; });
  qa(".stat[data-stat-sev]").forEach(function (b) {
    var s = b.getAttribute("data-stat-sev"), n = counts[s] || 0;
    b.querySelector(".stat-num").textContent = String(n);
    b.classList.toggle("is-zero", n === 0);
    b.disabled = n === 0;
  });
  qa(".filter-chip").forEach(function (b) {
    var f = b.getAttribute("data-filter"), n = f === "all" ? total : (counts[f] || 0);
    var el = b.querySelector(".chip-n");
    if (el) el.textContent = String(n);
    b.classList.toggle("is-empty", f !== "all" && n === 0);
  });

  // 2. 复制工具
  function copyText(text, btn, okText) {
    var prev = btn.textContent;
    function done() {
      btn.classList.add("is-copied");
      if (okText) btn.textContent = okText;
      setTimeout(function () { btn.classList.remove("is-copied"); if (okText) btn.textContent = prev; }, 1400);
    }
    function fb() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.top = "-999px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fb); else fb();
  }

  // 3. 选中条目同步索引高亮与手记选择器
  function selectFindingByIdx(idx, scrollToCard) {
    if (!total) return;
    idx = ((idx % total) + total) % total;
    state.activeIdx = idx;
    var row = rows[idx];
    var id = row.getAttribute("data-id") || ("finding-" + (idx + 1));
    rows.forEach(function (r, i) { r.classList.toggle("is-current", i === idx); });
    if (fnSelect) { fnSelect.value = id; if (fnArea) fnArea.value = notes[id] || ""; }
    var card = document.getElementById(id);
    if (card && card.classList.contains("is-collapsed")) setCollapsed(card, false);
    if (scrollToCard && card && !card.hidden) card.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function setCollapsed(card, col) {
    card.classList.toggle("is-collapsed", col);
    var b = card.querySelector(".finding-toggle");
    if (b) { b.setAttribute("aria-expanded", col ? "false" : "true"); b.textContent = col ? "展开" : "收起"; }
  }
  function syncToggleAll() {
    if (!toggleAllBtn) return;
    var vis = cards.filter(function (c) { return !c.hidden; });
    toggleAllBtn.hidden = vis.length < 2;
    toggleAllBtn.textContent = vis.some(function (c) { return !c.classList.contains("is-collapsed"); }) ? "全部收起" : "全部展开";
  }

  // 4. 分条手记（仅当前页面内存，有内容标记为实心方块）
  (function initNotes() {
    if (!fnSelect || !fnArea) return;
    var opt0 = document.createElement("option");
    opt0.value = "overview"; opt0.textContent = "总览手记";
    fnSelect.appendChild(opt0);
    rows.forEach(function (r, i) {
      var o = document.createElement("option");
      var id = r.getAttribute("data-id") || ("finding-" + (i + 1));
      var code = (r.querySelector(".id-code") || {}).textContent || "";
      var ttl = (r.querySelector(".row-link") || {}).textContent || "";
      o.value = id; o.textContent = code + " · " + ttl.slice(0, 28);
      fnSelect.appendChild(o);
    });
    function refreshMarks() {
      rows.forEach(function (r) {
        var id = r.getAttribute("data-id"), has = !!(notes[id] && notes[id].trim());
        var g = r.querySelector(".note-mark"); if (g) g.hidden = !has;
        var c = document.getElementById(id);
        if (c) { var cg = c.querySelector(".note-mark"); if (cg) cg.hidden = !has; }
      });
    }
    fnSelect.addEventListener("change", function () { fnArea.value = notes[fnSelect.value] || ""; });
    fnArea.addEventListener("input", function () { notes[fnSelect.value] = fnArea.value; refreshMarks(); });
  })();

  // 5. 点击事件代理
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest(".copy-btn,.path-chip,.finding-id-btn,.finding-toggle,.jump-note,.row-link") : null;
    if (!t) return;
    if (t.classList.contains("copy-btn")) {
      var code = t.closest(".code-block").querySelector("pre code");
      if (code) copyText(code.textContent, t, "已复制");
    } else if (t.classList.contains("path-chip")) {
      copyText(t.getAttribute("data-copy") || t.textContent, t, null);
    } else if (t.classList.contains("finding-id-btn")) {
      var a = t.getAttribute("data-anchor");
      copyText(location.href.split("#")[0] + "#" + a, t, "已复制");
    } else if (t.classList.contains("finding-toggle")) {
      var card = t.closest("article.finding");
      if (card) { setCollapsed(card, !card.classList.contains("is-collapsed")); syncToggleAll(); }
    } else if (t.classList.contains("jump-note")) {
      var key = t.getAttribute("data-note-key");
      if (fnSelect && key) { fnSelect.value = key; fnArea.value = notes[key] || ""; }
      document.getElementById("notes").scrollIntoView({ behavior: "smooth", block: "end" });
      if (fnArea) fnArea.focus();
    } else if (t.classList.contains("row-link")) {
      var idx = rows.indexOf(t.closest(".register-row"));
      if (idx >= 0) selectFindingByIdx(idx, false);
    }
  });

  // 6. 顶栏滚动高亮
  var navLinks = qa(".topnav a[data-sec]");
  var secEls = ["hero", "index", "findings", "notes"].map(function (id) { return document.getElementById(id); });
  function updateSpy() {
    var active = "hero";
    secEls.forEach(function (el) { if (el && el.getBoundingClientRect().top <= 110) active = el.id; });
    navLinks.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("data-sec") === active); });
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { updateSpy(); ticking = false; });
  }, { passive: true });
  updateSpy();

  // 7. 零发现无阻断态 vs 筛选同步
  if (!total) {
    if (controls) controls.hidden = true;
    if (tableWrap) tableWrap.hidden = true;
    if (emptyEl) { emptyEl.hidden = false; emptyText.textContent = "本报告未记录任何发现。"; if (resetBtn) resetBtn.hidden = true; }
    if (cleanPlate) cleanPlate.hidden = false;
    var fm = document.getElementById("findings-meta"); if (fm) fm.textContent = "无阻断";
    var im = document.getElementById("index-meta"); if (im) im.textContent = "无记录";
    return;
  }

  function apply() {
    var q = state.q.trim().toLowerCase(), vis = 0;
    rows.forEach(function (r) {
      var ok = (state.sev === "all" || r.getAttribute("data-severity") === state.sev) && (!q || (r.getAttribute("data-search") || "").toLowerCase().indexOf(q) !== -1);
      r.hidden = !ok; if (ok) vis++;
    });
    cards.forEach(function (c) {
      var ok = (state.sev === "all" || c.getAttribute("data-severity") === state.sev) && (!q || (c.getAttribute("data-search") || "").toLowerCase().indexOf(q) !== -1);
      c.hidden = !ok;
    });
    var filtered = state.sev !== "all" || q !== "";
    countEl.textContent = "显示 " + vis + " / " + total + " 条";
    tableWrap.hidden = vis === 0;
    emptyEl.hidden = vis !== 0;
    if (resetBtn) resetBtn.hidden = vis !== 0;
    if (clearBtn) clearBtn.hidden = q === "";
    if (filterBanner && filterBannerText) {
      filterBanner.hidden = !filtered;
      if (filtered) {
        var parts = [];
        if (state.sev !== "all") parts.push("等级 " + state.sev);
        if (q) parts.push("关键词「" + state.q.trim() + "」");
        filterBannerText.textContent = "当前筛选（" + parts.join(" · ") + "）：显示 " + vis + " / " + total + " 条";
      }
    }
    qa(".filter-chip").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-filter") === state.sev ? "true" : "false"); });
    qa(".stat[data-stat-sev]").forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-stat-sev") === state.sev); });
    syncToggleAll();
  }

  function resetAll() { state.sev = "all"; state.q = ""; if (input) input.value = ""; apply(); }
  qa(".filter-chip").forEach(function (b) { b.addEventListener("click", function () { state.sev = b.getAttribute("data-filter"); apply(); }); });
  qa(".stat[data-stat-sev]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.disabled) return;
      var s = b.getAttribute("data-stat-sev");
      state.sev = state.sev === s ? "all" : s;
      apply();
      document.getElementById("index").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  if (input) input.addEventListener("input", function () { state.q = input.value; apply(); });
  if (clearBtn) clearBtn.addEventListener("click", function () { state.q = ""; input.value = ""; apply(); input.focus(); });
  if (resetBtn) resetBtn.addEventListener("click", resetAll);
  if (findingsResetBtn) findingsResetBtn.addEventListener("click", resetAll);
  if (toggleAllBtn) toggleAllBtn.addEventListener("click", function () {
    var vis = cards.filter(function (c) { return !c.hidden; });
    var anyOpen = vis.some(function (c) { return !c.classList.contains("is-collapsed"); });
    vis.forEach(function (c) { setCollapsed(c, anyOpen); });
    syncToggleAll();
  });
  var stepPrev = document.getElementById("step-prev"), stepNext = document.getElementById("step-next");
  if (stepPrev) stepPrev.addEventListener("click", function () { selectFindingByIdx(state.activeIdx <= 0 ? total - 1 : state.activeIdx - 1, true); });
  if (stepNext) stepNext.addEventListener("click", function () { selectFindingByIdx(state.activeIdx < 0 ? 0 : state.activeIdx + 1, true); });
  window.addEventListener("hashchange", function () {
    var h = location.hash.slice(1);
    var idx = rows.findIndex(function (r) { return r.getAttribute("data-id") === h; });
    if (idx >= 0) selectFindingByIdx(idx, false);
  });

  selectFindingByIdx(0, false);
  cards.forEach(function (c, i) { if (i > 0 && c.getAttribute("data-severity") === "P3") setCollapsed(c, true); });
  apply();
})();
</script>
</body>
</html>
```

---

## 四、产出前自检与回复格式

### 报告自检（写入 HTML 后逐项核对）

- **零残留与安全**：全文无未替换的 `{{...}}`；无外部 `http(s)://` 字体/脚本/图片；所有源码片段与文件名均已 HTML 转义（`<` → `&lt;` 等）。
- **数据一致**：索引表行数与详录卡片数一致；`data-id`、`href="#finding-N"`、`id="finding-N"` 一一对应；`data-search` 含小写标题、分类、路径与标签。
- **可读性**：每条卡片都有 `finding-summary` 一句话结论且不是空泛复述；正文没有超出 `.prose` 行宽限制；P3 折叠由脚本处理，没有手工制造额外框线。
- **诚实边界**：没跑测试或未安装依赖时如实写入「未覆盖与残余风险」，绝不假装执行过检查。

### 报告直达链接（强制）

生成报告文件后，聊天回复**第一行**必须给出一个可点击的 Markdown 链接，不能只写文件名：

```markdown
🔗 [打开代码审查报告](file:///ABS/PATH/code-review-report.html)
```

- 链接使用**绝对路径** + `file:///` 前缀：Windows 形如 `file:///C:/Users/you/project/code-review-report.html`；POSIX 形如 `file:///Users/you/project/code-review-report.html`。
- 路径包含空格时把空格写成 `%20`；默认文件名是 `code-review-report.html`，用户指定了别的路径就用实际路径。
- 如果会话不支持 `file://` 链接，仍保留 Markdown 链接，并在同一行末尾附上绝对路径行内代码作为兜底。
- 不要在报告生成前假装给出链接；链接必须指向实际存在的 HTML 文件。

### 聊天回复模板（简短，细节留给报告）

1. 第一行：`🔗 [打开代码审查报告](file:///ABS/PATH/code-review-report.html)`。
2. 结论（`APPROVE` / `REQUEST_CHANGES` / `COMMENT`）与各级别数量（如 `P0 ×1 · P1 ×2 · P2 ×3`）。
3. 仅列出 P0/P1 阻断项（每条一行：`path:line` + 标题）；若为静态审查则一句点明边界。
4. 询问下一步并**等待确认**：1）修复全部 / 2）仅修复 P0/P1 / 3）指定条号修复 / 4）暂不修改源码。
