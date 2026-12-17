# code-review-report-skill

Code Review Report 技能的 npx 安装包。技能本体是单文件 `skills/code-review-report/SKILL.md`：审查 git 改动后生成一份自包含的 `code-review-report.html`（Witchcore / 夜间历书风格），从 `file://` 直接打开即可阅读与筛选。

## 环境要求

- Node.js >= 18（需要 `node`、`npx`）
- 通过 GitHub 匿名安装时需要能访问 git；目标仓库需为公开仓库

## 安装

默认安装到 `~/.agents/skills`（Windows 为 `%USERPROFILE%\.agents\skills`）下的 `code-review-report/SKILL.md`：

```bash
npx -y github:cr7hibiki/code-review-report-skill
# 等价写法
npx -y github:cr7hibiki/code-review-report-skill install
```

安装到自定义 skills 根目录：

```bash
npx -y github:cr7hibiki/code-review-report-skill install --target "C:\Users\you\.agents\skills"
```

CLI 行为：

- 目标文件不存在时写入，并提示「已安装」。
- 目标文件存在且内容相同，提示「已是最新」，不重复写盘。
- 目标文件存在但内容不同，覆盖并提示「已更新」。
- 全程无交互提示；输出绝对目标路径。
- `--help` / `-h` 查看帮助，`--version` / `-v` 查看版本；未知参数打印用法到 stderr 并以退出码 1 结束。

## 手动安装

单个文件即可运行，不依赖脚本或网络资源：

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
├─ bin/cli.js                          # npx 入口：复制技能文件到目标目录
├─ skills/code-review-report/SKILL.md  # 技能本体（单文件，含审查规范与 HTML 骨架）
├─ dist/code-review-report.skill       # 单文件 zip 分发包
├─ test/cli.test.js                    # CLI 测试（node:test，无外部依赖）
├─ package.json
├─ README.md
└─ .gitignore
```

本地校验：

```bash
npm test
node bin/cli.js --help
node bin/cli.js install --target <临时目录>
```

`code-review-report-workspace/` 是本地临时工作区，已被 `.gitignore` 忽略。
