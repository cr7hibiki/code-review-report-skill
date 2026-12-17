---
name: code-review-report
description: |
  Review git changes with a senior-engineer lens and output a single self-contained, human-friendly HTML report styled after Witchcore (midnight violet #0d0b14 paper, engraved gold #c9a74e hairlines, copper moth dial, cream serif typography, herb/sprout accents, filterable register and ruled field notes). Covers SOLID/architecture, security and race conditions, error handling, performance, boundary conditions, and removal candidates, graded P0–P3 with file:line evidence and concrete fixes. Use this skill whenever the user asks for a code review, PR/branch/diff review, a review of uncommitted or staged changes, a pre-merge or pre-push check, or an HTML review report — including casual asks like "review my changes", "look over this diff", "审一下这次改动", "代码审查", "代码评审", "review 报告", "生成 HTML 审查报告". Default is review-only: inspect the diff, generate the HTML report, give a brief verdict, and wait before editing source files.
---

# Code Review Report（巫术核心 · 夜间历书版）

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
| **P0 阻断** | `◆◆◆◆` | 可利用安全漏洞、数据丢失/损坏、宕机或资损竞态 | 阻断合并 |
| **P1 高** | `◆◆◆◇` | 明确功能 bug、权限缺口、显著竞态、契约破坏、实测性能回退 | 合并前修复 |
| **P2 中** | `◆◆◇◇` | 有实际成本的设计/维护问题、低波及面边界 bug | 建议修复或排期 |
| **P3 低** | `◆◇◇◇` | 命名、小清理、可选可读性建议 | 可选 |

- **一根因一条**：同一根因引发的多处症状并入一条 finding 的「证据」，不拆条凑数。
- **四要素齐全**：真实 `path:line`、代码事实（`证据`）、受众与后果（`影响`）、可执行改法（`建议修复`，必要时附代码或 `diff` 片段）。
- **置信度诚实**：`高`（源码已坐实）/ `中`（依赖未完全追踪的运行时）/ `低`（需确认，并在修复里写清确认点）。
- **结论规则**：存在任意 P0/P1 → `REQUEST_CHANGES`（`建议修改后再合并`）；仅 P2/P3 且值得提醒 → `COMMENT`（`仅供评审参考`）；无阻断且可合并 → `APPROVE`（`可以合并`）。
- **零发现同样有价值**：没有跨过报告门槛的问题时，findings 留空并给 `APPROVE`，不要硬凑 P3。

---

## 二、报告设计契约（巫术核心 · Witchcore）

报告采用暗色夜间历书视觉，**美学让位于可读性**：

| 维度 | 规范 | 约束与原因 |
|---|---|---|
| **色彩与表面** | 纸面 Midnight `#0d0b14`；盘后暗紫晕染 Deep Violet `#4a1942`；主文字奶白 `#f5e7cf`；黄铜副字 `#d4af69`；铜版细线 Gold `#c9a74e`（`1px solid rgba(201,167,78,0.4)`）；选中态 `rgba(201,167,78,0.15)`；紫晶 `#7b68ae` **仅用于月面阴影、悬停底色与手记横线，绝不用于小字**；草药绿 `#3d8b6e` 用于通过/修复语义；嫩芽绿 `#6bc15e` 仅低频用于 `+` 新增与有手记的菱形标记 | 高对比暗底奶白护眼可读；色彩克制有层次 |
| **排版** | 标题与衬线用 `'Cormorant Garamond', 'EB Garamond', Georgia, 'Songti SC', 'Noto Serif SC', 'STSong', serif`；短章标 `12px / 600 / 0.18em` 大写；中文标题整词排一行；代码用等宽栈并带 `"Microsoft YaHei"` 兜底，避免中文注释回退细宋体 | 保留历书铜版气质，同时确保中文正文与代码注释锐利 |
| **形状与焦点** | 所有刻线框、卡片、按钮严格 `border-radius: 0px`；仅月盘与状态圆点 `50%`；细刻线替代重阴影；键盘焦点统一 `2px solid #ffe0a6`，与选中态分开表达；禁止闪烁星点、禁止盘线穿过正文 | 几何克制，键盘与读屏友好 |
| **布局与组件** | 页面上限 `1072px`，区块间距 `56px`，元素间距 `24px`。桌面顺序：**左铜刻月盘（500×500 画布，双外圈 207/214，双交叉椭圆，28 刻度与旋转长菱形指针，月面明暗与月海点刻，盘底金线蚕蛾）+ 右摘要与统计 → 通栏可筛选索引表 → 逐条详录卡片 → 审阅手记（含 32px 浅紫横线分条手记，刷新清空）**；零发现时呈现 `180:250` 双拱框线刻版画 + 斜体清朗结语；窄屏按月盘 → 摘要 → 索引 → 详录 → 手记纵向排布 | 首屏立见结论与视觉锚点，长报告可筛选、可折叠、可随手记注 |
| **非颜色冗余** | 严重度必配菱形刻度（`◆◆◆◆`…）+ 文字；检查状态必配符号（`✓`/`!`/`~`）+ 文字；虚构刻度在盘底明示「审阅刻度示意 · 非真实天文月相」 | 不以颜色作为唯一提示，不宣称真实天文精度 |

---

### 可读性底线

报告不是用来炫耀纹饰的，读者应当能在 10 秒内回答「哪里有问题、为什么、怎么改」。因此：

- **结论先行**：每张发现卡片在标题后紧跟一句话摘要 `{{FINDING_SUMMARY_HTML}}`（1–2 句、尽量 ≤80 个汉字），说清「哪个对象 + 什么事实 + 什么后果 + 修复方向」；证据只是支撑，不要把整个推理过程堆在最前面。
- **收窄行宽**：正文 `.prose` 最大宽度 `42em`（约 40 个中文字符）、字号 `16.5px`、行高 `1.8`；不要再让长段落横跨 1000px 宽。
- **少即是多**：每条发现正文只保留「证据 / 影响 / 建议修复」三块，字段标签只用中文，不写英文双标、不加装饰圆点、不加横线框；卡片去掉外框与底色，只留左侧 `2px` 严重度刻线；分类与置信度改为标题行上的无边框灰字。
- **低优折叠**：`P3` 卡片除第一条外默认折叠；读者先看索引与摘要，需要时再展开细节。
- **标签降噪**：除严重度徽章、按钮与提示外不再给标签套框；卡片底部不重复展示标签。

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
2. **月盘状态 `data-phase`**：`APPROVE` 填 `full`（满月）；`COMMENT` 填 `waxing`（盈凸）；`REQUEST_CHANGES` 有 P0 填 `crescent`（亏残月），否则填 `waning`（下弦亏月）。
3. **结论类 `{{ASSESSMENT_CLASS}}`**：`APPROVE` → `approve`（`可以合并`）；`REQUEST_CHANGES` → `request`（`建议修改后再合并`）；`COMMENT` → `comment`（`仅供评审参考`）。
4. **重复块**：
   - **索引行 `<tr class="register-row">`** 与 **详录卡片 `<article class="finding">`** 按发现数逐条复制；`data-search` 填入该条小写的「编号 + 标题 + 分类 + 路径 + 标签」，供即时搜索同时过滤表格和卡片。
   - **多路径**：同一发现有多个位置时，卡片里每个位置放一个独立 `<button type="button" class="path-chip" data-copy="路径">路径</button>`；索引表里每个位置放一个 `<span>路径</span>`。
   - **代码示例去重**：证据里的现有代码放 `EVIDENCE_HTML` 的 `.code-block`；修复示例放模板自带的 `.code-block`（`FIX_HTML` 只写说明与步骤，不要再嵌 `.code-block`），避免同一段代码在卡片里出现两次；没有示例时删除该 `code-block`。
   - **枚举占位符**：`{{CHECK_STATUS}}` 填 `clear` / `issues` / `partial`（分别配符号 `✓` / `!` / `~`）；`{{FILE_STATUS_CLASS}}` 填 `modified` / `added` / `deleted` / `renamed`，`{{FILE_STATUS_ZH}}` 填对应中文。
   - **代码块**：语言为 `diff` 时，对每一行先 HTML 转义，再将 `+` 行（非 `+++`）包 `<span class="diff-line diff-add">...</span>`、`-` 行（非 `---`）包 `<span class="diff-line diff-del">...</span>`、`@@` 行包 `<span class="diff-line diff-hunk">...</span>`，行间保留真实 `\n`（不要在 span 内放换行），确保一键复制保真。
   - **零发现（Clean Review）**：`<tbody>` 与详录卡片区留空，脚本会自动隐藏索引筛选控件与空表，并展开 `180:250` 双拱框清朗版画。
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
<meta name="color-scheme" content="dark">
<title>{{TITLE}} — Code Review</title>
<style>
:root{
  --violet:#4a1942; --midnight:#0d0b14; --panel:#13101d; --code-bg:#090710;
  --gold:#c9a74e; --brass:#d4af69; --cream:#f5e7cf; --muted:#b8ac9c; --dim:#8c8175;
  --amethyst:#7b68ae; --herb:#3d8b6e; --herb-hi:#74c7a6; --sprout:#6bc15e;
  --p0-line:rgba(224,108,117,.65); --p0-bg:rgba(168,50,62,.20); --p0-ink:#f5a7ad;
  --p1-line:rgba(201,167,78,.65);  --p1-bg:rgba(201,167,78,.16); --p1-ink:#f2d68d;
  --p2-line:rgba(123,104,174,.65); --p2-bg:rgba(123,104,174,.20); --p2-ink:#d6ccf5;
  --p3-line:rgba(201,167,78,.28);  --p3-bg:rgba(245,231,207,.05); --p3-ink:#cbc0b1;
  --line:rgba(201,167,78,.40); --line-soft:rgba(201,167,78,.18);
  --sel-bg:rgba(201,167,78,.15); --hover-bg:rgba(123,104,174,.14); --focus:#ffe0a6;
  --font-serif:'Cormorant Garamond','EB Garamond',Georgia,'Songti SC','Noto Serif SC','STSong',serif;
  --font-body:Georgia,'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans CJK SC',sans-serif;
  --font-mono:'Cascadia Code','JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,'PingFang SC','Microsoft YaHei',monospace;
  --page-max:1072px; --sec-gap:56px; --el-gap:24px;
}
*{box-sizing:border-box}
[hidden]{display:none!important}
html{scroll-behavior:smooth}
body{
  margin:0; background:var(--midnight); color:var(--cream);
  font-family:var(--font-body); font-size:16px; line-height:1.68;
  -webkit-font-smoothing:antialiased; text-rendering:optimizeLegibility;
}
::selection{background:rgba(201,167,78,.28);color:var(--cream)}
a{color:inherit}
#hero,#index,#findings,#notes,.finding{scroll-margin-top:68px}
a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{
  outline:2px solid var(--focus); outline-offset:2px;
}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.skip{position:absolute;left:-9999px;top:0;z-index:60;background:var(--midnight);color:var(--cream);border:1px solid var(--gold);padding:8px 14px;font-size:13px}
.skip:focus{left:16px;top:10px}

/* Top engraved bar */
.topbar{
  position:sticky; top:0; z-index:40;
  background:rgba(13,11,20,.94); backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px);
  border-bottom:1px solid var(--line);
}
.topbar-in{
  max-width:var(--page-max); margin:0 auto; padding:0 24px; height:48px;
  display:flex; align-items:center; justify-content:space-between; gap:16px;
}
.brand{
  display:inline-flex; align-items:center; gap:10px; min-width:0; text-decoration:none;
  font-family:var(--font-serif); font-size:12px; font-weight:600;
  letter-spacing:.18em; text-transform:uppercase; color:var(--gold);
}
.brand-sub{color:var(--muted);letter-spacing:.04em;text-transform:none;font-family:var(--font-body);font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.topnav{display:flex;align-items:center;gap:4px;flex:none}
.topnav a{
  padding:6px 10px; font-size:12px; font-weight:600; letter-spacing:.12em;
  color:var(--muted); text-decoration:none; border-bottom:1px solid transparent;
  transition:background-color 150ms ease,color 150ms ease,border-color 150ms ease;
}
.topnav a:hover{background:var(--hover-bg);color:var(--cream)}
.topnav a.is-active{color:var(--gold);border-bottom-color:var(--gold);background:var(--sel-bg)}

/* Main layout */
.wrap{max-width:var(--page-max);margin:0 auto;padding:40px 24px 80px}
.section{margin-top:var(--sec-gap);padding-top:var(--sec-gap);border-top:1px solid var(--line)}
.kicker{
  display:inline-flex; align-items:center; gap:8px;
  font-family:var(--font-serif); font-size:12px; font-weight:600;
  letter-spacing:.18em; text-transform:uppercase; color:var(--gold);
}
.sec-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:var(--el-gap)}
.sec-title{margin:4px 0 0;font-family:var(--font-serif);font-size:34px;line-height:1.25;font-weight:400;color:var(--cream)}
.sec-title em{font-style:italic;color:var(--brass);font-size:22px;margin-left:10px}
.sec-meta{font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}

