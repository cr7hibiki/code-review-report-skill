# code-review-report-skill

Code Review Report 技能：审查 git 改动并生成单文件、离线可读的 HTML 审查报告（瑞士国际主义 / Swiss International Style 网格排版）。技能本体是单文件 `skills/code-review-report/SKILL.md`，生成 `code-review-report.html` 后从 `file://` 直接打开即可阅读与筛选。

## 环境要求

- Node.js >= 18（需要 `node`、`npx`）
- 可访问 GitHub 的 git 环境
- 目标仓库需为公开仓库

## 安装

通过标准的 [skills CLI](https://skills.sh/) 安装：

```bash
npx -y skills add cr7hibiki/code-review-report-skill
```

默认安装到当前项目的 `.agents/skills/code-review-report/SKILL.md`，并按检测到的 Agent 在对应目录创建软链接或副本（例如 `.claude/skills/code-review-report`）。仓库只有一个技能，会自动选中 `code-review-report`。

非交互 / 项目级安装（已验证）：

```bash
npx -y skills add cr7hibiki/code-review-report-skill --project --yes --copy --no-lockfile --no-telemetry
```

用户级（全局）安装：

```bash
npx -y skills add cr7hibiki/code-review-report-skill --global --yes
```

常用选项：

- `-p, --project`：安装到当前项目；`-g, --global`：安装到用户级目录（如 `~/.agents/skills`、`~/.claude/skills`）
- `-s, --skill code-review-report`：指定技能（单技能仓库可省略）
- `-a, --agent claude-code`：指定目标 Agent（可用 `'*'` 表示全部）
- `-y, --yes`：跳过确认提示；`--copy`：复制文件而非软链接
- `--no-lockfile`：不写 `skills-lock.json`；`--no-telemetry`：关闭遥测

交互终端下会提示选择 Agent 等选项；加上 `-y` 及上述范围/Agent 选项可非交互执行。

手动安装（不依赖 CLI）：

1. 复制 `skills/code-review-report/SKILL.md` 到 `<skills-root>/code-review-report/SKILL.md`。
2. 或解压 `dist/code-review-report.skill`（zip 包，内含 `code-review-report/SKILL.md`）到 skills 根目录。

## 使用

在支持 Agent Skills 的代理中提及 `code-review-report`，或直接说「审查这次改动并生成 HTML 报告」「审一下这次 diff」。技能会：

- 只读查看 git 改动（含暂存区与未跟踪的新文件）；
- 按 SOLID/架构、安全与可靠性、质量与边界、清理与迭代四个维度审查；
- 生成 `code-review-report.html`（或指定路径），并在回复中给出可点击的 `file://` 直达链接与结论（`APPROVE` / `REQUEST_CHANGES` / `COMMENT`）。

默认只审查、不修改仓库代码；需要修复时再由你指定范围。

## 仓库结构

```text
.
├─ skills/code-review-report/SKILL.md  # 技能本体（单文件，含审查规范与 HTML 骨架）
├─ dist/code-review-report.skill       # 单文件 zip 分发包
├─ README.md
└─ .gitignore
```

`code-review-report-workspace/` 是本地临时工作区，已被 `.gitignore` 忽略。

> `skills` CLI（`npx -y skills add ...`）是本仓库的标准安装方式。
