#!/usr/bin/env node
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertSupportedNodeVersion,
  installPlugin,
} from '../lib/lifecycle.mjs';

function parseArgs(argv) {
  const options = {
    home: undefined,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') {
      options.json = true;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--home') {
      const value = argv[i + 1];
      if (!value || value.startsWith('-')) {
        throw new Error('参数 --home 需要指定目录路径。');
      }
      options.home = value;
      i += 1;
    } else if (arg.startsWith('--home=')) {
      const value = arg.slice('--home='.length);
      if (!value) {
        throw new Error('参数 --home= 需要指定目录路径。');
      }
      options.home = value;
    } else {
      throw new Error(`未知参数：${arg}`);
    }
  }

  return options;
}

function printHelp() {
  console.log(`用法: node scripts/install.mjs [选项]

选项:
  --home <dir>   指定安装目标的主目录（默认使用当前用户 HOME）
  --json         以 JSON 格式输出安装结果
  -h, --help     显示帮助信息`);
}

function printSummary(result) {
  const modeLabel = result.replacedExisting ? '覆盖更新完成（已完整保留现有书签）' : '全新安装完成';
  console.log(`Agy Bookmarks v${result.version} ${modeLabel}`);
  console.log('');
  console.log(`  插件目录: ${result.installed}`);
  console.log(`  数据目录: ${result.data}（覆盖安装会 100% 保留现有书签与设置）`);
  console.log('');
  console.log('下一步:');
  console.log('  1. 本脚本不会强制关闭 Antigravity；重启 Antigravity 或在插件设置中刷新后，即可在右侧栏看到 Bookmarks。');
  console.log('  2. 调试端口说明:');
  console.log('     - 如已安装 agy-powertools，将自动共享其调试端口，零配置即刻生效。');
  console.log('     - 如未安装 agy-powertools，请带 --remote-debugging-port=0 启动 Antigravity：');
  console.log('       macOS:   open -a "Antigravity" --args --remote-debugging-port=0');
  console.log('       Linux:   antigravity --remote-debugging-port=0');
  console.log('       Windows: Antigravity.exe --remote-debugging-port=0');
}

function main() {
  assertSupportedNodeVersion();
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const source = resolve(scriptDir, '..');
  const result = installPlugin({
    source,
    ...(options.home ? { home: options.home } : {}),
  });

  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    printSummary(result);
  }
}

try {
  main();
} catch (err) {
  console.error(`安装失败：${err.message}`);
  process.exit(1);
}