/* Hero: left moth dial, right ledger */
.hero{display:grid;grid-template-columns:minmax(280px,420px) minmax(0,1fr);gap:40px;align-items:center}
.dial-col{display:flex;flex-direction:column;align-items:center}
.dial-frame{width:100%;max-width:410px;position:relative}
.dial-svg{display:block;width:100%;height:auto}
#dial-needle{transition:transform 260ms ease}
.dial-caption{
  margin-top:8px; width:100%; max-width:410px; padding-top:8px;
  border-top:1px solid var(--line-soft);
  display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;
  font-size:12px; color:var(--muted);
}
.dial-readout{font-family:var(--font-mono);color:var(--brass);font-size:12px}

.hero-title{
  margin:8px 0 0; font-family:var(--font-serif); font-size:44px; line-height:1.12;
  font-weight:400; letter-spacing:-.02em; color:var(--cream); overflow-wrap:anywhere;
}
.hero-sub{margin:8px 0 0;font-family:var(--font-serif);font-style:italic;font-size:21px;line-height:1.35;color:var(--brass)}

/* Verdict engraving box */
.verdict{
  margin-top:20px; padding:16px; border:1px solid var(--line); background:var(--panel);
  display:flex; align-items:flex-start; gap:14px;
}
.verdict-mark{
  flex:none; width:28px; height:28px; display:grid; place-items:center;
  border:1px solid var(--line); font-family:var(--font-mono); font-size:13px; font-weight:600;
}
.verdict-request{border-color:var(--p0-line);background:var(--p0-bg)}
.verdict-request .verdict-mark{border-color:var(--p0-line);color:var(--p0-ink)}
.verdict-request .verdict-title{color:var(--p0-ink)}
.verdict-approve{border-color:rgba(61,139,110,.7);background:rgba(61,139,110,.15)}
.verdict-approve .verdict-mark{border-color:rgba(107,193,94,.7);color:var(--sprout)}
.verdict-approve .verdict-title{color:var(--herb-hi)}
.verdict-comment{border-color:var(--p1-line);background:var(--p1-bg)}
.verdict-comment .verdict-mark{border-color:var(--p1-line);color:var(--p1-ink)}
.verdict-comment .verdict-title{color:var(--p1-ink)}
.verdict-title{margin:0;font-size:14px;font-weight:600;letter-spacing:.08em}
.verdict-note{margin:4px 0 0;font-size:15px;line-height:1.6;color:var(--cream)}

