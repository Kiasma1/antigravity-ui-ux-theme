#!/usr/bin/env node
import {
  assertSupportedNodeVersion,
  uninstallPlugin,
} from '../lib/lifecycle.mjs';

function parseArgs(argv) {
  const options = {
    home: undefined,
    purgeData: false,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--purge-data') {
      options.purgeData = true;
    } else if (arg === '--json') {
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
  console.log(`用法: node scripts/uninstall.mjs [选项]

选项:
  --home <dir>   指定卸载目标的主目录（默认使用当前用户 HOME）
  --purge-data   同时清空书签与设置数据（默认保留用户书签数据）
  --json         以 JSON 格式输出卸载结果
  -h, --help     显示帮助信息`);
}

function printSummary(result, purgeData) {
  if (result.removedPlugin) {
    console.log(`已移除 Agy Bookmarks 插件目录: ${result.installed}`);
  } else {
    console.log(`未检测到已安装的插件目录: ${result.installed}`);
  }

  if (purgeData) {
    if (result.removedData) {
      console.log(`已清空书签数据目录: ${result.data}`);
    } else {
      console.log(`数据目录不存在，无需清理: ${result.data}`);
    }
  } else {
    console.log(`已保留您的书签数据目录: ${result.data}`);
    console.log('提示: 如需彻底删除书签数据，请附加 --purge-data 参数重新执行卸载。');
  }
}

function main() {
  assertSupportedNodeVersion();
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const result = uninstallPlugin({
    ...(options.home ? { home: options.home } : {}),
    keepData: !options.purgeData,
  });

  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    printSummary(result, options.purgeData);
  }
}

try {
  main();
} catch (err) {
  console.error(`卸载失败：${err.message}`);
  process.exit(1);
}
