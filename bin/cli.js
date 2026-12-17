#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PKG = require('../package.json');
const SKILL_ID = 'code-review-report';
const SOURCE_FILE = path.join(__dirname, '..', 'skills', SKILL_ID, 'SKILL.md');

function usage() {
  return [
    `code-review-report-skill v${PKG.version}`,
    '',
    '用法:',
    '  npx -y github:cr7hibiki/code-review-report-skill [install] [--target <skills-root>]',
    '  code-review-report-skill install --target <skills-root>',
    '  code-review-report-skill --help | -h',
    '  code-review-report-skill --version | -v',
    '',
    '命令:',
    '  install   安装 code-review-report 技能到 <skills-root>/code-review-report/SKILL.md（默认动作）',
    '',
    '选项:',
    '  --target <dir>  自定义技能根目录（默认: ~/.agents/skills）',
    '  -h, --help      显示本帮助',
    '  -v, --version   显示版本号',
  ].join('\n');
}

function fail(message) {
  process.stderr.write(`${message}\n\n${usage()}\n`);
  process.exit(1);
}

function parseArgs(argv) {
  if (argv.length === 1 && (argv[0] === '--help' || argv[0] === '-h')) {
    process.stdout.write(`${usage()}\n`);
    process.exit(0);
  }
  if (argv.length === 1 && (argv[0] === '--version' || argv[0] === '-v')) {
    process.stdout.write(`${PKG.version}\n`);
    process.exit(0);
  }

  let target = null;
  let i = 0;
  if (argv[0] === 'install') i = 1;

  for (; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--target') {
      const value = argv[i + 1];
      if (!value || value.startsWith('-')) fail('错误: --target 需要一个目录参数');
      target = value;
      i++;
    } else if (arg.startsWith('--target=')) {
      const value = arg.slice('--target='.length);
      if (!value) fail('错误: --target 需要一个目录参数');
      target = value;
    } else if (arg === '--help' || arg === '-h') {
      fail('错误: --help 需单独使用');
    } else if (arg === '--version' || arg === '-v') {
      fail('错误: --version 需单独使用');
    } else if (arg === 'install') {
      fail('错误: install 只能出现一次');
    } else {
      fail(`错误: 未知参数 ${arg}`);
    }
  }

  if (target === null) {
    target = path.join(os.homedir(), '.agents', 'skills');
  }
  return { target: path.resolve(target) };
}

function main() {
  const { target } = parseArgs(process.argv.slice(2));
  const destDir = path.join(target, SKILL_ID);
  const destFile = path.join(destDir, 'SKILL.md');

  if (!fs.existsSync(SOURCE_FILE)) {
    process.stderr.write(`错误: 找不到内置技能文件 ${SOURCE_FILE}\n`);
    process.exit(1);
  }

  const source = fs.readFileSync(SOURCE_FILE);
  fs.mkdirSync(destDir, { recursive: true });

  let status;
  if (fs.existsSync(destFile)) {
    const current = fs.readFileSync(destFile);
    if (current.equals(source)) {
      status = '已是最新（内容相同，无需覆盖）';
    } else {
      fs.writeFileSync(destFile, source);
      status = '已更新（覆盖旧版本）';
    }
  } else {
    fs.writeFileSync(destFile, source);
    status = '已安装';
  }

  process.stdout.write(
    [
      `${SKILL_ID}: ${status}`,
      `目标文件: ${destFile}`,
      '下一步: 在支持 Agent Skills 的代理中提及 code-review-report（或让它「审查这次改动并生成 HTML 报告」）即可使用。',
      '',
    ].join('\n'),
  );
}

try {
  main();
} catch (err) {
  process.stderr.write(`错误: ${err && err.message ? err.message : String(err)}\n`);
  process.exit(1);
}