/* Properties grid */
.props{
  margin:20px 0 0; padding:14px 0; border-top:1px solid var(--line-soft); border-bottom:1px solid var(--line-soft);
  display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px 24px;
}
.prop{display:flex;align-items:baseline;gap:12px;min-width:0;font-size:13.5px}
.prop dt{flex:none;width:48px;font-family:var(--font-serif);font-size:12px;font-weight:600;letter-spacing:.12em;color:var(--gold)}
.prop dd{margin:0;min-width:0;color:var(--cream);overflow-wrap:anywhere}
.mono-val{font-family:var(--font-mono);font-size:12.5px;color:var(--cream)}

/* Summary & stat strip */
.summary-box{margin-top:20px}
.summary-text{margin:0;font-size:16px;line-height:1.72;color:var(--cream)}
.obs-list{margin:12px 0 0;padding-left:20px;font-size:15px;line-height:1.7;color:var(--cream)}
.obs-list li{margin:5px 0}
.obs-list li::marker{color:var(--gold)}

.stat-row{
  margin-top:20px; display:grid; grid-template-columns:repeat(4,minmax(0,1fr));
  border:1px solid var(--line); background:var(--panel);
}
.stat{
  display:flex; flex-direction:column; gap:4px; padding:12px 14px;
  background:transparent; border:0; border-right:1px solid var(--line-soft);
  color:var(--cream); text-align:left; font-family:inherit; cursor:pointer;
  transition:background-color 150ms ease,border-color 150ms ease;
}
.stat:last-child{border-right:0}
.stat:hover:not(:disabled){background:var(--hover-bg)}
.stat.is-active{background:var(--sel-bg);box-shadow:inset 0 2px 0 var(--gold),inset 0 -2px 0 var(--gold)}
.stat.is-zero{opacity:.42;cursor:default}
.stat-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
.stat-name{font-size:12px;font-weight:600;letter-spacing:.08em;color:var(--muted)}
.stat-pips{font-size:10px;letter-spacing:1px}
.stat-num{font-family:var(--font-serif);font-size:30px;line-height:1.1;font-weight:400;font-variant-numeric:tabular-nums}
.stat-P0:not(.is-zero) .stat-num,.stat-P0 .stat-pips{color:var(--p0-ink)}
.stat-P1:not(.is-zero) .stat-num,.stat-P1 .stat-pips{color:var(--p1-ink)}
.stat-P2:not(.is-zero) .stat-num,.stat-P2 .stat-pips{color:var(--p2-ink)}
.stat-P3 .stat-pips{color:var(--p3-ink)}

/* Inline code & engraved buttons */
code.inline{
  font-family:var(--font-mono); font-size:.84em; color:#f1dfbc;
  background:rgba(245,231,207,.07); border:0;
  padding:1px 4px; overflow-wrap:anywhere; word-break:break-word;
}
.btn{
  display:inline-flex; align-items:center; gap:6px; min-height:32px; padding:5px 12px;
  background:transparent; border:1px solid var(--line); border-radius:0;
  color:var(--cream); font-family:inherit; font-size:12.5px; font-weight:600;
  letter-spacing:.06em; text-decoration:none; cursor:pointer; white-space:nowrap;
  transition:background-color 150ms ease,border-color 150ms ease,color 150ms ease;
}
.btn:hover{background:var(--hover-bg);border-color:var(--gold)}
.btn[aria-pressed="true"]{background:var(--sel-bg);border-color:var(--gold);color:var(--focus);box-shadow:inset 0 1px 0 var(--gold),inset 0 -1px 0 var(--gold)}
.btn.is-empty{opacity:.42}
.btn-quiet{border-color:var(--line-soft);color:var(--muted);font-weight:400}
.btn-quiet:hover{color:var(--cream)}
.btn.is-copied{border-color:var(--sprout);color:var(--sprout);background:rgba(61,139,110,.16)}
.chip-n{font-family:var(--font-mono);font-size:11.5px;color:var(--brass)}

/* Tags & severity badges */
.tag{
  display:inline-flex; align-items:center; gap:6px; padding:2px 8px;
  border:1px solid var(--line-soft); font-size:12px; font-weight:600;
  letter-spacing:.04em; white-space:nowrap;
}
.tag-neutral{background:rgba(245,231,207,.04);color:var(--muted)}
.tag-P0{background:var(--p0-bg);border-color:var(--p0-line);color:var(--p0-ink)}
.tag-P1{background:var(--p1-bg);border-color:var(--p1-line);color:var(--p1-ink)}
.tag-P2{background:var(--p2-bg);border-color:var(--p2-line);color:var(--p2-ink)}
.tag-P3{background:var(--p3-bg);border-color:var(--p3-line);color:var(--p3-ink)}
.pips{font-size:10px;letter-spacing:1px}
.note-gem{
  display:inline-block; width:7px; height:7px; background:var(--sprout);
  transform:rotate(45deg); vertical-align:middle; margin-left:6px;
}

/* Index register */
.toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.filter-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.search-wrap{display:flex;align-items:center;gap:6px;flex:1 1 240px;max-width:340px}
.search-input{
  width:100%; height:34px; padding:0 12px; background:var(--panel); color:var(--cream);
  border:1px solid var(--line); border-radius:0; font-family:inherit; font-size:13.5px;
}
.search-input::placeholder{color:var(--dim)}
.result-bar{
  display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;
  margin-bottom:12px; font-size:12.5px; color:var(--muted);
}
.step-nav{display:inline-flex;align-items:center;gap:6px}
.table-wrap{overflow-x:auto;border:1px solid var(--line);background:var(--panel)}
.register{width:100%;border-collapse:collapse;font-size:14.5px;line-height:1.5}
.register th{
  padding:10px 14px; text-align:left; font-family:var(--font-serif); font-size:12px; font-weight:600;
  letter-spacing:.14em; text-transform:uppercase; color:var(--gold);
  border-bottom:1px solid var(--line); background:rgba(74,25,66,.22); white-space:nowrap;
}
.register td{padding:12px 14px;border-bottom:1px solid var(--line-soft);vertical-align:top}
.register tbody tr:last-child td{border-bottom:0}
.register-row{transition:background-color 150ms ease}
.register-row:hover td{background:var(--hover-bg)}
.register-row.is-current td{background:var(--sel-bg);box-shadow:inset 0 1px 0 var(--gold),inset 0 -1px 0 var(--gold)}
.register-row.is-current .id-code{color:var(--focus);font-weight:700}
.col-id{width:76px;white-space:nowrap}
.col-sev{width:144px;white-space:nowrap}
.col-cat{width:124px;white-space:nowrap;color:var(--muted);font-size:13.5px}
.id-code{font-family:var(--font-mono);font-size:12.5px;color:var(--brass)}
.row-link{color:var(--cream);font-weight:600;text-decoration:none}
.row-link:hover{color:var(--focus);text-decoration:underline;text-underline-offset:4px}
.row-locs{margin-top:4px;display:flex;flex-wrap:wrap;gap:2px 8px;font-family:var(--font-mono);font-size:12px;color:var(--muted)}
.row-locs span+span::before{content:"·";margin-right:8px;color:var(--gold);opacity:.6}
.empty-bar{
  margin-top:12px; padding:14px 16px; border:1px solid var(--line); background:var(--panel);
  display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; font-size:14.5px;
}

/* Findings cards */
.filter-banner{
  margin-bottom:20px; padding:10px 14px; border:1px solid var(--line); background:var(--sel-bg);
  display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; font-size:13.5px;
}
.finding{
  border:0; border-left:2px solid var(--gold);
  background:transparent; padding:0 0 0 20px; max-width:820px;
}
.finding[data-severity="P0"]{border-left-color:var(--p0-ink)}
.finding[data-severity="P1"]{border-left-color:var(--gold)}
.finding[data-severity="P2"]{border-left-color:var(--amethyst)}
.finding[data-severity="P3"]{border-left-color:var(--dim)}
.finding + .finding{margin-top:28px}
.finding-meta{font-size:13px;color:var(--muted)}
.finding .btn{border:0;padding:2px 4px;min-height:24px;font-size:12.5px;font-weight:500;letter-spacing:.02em;color:var(--muted);background:transparent}
.finding .btn:hover{background:transparent;color:var(--cream)}
.finding .btn.is-copied{color:var(--sprout);background:rgba(61,139,110,.16)}
.finding .finding-id-btn{font-family:var(--font-mono);font-size:12px;color:var(--brass)}
.finding .finding-toggle{color:var(--muted)}
.finding.is-collapsed .finding-body,.finding.is-collapsed .finding-foot{display:none}
.finding-tags{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.finding-right{margin-left:auto;display:inline-flex;align-items:center;gap:6px}
.finding-title{
  margin:10px 0 0; font-family:var(--font-serif); font-size:22px; line-height:1.4;
  font-weight:400; color:var(--cream); overflow-wrap:anywhere;
}
.finding-summary{margin:10px 0 0;font-size:17px;line-height:1.65;color:var(--cream);max-width:44em}
.finding-locs{margin-top:10px;display:flex;flex-wrap:wrap;gap:8px}
.path-chip{
  display:inline-flex; align-items:center; padding:1px 0;
  background:transparent; border:0; border-bottom:1px dashed rgba(201,167,78,.35);
  color:var(--brass); font-family:var(--font-mono); font-size:12.5px; cursor:pointer;
  max-width:100%; overflow-wrap:anywhere; text-align:left;
  transition:color 150ms ease,border-color 150ms ease;
}
.path-chip:hover{color:var(--cream);border-bottom-color:var(--gold)}
.path-chip.is-copied{border-bottom-color:var(--sprout);color:var(--sprout)}

.finding-body{margin-top:16px}
.field + .field{margin-top:22px}
.field-label{
  margin:0 0 6px; display:block;
  font-family:var(--font-body); font-size:13px; font-weight:700;
  letter-spacing:.04em; color:var(--brass);
}
.prose{font-size:16.5px;line-height:1.8;color:var(--cream);max-width:42em}
.prose p{margin:0 0 10px}
.prose p:last-child{margin-bottom:0}
.prose ul{margin:0 0 10px;padding-left:20px}
.prose li{margin:4px 0}
.prose li::marker{color:var(--gold)}

/* Code blocks */
.code-block{margin-top:12px;border:1px solid var(--line-soft);background:var(--code-bg)}
.code-head{
  display:flex; align-items:center; justify-content:space-between; gap:12px;
  padding:6px 10px 6px 14px; border-bottom:1px solid var(--line-soft);
  background:transparent; font-size:12px; color:var(--muted);
}
.code-head-l{display:flex;align-items:center;gap:8px;min-width:0}
.code-lang{font-family:var(--font-mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--gold)}
.code-cap{color:var(--cream);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.code-pre{
  margin:0; padding:12px 14px; overflow-x:auto;
  font-family:var(--font-mono); font-size:13px; line-height:1.62; color:var(--cream); white-space:pre; tab-size:2;
}
.code-pre::-webkit-scrollbar{height:6px}
.code-pre::-webkit-scrollbar-thumb{background:rgba(201,167,78,.35)}
.diff-line{display:inline-block;min-width:calc(100% + 28px);margin:0 -14px;padding:0 14px}
.diff-add{background:rgba(61,139,110,.22);color:#9be692}
.diff-del{background:rgba(168,50,62,.24);color:#f5a7ad}
.diff-hunk{color:var(--p2-ink)}

.finding-foot{
  margin-top:16px; display:flex; align-items:center; justify-content:flex-end; gap:12px; flex-wrap:wrap;
}
.card-nav{display:flex;align-items:center;gap:6px;margin-left:auto;flex-wrap:wrap}

/* Clean review Arcana Plate (180:250 double arch engraving) */
.arcana-clean{
  border:1px solid var(--line); background:var(--panel); padding:28px;
  display:grid; grid-template-columns:180px minmax(0,1fr); gap:32px; align-items:center;
}
.arcana-svg{display:block;width:180px;height:250px}
.arcana-quote{
  margin:8px 0 0; font-family:var(--font-serif); font-style:italic;
  font-size:24px; line-height:1.45; color:var(--brass);
}
.arcana-body{margin:12px 0 0;font-size:15.5px;line-height:1.7;color:var(--cream)}

/* Notes, tables, checks, ruled field notes */
.notes-grid{display:grid;gap:32px}
.note-h{
  margin:0 0 12px; font-family:var(--font-serif); font-size:22px; font-weight:400; color:var(--cream);
  display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;
}
.files-table{width:100%;border-collapse:collapse;font-size:13.5px}
.files-table th{
  padding:8px 12px; text-align:left; font-family:var(--font-serif); font-size:12px; font-weight:600;
  letter-spacing:.12em; color:var(--gold); border-bottom:1px solid var(--line); background:rgba(74,25,66,.20);
}
.files-table td{padding:9px 12px;border-bottom:1px solid var(--line-soft)}
.files-table tbody tr:last-child td{border-bottom:0}
.f-path{font-family:var(--font-mono);font-size:12.5px;overflow-wrap:anywhere}
.f-num{font-family:var(--font-mono);font-size:12.5px;text-align:right;white-space:nowrap;width:64px}
.files-table th.f-num{text-align:right}
.f-add{color:var(--sprout);font-weight:600}
.f-del{color:var(--p0-ink);font-weight:600}
.f-zero{color:var(--dim)}
.f-status{display:inline-block;padding:1px 7px;border:1px solid var(--line-soft);font-size:11.5px;color:var(--muted)}
.f-status-added{border-color:rgba(107,193,94,.55);color:var(--sprout);background:rgba(61,139,110,.16)}
.f-status-deleted{border-color:var(--p0-line);color:var(--p0-ink);background:var(--p0-bg)}
.f-status-renamed{border-color:var(--p2-line);color:var(--p2-ink);background:var(--p2-bg)}

.check-list{list-style:none;margin:0;padding:0;border:1px solid var(--line);background:var(--panel)}
.check-item{display:flex;align-items:flex-start;gap:14px;padding:12px 16px;border-bottom:1px solid var(--line-soft)}
.check-item:last-child{border-bottom:0}
.check-badge{
  flex:none; min-width:96px; padding:2px 8px; border:1px solid var(--line-soft);
  font-family:var(--font-mono); font-size:12px; font-weight:600; text-align:center;
}
.check-clear{border-color:rgba(61,139,110,.7);color:var(--herb-hi);background:rgba(61,139,110,.16)}
.check-issues{border-color:var(--p0-line);color:var(--p0-ink);background:var(--p0-bg)}
.check-partial{border-color:var(--p1-line);color:var(--p1-ink);background:var(--p1-bg)}
.check-label{display:block;font-weight:600;color:var(--cream)}
.check-note{display:block;margin-top:2px;font-size:14px;color:var(--muted)}

.verif-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.verif-card{border:1px solid var(--line);background:var(--panel);padding:16px}
.verif-title{margin:0 0 8px;font-family:var(--font-serif);font-size:12px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--gold)}
.cmd-list{list-style:none;margin:0;padding:0;display:grid;gap:5px;font-family:var(--font-mono);font-size:12.5px}
.cmd-list li{display:flex;gap:8px;overflow-wrap:anywhere}
.cmd-list li::before{content:"$";color:var(--gold)}
.verif-list{margin:0;padding-left:18px;font-size:14px;line-height:1.68;color:var(--cream)}
.verif-list li::marker{color:var(--gold)}

/* Ruled field notes (32px amethyst horizontal rules, >=18px text, session-only) */
.field-notes{border:1px solid var(--line);background:var(--panel);padding:20px}
.fn-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.fn-select{
  height:34px; padding:0 10px; background:var(--midnight); color:var(--cream);
  border:1px solid var(--line); border-radius:0; font-family:inherit; font-size:13.5px;
}
.fn-hint{font-size:12.5px;color:var(--muted)}
.fn-area{
  width:100%; min-height:160px; padding:0 10px; resize:vertical;
  background-color:var(--midnight);
  background-image:repeating-linear-gradient(to bottom,transparent 0,transparent 31px,rgba(123,104,174,.32) 31px,rgba(123,104,174,.32) 32px);
  background-attachment:local;
  border:1px solid var(--line-soft); border-radius:0;
  color:var(--cream); font-family:var(--font-serif); font-size:18px; line-height:32px;
}
.fn-area::placeholder{color:var(--dim);font-style:italic}

.colophon{
  margin-top:48px; padding-top:16px; border-top:1px solid var(--line);
  display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;
  font-size:12.5px; color:var(--muted);
}
.colophon p{margin:0 0 3px}

/* Responsive */
@media (max-width:860px){
  .hero{grid-template-columns:minmax(0,1fr);gap:28px}
  .dial-frame,.dial-caption{max-width:340px}
  .hero-title{font-size:34px}
  .verif-grid,.arcana-clean{grid-template-columns:minmax(0,1fr)}
  .arcana-svg{margin:0 auto}
}
@media (max-width:640px){
  .topbar-in{padding:0 14px}
  .brand-sub{display:none}
  .topnav a{padding:6px 7px;letter-spacing:.04em}
  .wrap{padding:24px 14px 56px}
  .section{margin-top:40px;padding-top:40px}
  .props{grid-template-columns:minmax(0,1fr)}
  .stat-row{grid-template-columns:repeat(2,minmax(0,1fr))}
  .stat:nth-child(2){border-right:0}
  .stat:nth-child(n+3){border-top:1px solid var(--line-soft)}
  .search-wrap{max-width:none;flex:1 1 100%}
  .finding{padding:16px}
  .finding-title{font-size:21px}
  .register thead{display:none}
  .register,.register tbody,.register tr,.register td{display:block;width:100%}
  .table-wrap{border:0;background:transparent;overflow:visible}
  .register-row{border:1px solid var(--line);background:var(--panel);padding:10px 12px;margin-bottom:10px}
  .register td{border:0;padding:3px 0;background:transparent!important;box-shadow:none!important}
  .col-id,.col-sev,.col-cat{width:auto;white-space:normal}
}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *,*::before,*::after{transition:none!important}
}
@media print{
  .topbar,.skip,.toolbar,.step-nav,.filter-banner,.card-nav,.copy-btn,.field-notes,.colophon-top{display:none!important}
  .finding.is-collapsed .finding-body,.finding.is-collapsed .finding-foot{display:block!important}
  .finding{break-inside:avoid}
}
</style>
</head>
<body id="top">
<a class="skip" href="#main">跳到正文</a>

<header class="topbar">
  <div class="topbar-in">
    <a class="brand" href="#top"><span>NOCTURNAL CODEX</span><span class="brand-sub">/ {{TITLE}}</span></a>
    <nav class="topnav" aria-label="报告导航">
      <a href="#hero" data-sec="hero">月盘</a>
      <a href="#index" data-sec="index">索引</a>
      <a href="#findings" data-sec="findings">详录</a>
      <a href="#notes" data-sec="notes">手记</a>
    </nav>
  </div>
</header>

<main id="main" class="wrap">

  <!-- 1. 首屏：左铜刻月盘，右结论与摘要 -->
  <section id="hero" class="hero" aria-labelledby="doc-title">
    <div class="dial-col">
      <div class="dial-frame">
        <svg class="dial-svg" viewBox="0 0 500 500" role="img" aria-label="铜刻审阅月盘（虚构周期示意）" data-phase="{{MOON_PHASE}}">
          <defs>
            <radialGradient id="violet-wash" cx="50%" cy="48%" r="50%">
              <stop offset="0%" stop-color="#4a1942" stop-opacity="0.90"/>
              <stop offset="56%" stop-color="#4a1942" stop-opacity="0.30"/>
              <stop offset="100%" stop-color="#0d0b14" stop-opacity="0"/>
            </radialGradient>
            <clipPath id="moon-clip"><circle cx="250" cy="250" r="100"/></clipPath>
          </defs>
          <!-- 盘后暗紫晕染（不出盘） -->
          <circle cx="250" cy="250" r="244" fill="url(#violet-wash)"/>
          <!-- 盘外细星座折线（静态不闪烁） -->
          <g stroke="#c9a74e" stroke-opacity="0.30" stroke-width="0.8" fill="none">
            <polyline points="24,78 52,54 88,62 110,36"/>
            <polyline points="392,38 424,58 456,46 474,82"/>
            <polyline points="32,418 60,444 96,436"/>
            <polyline points="404,442 444,432 468,458"/>
          </g>
          <g fill="#f5e7cf" fill-opacity="0.52">
            <circle cx="24" cy="78" r="1.4"/><circle cx="52" cy="54" r="1.8"/><circle cx="88" cy="62" r="1.2"/><circle cx="110" cy="36" r="1.5"/>
            <circle cx="392" cy="38" r="1.5"/><circle cx="424" cy="58" r="1.8"/><circle cx="456" cy="46" r="1.2"/><circle cx="474" cy="82" r="1.4"/>
            <circle cx="32" cy="418" r="1.4"/><circle cx="60" cy="444" r="1.6"/><circle cx="96" cy="436" r="1.2"/>
            <circle cx="404" cy="442" r="1.3"/><circle cx="444" cy="432" r="1.7"/><circle cx="468" cy="458" r="1.3"/>
          </g>
          <!-- 双交叉椭圆轨道 -->
          <g fill="none" stroke="#c9a74e" stroke-opacity="0.24" stroke-width="0.9">
            <ellipse cx="250" cy="250" rx="184" ry="86" transform="rotate(-26 250 250)"/>
            <ellipse cx="250" cy="250" rx="184" ry="86" transform="rotate(26 250 250)"/>
          </g>
          <!-- 双外圈 r=207, r=214 与 28 等分刻度 -->
          <circle cx="250" cy="250" r="214" fill="none" stroke="#c9a74e" stroke-opacity="0.58" stroke-width="1.1"/>
          <circle cx="250" cy="250" r="207" fill="none" stroke="#c9a74e" stroke-opacity="0.34" stroke-width="0.9"/>
          <g id="dial-ticks" stroke="#c9a74e" stroke-opacity="0.55"></g>
          <!-- 月面（半径 100，明暗分界 + 淡斑与暗红点刻月海） -->
          <circle cx="250" cy="250" r="100" fill="#1b152a"/>
          <g clip-path="url(#moon-clip)">
            <path id="moon-lit" d="M250,150 A100,100 0 1,1 249.9,150 Z" fill="#efe0c2"/>
            <!-- 淡紫斑与暗红月海点刻 -->
            <ellipse cx="222" cy="222" rx="36" ry="28" fill="#7b68ae" fill-opacity="0.22"/>
            <ellipse cx="282" cy="268" rx="30" ry="24" fill="#4a1942" fill-opacity="0.22"/>
            <ellipse cx="246" cy="296" rx="42" ry="18" fill="#7b68ae" fill-opacity="0.16"/>
            <g fill="#7c2836" fill-opacity="0.45">
              <circle cx="212" cy="214" r="1.4"/><circle cx="226" cy="208" r="1.1"/><circle cx="234" cy="224" r="1.6"/>
              <circle cx="218" cy="232" r="1.2"/><circle cx="206" cy="226" r="1.0"/><circle cx="244" cy="216" r="1.1"/>
              <circle cx="274" cy="258" r="1.5"/><circle cx="288" cy="264" r="1.3"/><circle cx="278" cy="276" r="1.2"/>
              <circle cx="294" cy="274" r="1.0"/><circle cx="266" cy="270" r="1.1"/><circle cx="252" cy="290" r="1.3"/>
              <circle cx="236" cy="298" r="1.2"/><circle cx="262" cy="298" r="1.1"/>
            </g>
          </g>
          <circle cx="250" cy="250" r="100" fill="none" stroke="#c9a74e" stroke-opacity="0.65" stroke-width="1.1"/>
          <!-- 金色长菱形指针（随所选发现旋转） -->
          <g id="dial-needle" transform="rotate(0 250 250)">
            <polygon points="250,17 256,36 250,53 244,36" fill="#c9a74e" stroke="#f5e7cf" stroke-width="0.8"/>
            <line x1="250" y1="53" x2="250" y2="66" stroke="#c9a74e" stroke-opacity="0.7" stroke-width="0.9"/>
          </g>
          <!-- 盘底金线展翼蚕蛾（带眼斑与细脉） -->
          <g transform="translate(250,418)" fill="none" stroke="#c9a74e" stroke-linecap="round" stroke-linejoin="round">
            <!-- 左上翼与左下翼 -->
            <path d="M-4,-8 C-34,-34 -74,-30 -88,-6 C-92,4 -76,16 -52,14 C-32,12 -14,6 -5,2 Z" fill="#161022" stroke-width="1.2"/>
            <path d="M-5,2 C-28,8 -56,16 -60,32 C-62,42 -42,46 -24,34 C-13,26 -6,14 -3,6 Z" fill="#161022" stroke-width="1.1"/>
            <!-- 右上翼与右下翼 -->
            <path d="M4,-8 C34,-34 74,-30 88,-6 C92,4 76,16 52,14 C32,12 14,6 5,2 Z" fill="#161022" stroke-width="1.2"/>
            <path d="M5,2 C28,8 56,16 60,32 C62,42 42,46 24,34 C13,26 6,14 3,6 Z" fill="#161022" stroke-width="1.1"/>
            <!-- 翅脉 -->
            <g stroke-opacity="0.58" stroke-width="0.75">
              <path d="M-8,-4 Q-42,-18 -74,-8"/><path d="M-8,0 Q-38,-2 -66,4"/><path d="M-7,5 Q-30,18 -46,32"/>
              <path d="M8,-4 Q42,-18 74,-8"/><path d="M8,0 Q38,-2 66,4"/><path d="M7,5 Q30,18 46,32"/>
            </g>
            <!-- 眼斑 -->
            <circle cx="-48" cy="-4" r="7.5" fill="#4a1942" stroke-width="0.95"/><circle cx="-48" cy="-4" r="3" fill="#c9a74e" stroke="none"/>
            <circle cx="48" cy="-4" r="7.5" fill="#4a1942" stroke-width="0.95"/><circle cx="48" cy="-4" r="3" fill="#c9a74e" stroke="none"/>
            <circle cx="-32" cy="24" r="4.2" fill="#4a1942" stroke-width="0.8"/><circle cx="32" cy="24" r="4.2" fill="#4a1942" stroke-width="0.8"/>
            <!-- 躯干与羽毛触角 -->
            <ellipse cx="0" cy="4" rx="4.6" ry="15" fill="#231932" stroke-width="1.1"/>
            <path d="M-4,-2 H4 M-4,4 H4 M-3,10 H3" stroke-opacity="0.65" stroke-width="0.75"/>
            <path d="M-2,-11 Q-10,-24 -22,-27" stroke-width="1"/><path d="M2,-11 Q10,-24 22,-27" stroke-width="1"/>
          </g>
        </svg>
      </div>
      <div class="dial-caption">
        <span>审阅刻度示意 · 虚构周期非真实月相</span>
        <span class="dial-readout" id="dial-readout">总览 · {{ASSESSMENT_EN}}</span>
      </div>
    </div>

    <div>
      <span class="kicker">NOCTURNAL ALMANAC · CODE REVIEW</span>
      <h1 class="hero-title" id="doc-title">{{TITLE}}</h1>
      <p class="hero-sub">{{SUBTITLE}}</p>

      <div class="verdict verdict-{{ASSESSMENT_CLASS}}" role="note" aria-label="审查结论">
        <span class="verdict-mark" aria-hidden="true">{{ASSESSMENT_MARK}}</span>
        <div>
          <p class="verdict-title">{{ASSESSMENT_EN}} · {{ASSESSMENT_ZH}}</p>
          <p class="verdict-note">{{ASSESSMENT_NOTE}}</p>
        </div>
      </div>

      <dl class="props">
        <div class="prop"><dt>仓库</dt><dd><span class="mono-val">{{REPOSITORY}}</span></dd></div>
        <div class="prop"><dt>分支</dt><dd><span class="mono-val">{{BASE}} → {{BRANCH}}</span></dd></div>
        <div class="prop"><dt>提交</dt><dd><span class="mono-val">{{COMMIT}}</span></dd></div>
        <div class="prop"><dt>日期</dt><dd>{{GENERATED_AT}}</dd></div>
      </dl>

      <div class="summary-box">
        <p class="summary-text">{{SUMMARY_HTML}}</p>
        <!-- 有关键观察时保留，否则删除 ul -->
        <ul class="obs-list">{{KEY_OBSERVATIONS_LI}}</ul>
      </div>

      <div class="stat-row" role="group" aria-label="按严重度筛选">
        <button type="button" class="stat stat-P0" data-stat-sev="P0"><span class="stat-top"><span class="stat-name">P0 阻断</span><span class="stat-pips" aria-hidden="true">◆◆◆◆</span></span><span class="stat-num">0</span></button>
        <button type="button" class="stat stat-P1" data-stat-sev="P1"><span class="stat-top"><span class="stat-name">P1 高</span><span class="stat-pips" aria-hidden="true">◆◆◆◇</span></span><span class="stat-num">0</span></button>
        <button type="button" class="stat stat-P2" data-stat-sev="P2"><span class="stat-top"><span class="stat-name">P2 中</span><span class="stat-pips" aria-hidden="true">◆◆◇◇</span></span><span class="stat-num">0</span></button>
        <button type="button" class="stat stat-P3" data-stat-sev="P3"><span class="stat-top"><span class="stat-name">P3 低</span><span class="stat-pips" aria-hidden="true">◆◇◇◇</span></span><span class="stat-num">0</span></button>
      </div>
    </div>
  </section>

  <!-- 2. 通栏发现索引表 -->
  <section id="index" class="section" aria-labelledby="index-title">
    <div class="sec-head">
      <div>
        <span class="kicker">REGISTER · INDEX</span>
        <h2 class="sec-title" id="index-title">发现索引<em>Register</em></h2>
      </div>
      <span class="sec-meta" id="index-meta">可检索 · 联动月盘与详录</span>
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
            <td class="col-id"><span class="id-code">F-01</span><span class="note-gem" hidden aria-label="已有手记"></span></td>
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

  <!-- 3. 逐条详录（零发现时自动展示 180:250 双拱框清朗版画） -->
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

    <!-- 零发现双拱框线刻版画（由脚本在 findings=0 时自动显现） -->
    <div class="arcana-clean" id="clean-plate" hidden>
      <svg class="arcana-svg" viewBox="0 0 180 250" role="img" aria-label="无阻断发现双拱框线刻版画">
        <rect x="3" y="3" width="174" height="244" fill="#0d0b14" stroke="#c9a74e" stroke-width="1"/>
        <rect x="9" y="9" width="162" height="232" fill="none" stroke="#c9a74e" stroke-opacity="0.45" stroke-width="0.8"/>
        <path d="M22,216 V92 A68,68 0 0,1 158,92 V216 Z" fill="#161124" stroke="#c9a74e" stroke-width="1"/>
        <path d="M29,210 V94 A61,61 0 0,1 151,94 V210 Z" fill="none" stroke="#c9a74e" stroke-opacity="0.42" stroke-width="0.8"/>
        <!-- 星月与草药枝叶线刻 -->
        <circle cx="90" cy="96" r="28" fill="#efe0c2" stroke="#c9a74e" stroke-width="1"/>
        <circle cx="90" cy="96" r="36" fill="none" stroke="#c9a74e" stroke-opacity="0.35" stroke-dasharray="2 3"/>
        <g stroke="#c9a74e" stroke-width="0.9">
          <line x1="90" y1="42" x2="90" y2="54"/><line x1="90" y1="138" x2="90" y2="150"/>
          <line x1="38" y1="96" x2="50" y2="96"/><line x1="130" y1="96" x2="142" y2="96"/>
        </g>
        <g stroke="#3d8b6e" stroke-width="1" fill="none">
          <path d="M90,198 Q90,174 90,158"/>
          <path d="M90,186 Q72,178 66,166"/><path d="M90,186 Q108,178 114,166"/>
          <path d="M90,172 Q76,166 74,154"/><path d="M90,172 Q104,166 106,154"/>
        </g>
        <circle cx="66" cy="166" r="2.2" fill="#6bc15e"/><circle cx="114" cy="166" r="2.2" fill="#6bc15e"/>
        <text x="90" y="233" text-anchor="middle" fill="#c9a74e" font-family="Georgia,serif" font-size="13" letter-spacing="3">I</text>
      </svg>
      <div>
        <span class="kicker">ARCANA I · CLEAR PASSAGE</span>
        <p class="arcana-quote">未发现达到报告门槛的问题——这轮改动是否已补齐运行时与边界验证？</p>
        <p class="arcana-body">本次审阅覆盖范围内未检出 P0–P3 级别缺陷。审阅范围、四轴检查覆盖与未验证边界记录在下方「审阅手记」中，合并前请结合测试与线上观测确认。</p>
      </div>
    </div>

    <!-- 每条发现复制一份 <article>；零发现时删除示例 article -->
    <article class="finding" id="finding-1" data-severity="{{SEV}}" data-search="{{SEARCH_LOWER}}">
      <header>
        <div class="finding-tags">
          <span class="tag tag-{{SEV}}"><span class="pips" aria-hidden="true">{{SEV_PIPS}}</span>{{SEV}} · {{SEV_ZH}}</span>
          <span class="finding-meta">{{CATEGORY}}</span>
          <span class="finding-meta">置信度 {{CONFIDENCE_ZH}}</span>
          <div class="finding-right">
            <span class="note-gem" hidden aria-label="已有手记"></span>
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

  <!-- 4. 审阅手记：范围、检查、边界、清理与 32px 浅紫横线分条笔记 -->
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
            <span class="fn-hint" id="fn-status">仅存于当前页面内存，刷新后清空；有内容条目将标记浅绿菱形</span>
          </div>
          <textarea id="fn-area" class="fn-area" placeholder="在此记下与团队确认的决定、延后理由或待补测试…"></textarea>
        </div>
      </div>
    </div>

    <footer class="colophon">
      <div>
        <p>{{COLOPHON_META}}</p>
        <p>静态离线单文件 HTML · 巫术核心夜间历书版式（审阅刻度与月相仅作视觉叙事，非真实天文观测）。</p>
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
  var needle = document.getElementById("dial-needle");
  var readout = document.getElementById("dial-readout");
  var fnSelect = document.getElementById("fn-select");
  var fnArea = document.getElementById("fn-area");
  var state = { sev: "all", q: "", activeIdx: -1 };
  var notes = {};

  // 1. 生成 28 等分盘缘刻度 & 按 data-phase 切分月面明暗（盈右亏左）
  (function initDial() {
    var ticks = document.getElementById("dial-ticks");
    if (ticks) {
      var ns = "http://www.w3.org/2000/svg";
      for (var i = 0; i < 28; i++) {
        var ang = (i * 360 / 28 - 90) * Math.PI / 180;
        var major = i % 7 === 0;
        var r1 = major ? 201 : 207, r2 = 214;
        var ln = document.createElementNS(ns, "line");
        ln.setAttribute("x1", (250 + r1 * Math.cos(ang)).toFixed(1));
        ln.setAttribute("y1", (250 + r1 * Math.sin(ang)).toFixed(1));
        ln.setAttribute("x2", (250 + r2 * Math.cos(ang)).toFixed(1));
        ln.setAttribute("y2", (250 + r2 * Math.sin(ang)).toFixed(1));
        ln.setAttribute("stroke-width", major ? "1.3" : "0.8");
        ticks.appendChild(ln);
      }
    }
    var svg = document.querySelector(".dial-svg");
    var lit = document.getElementById("moon-lit");
    if (svg && lit) {
      var p = svg.getAttribute("data-phase") || "full";
      var d = {
        full:     "M250,150 A100,100 0 1,1 249.9,150 Z",
        waxing:   "M250,150 A100,100 0 0,1 250,350 A46,100 0 0,1 250,150 Z",
        quarter:  "M250,150 A100,100 0 0,1 250,350 L250,150 Z",
        waning:   "M250,150 A100,100 0 0,0 250,350 A42,100 0 0,0 250,150 Z",
        crescent: "M250,150 A100,100 0 0,0 250,350 A62,100 0 0,1 250,150 Z"
      };
      lit.setAttribute("d", d[p] || d.full);
    }
  })();

  // 2. 统计同步（四格统计 + 筛选 chips 计数）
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

  // 3. 复制工具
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

  // 4. 选中条目同步月盘指针、索引高亮与手记选择器
  function selectFindingByIdx(idx, scrollToCard) {
    if (!total) return;
    idx = ((idx % total) + total) % total;
    state.activeIdx = idx;
    var row = rows[idx];
    var id = row.getAttribute("data-id") || ("finding-" + (idx + 1));
    var sev = row.getAttribute("data-severity") || "";
    var code = (row.querySelector(".id-code") || {}).textContent || ("F-" + (idx + 1));
    rows.forEach(function (r, i) { r.classList.toggle("is-current", i === idx); });
    if (needle) {
      var deg = (idx % 28) * (360 / 28);
      needle.setAttribute("transform", "rotate(" + deg.toFixed(1) + " 250 250)");
    }
    if (readout) readout.textContent = code + " · " + sev + " · 第 " + (idx + 1) + "/" + total + " 条";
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

  // 5. 分条手记（仅当前页面内存，有内容亮起浅绿菱形）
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
    function refreshGems() {
      rows.forEach(function (r) {
        var id = r.getAttribute("data-id"), has = !!(notes[id] && notes[id].trim());
        var g = r.querySelector(".note-gem"); if (g) g.hidden = !has;
        var c = document.getElementById(id);
        if (c) { var cg = c.querySelector(".note-gem"); if (cg) cg.hidden = !has; }
      });
    }
    fnSelect.addEventListener("change", function () { fnArea.value = notes[fnSelect.value] || ""; });
    fnArea.addEventListener("input", function () { notes[fnSelect.value] = fnArea.value; refreshGems(); });
  })();

  // 6. 点击事件代理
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

  // 7. 顶栏滚动高亮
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

  // 8. 零发现清朗态 vs 筛选同步
  if (!total) {
    if (controls) controls.hidden = true;
    if (tableWrap) tableWrap.hidden = true;
    if (emptyEl) { emptyEl.hidden = false; emptyText.textContent = "本报告未记录任何发现。"; if (resetBtn) resetBtn.hidden = true; }
    if (cleanPlate) cleanPlate.hidden = false;
    var fm = document.getElementById("findings-meta"); if (fm) fm.textContent = "清朗无阻断";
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
