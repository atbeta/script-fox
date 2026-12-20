import { signal } from '@preact/signals';

export type Locale = 'en' | 'zh';
export type LocalePreference = 'auto' | Locale;

const STRINGS: Record<string, Record<Locale, string>> = {
  'app.name': { en: 'ScriptFox', zh: 'ScriptFox' },

  'nav.scripts': { en: 'Scripts', zh: '脚本' },
  'nav.install': { en: 'Install', zh: '安装' },
  'nav.settings': { en: 'Settings', zh: '设置' },

  'scripts.title': { en: 'Scripts', zh: '脚本' },
  'scripts.newScript': { en: 'New Script', zh: '新建脚本' },
  'scripts.search': { en: 'Search scripts…', zh: '搜索脚本…' },
  'scripts.loading': { en: 'Loading scripts…', zh: '加载脚本…' },
  'scripts.nomatch': { en: 'No scripts match your filters.', zh: '没有符合筛选条件的脚本' },
  'scripts.clearFilter': { en: 'Clear filters', zh: '清除筛选' },
  'scripts.welcomeTitle': { en: 'Welcome to ScriptFox', zh: '欢迎使用 ScriptFox' },
  'scripts.welcomeDesc': { en: 'Install your first userscript to get started.', zh: '安装你的第一个用户脚本即可开始' },
  'scripts.installBtn': { en: 'Install Script', zh: '安装脚本' },
  'scripts.loadFailed': { en: 'Failed to load scripts', zh: '加载脚本失败' },
  'scripts.filterGroup': { en: 'Filter scripts', zh: '筛选脚本' },
  'scripts.sortGroup': { en: 'Sort scripts', zh: '排序脚本' },
  'scripts.sortName': { en: 'By name', zh: '按名称' },
  'scripts.sortUpdated': { en: 'Recently updated', zh: '最近更新' },
  'scripts.sortInstalled': { en: 'Recently installed', zh: '最近安装' },
  'scripts.all': { en: 'all', zh: '全部' },
  'scripts.enabled': { en: 'enabled', zh: '已启用' },
  'scripts.disabled': { en: 'disabled', zh: '已禁用' },

  'script.paused': { en: 'Paused', zh: '已暂停' },
  'script.domainCount': { en: '{count} domain', zh: '{count} 个域名' },
  'script.domainsCount': { en: '{count} domains', zh: '{count} 个域名' },
  'script.apiCount': { en: '{count} APIs', zh: '{count} 个 API' },
  'script.allSites': { en: 'All sites', zh: '所有网站' },
  'script.commands': { en: 'Script Commands', zh: '脚本命令' },
  'popup.findScripts': { en: 'Find scripts', zh: '查找脚本' },
  'kv.title': { en: 'Storage', zh: '存储' },
  'kv.empty': { en: 'No stored values yet.', zh: '暂无存储值' },
  'kv.add': { en: 'Add', zh: '新增' },
  'kv.edit': { en: 'Edit', zh: '编辑' },
  'kv.save': { en: 'Save', zh: '保存' },
  'kv.refresh': { en: 'Refresh', zh: '刷新' },
  'kv.keyPlaceholder': { en: 'key', zh: '键名' },
  'kv.valuePlaceholder': { en: 'value (JSON)', zh: '值（JSON）' },
  'kv.invalidJson': { en: 'Invalid JSON — strings need quotes', zh: 'JSON 无效——字符串需要引号' },
  'editor.storage': { en: 'Storage', zh: '存储' },
  'editor.hideStorage': { en: 'Hide Storage', zh: '隐藏存储' },
  'popup.pauseHere': { en: 'Pause on this site', zh: '在此站点暂停' },
  'popup.resumeHere': { en: 'Resume on this site', zh: '在此站点恢复' },
  'popup.pausedHere': { en: 'Paused on this site', zh: '在此站点已暂停' },
  'cfg.title': { en: 'Script Settings', zh: '脚本配置' },
  'cfg.empty': { en: 'This script does not declare configurable settings.', zh: '此脚本未声明可配置项' },
  'cfg.saved': { en: 'Saved', zh: '已保存' },
  'editor.settings': { en: 'Settings', zh: '配置' },
  'editor.hideSettings': { en: 'Hide Settings', zh: '隐藏配置' },
  'common.loading': { en: 'Loading…', zh: '加载中…' },
  'time.justNow': { en: 'just now', zh: '刚刚' },
  'time.minAgo': { en: '{n}m ago', zh: '{n} 分钟前' },
  'time.hourAgo': { en: '{n}h ago', zh: '{n} 小时前' },
  'time.dayAgo': { en: '{n}d ago', zh: '{n} 天前' },
  'script.toggle': { en: 'Toggle {name}', zh: '切换 {name}' },
  'script.moreActions': { en: 'More actions', zh: '更多操作' },

  'editor.back': { en: 'Scripts', zh: '脚本' },
  'editor.metadata': { en: 'Metadata', zh: '元数据' },
  'editor.hideMeta': { en: 'Hide Meta', zh: '隐藏元数据' },
  'editor.activity': { en: 'Activity', zh: '活动' },
  'editor.hideActivity': { en: 'Hide Activity', zh: '隐藏活动' },
  'editor.close': { en: 'Close', zh: '关闭' },
  'editor.save': { en: 'Save Changes', zh: '保存更改' },
  'editor.saving': { en: 'Saving…', zh: '保存中…' },
  'editor.saved': { en: 'Saved', zh: '已保存' },
  'editor.unsaved': { en: 'Unsaved changes', zh: '未保存的更改' },
  'common.copy': { en: 'Copy', zh: '复制' },
  'common.copied': { en: 'Copied', zh: '已复制' },
  'editor.saveFailed': { en: 'Save failed', zh: '保存失败' },
  'editor.edit': { en: 'Edit', zh: '编辑' },
  'editor.runAi': { en: 'Run AI', zh: '运行 AI' },
  'editor.thinking': { en: 'Thinking…', zh: '分析中…' },
  'editor.aiFailed': { en: 'Analysis failed', zh: '分析失败' },
  'editor.aiSafety': { en: 'Safety Check', zh: '安全检查' },
  'editor.aiExplain': { en: 'Explain Code', zh: '解释代码' },
  'editor.aiFix': { en: 'Fix Errors', zh: '修复错误' },
  'editor.aiGenMeta': { en: 'Generate Metadata', zh: '生成元数据' },
  'editor.aiConvert': { en: 'Convert TM Script', zh: '转换 TM 脚本' },

  'install.title': { en: 'Install', zh: '安装' },
  'install.fromUrl': { en: 'Install from URL', zh: '从网址安装' },
  'install.fromUrlDesc': { en: 'Paste a link to a .user.js file (Greasy Fork, OpenUserJS, or any direct URL).', zh: '粘贴 .user.js 文件链接（Greasy Fork、OpenUserJS 或任意直链）' },
  'install.urlPlaceholder': { en: 'https://greasyfork.org/scripts/…/example.user.js', zh: 'https://greasyfork.org/scripts/…/example.user.js' },
  'install.fetching': { en: 'Fetching…', zh: '获取中…' },
  'install.installed': { en: 'Installed!', zh: '已安装！' },
  'install.installFailed': { en: 'Install failed', zh: '安装失败' },
  'install.fetchFailed': { en: 'Failed to fetch URL', zh: '获取 URL 失败' },
  'install.find': { en: 'Find Scripts', zh: '查找脚本' },
  'install.findDesc': { en: 'Browse popular userscript sources.', zh: '浏览常用的用户脚本来源' },
  'install.greasyFork': { en: 'Greasy Fork', zh: 'Greasy Fork' },
  'install.greasyForkDesc': { en: 'The largest userscript repository', zh: '最大的用户脚本仓库' },
  'install.openUserJS': { en: 'OpenUserJS', zh: 'OpenUserJS' },
  'install.openUserJSDesc': { en: 'Open-source userscript community', zh: '开源用户脚本社区' },
  'install.testScripts': { en: 'Test Scripts', zh: '测试脚本' },
  'install.manual': { en: 'Paste Source Code', zh: '粘贴源代码' },
  'install.manualDesc': { en: 'Paste userscript source (.user.js format).', zh: '粘贴用户脚本源代码（.user.js 格式）' },
  'install.preview': { en: 'Preview', zh: '预览' },
  'install.install': { en: 'Install', zh: '安装' },
  'install.retry': { en: 'Retry', zh: '重试' },
  'install.pasteRequired': { en: 'Please paste script source', zh: '请粘贴脚本源代码' },

  'settings.title': { en: 'Settings', zh: '设置' },
  'settings.theme': { en: 'Appearance', zh: '外观' },
  'settings.themeDesc': { en: 'Choose light, dark, or follow your system theme.', zh: '选择浅色、深色或跟随系统主题' },
  'settings.themeAuto': { en: 'Auto', zh: '自动' },
  'settings.themeLight': { en: 'Light', zh: '浅色' },
  'settings.themeDark': { en: 'Dark', zh: '深色' },
  'settings.language': { en: 'Language', zh: '语言' },
  'settings.languageDesc': { en: 'Choose the display language for ScriptFox.', zh: '选择 ScriptFox 的显示语言' },
  'settings.languageAuto': { en: 'System default', zh: '跟随系统' },
  'settings.languageEn': { en: 'English', zh: 'English' },
  'settings.languageZh': { en: '简体中文', zh: '简体中文' },
  'settings.backup': { en: 'Backup', zh: '备份' },
  'settings.backupDesc': { en: 'Export all scripts as JSON for backup or transfer.', zh: '导出所有脚本为 JSON 用于备份或迁移' },
  'settings.export': { en: 'Export', zh: '导出' },
  'settings.import': { en: 'Import', zh: '导入' },
  'settings.importDesc': { en: 'Restore scripts from a previously exported JSON file.', zh: '从之前导出的 JSON 文件恢复脚本' },
  'settings.importDrop': { en: 'Drop JSON here or click to browse', zh: '拖拽 JSON 到此处或点击选择' },
  'settings.imported': { en: 'Imported {imported} scripts ({skipped} skipped).', zh: '已导入 {imported} 个脚本（跳过 {skipped} 个）' },
  'settings.invalidJson': { en: 'Invalid JSON file', zh: '无效的 JSON 文件' },
  'settings.importFailed': { en: 'Import failed', zh: '导入失败' },
  'settings.runtime': { en: 'Runtime', zh: '运行环境' },
  'settings.runtimeDesc': { en: 'Injection and update settings.', zh: '注入与更新设置' },
  'settings.autoUpdate': { en: 'Automatic updates', zh: '自动更新' },
  'settings.enabled': { en: 'Enabled', zh: '已启用' },
  'settings.updateInterval': { en: 'Update interval', zh: '更新间隔' },
  'settings.every60m': { en: 'Every 60 minutes', zh: '每 60 分钟' },
  'settings.data': { en: 'Data', zh: '数据' },
  'settings.dataDesc': { en: 'Manage stored scripts and cached data.', zh: '管理已存储的脚本与缓存' },
  'settings.clearAll': { en: 'Clear All Scripts', zh: '清除所有脚本' },
  'settings.clearConfirm': { en: 'Remove all scripts? This cannot be undone.', zh: '确定要移除所有脚本吗？此操作不可撤销' },
  'settings.gist': { en: 'Cloud Backup (GitHub Gist)', zh: '云备份（GitHub Gist）' },
  'settings.gistDesc': { en: 'Backup to or restore from a GitHub Gist.', zh: '备份到或从 GitHub Gist 恢复' },
  'settings.gistToken': { en: 'GitHub personal access token', zh: 'GitHub 个人访问令牌' },
  'settings.gistBackup': { en: 'Backup', zh: '备份' },
  'settings.gistRestore': { en: 'Restore', zh: '恢复' },
  'settings.gistId': { en: 'Gist ID to restore', zh: '要恢复的 Gist ID' },
  'settings.gistSaved': { en: 'Backup saved. Gist ID: {id}', zh: '备份已保存。Gist ID：{id}' },
  'settings.gistFailed': { en: 'Gist creation failed', zh: '创建 Gist 失败' },
  'settings.gistNotFound': { en: 'Gist not found or no backup file', zh: '未找到 Gist 或没有备份文件' },
  'settings.gistRestored': { en: 'Restored {count} scripts', zh: '已恢复 {count} 个脚本' },
  'settings.gistError': { en: 'Gist error: {message}', zh: 'Gist 错误：{message}' },
  'settings.ai': { en: 'AI Assistant', zh: 'AI 助手' },
  'settings.aiDesc': { en: 'Safety analysis and coding help. Chrome 136+ includes on-device Gemini Nano, or use your own API key.', zh: '安全分析与编码辅助。Chrome 136+ 支持本地 Gemini Nano，也可使用自己的 API 密钥' },
  'settings.aiChrome': { en: 'Chrome Built-in AI (Gemini Nano)', zh: 'Chrome 内置 AI（Gemini Nano）' },
  'settings.aiAutoDetect': { en: 'Auto-detect', zh: '自动检测' },
  'settings.openai': { en: 'OpenAI (or compatible)', zh: 'OpenAI（或兼容接口）' },
  'settings.anthropic': { en: 'Anthropic Claude', zh: 'Anthropic Claude' },
  'settings.openaiKey': { en: 'API key (sk-…)', zh: 'API 密钥 (sk-…)' },
  'settings.openaiEndpoint': { en: 'Endpoint (default: api.openai.com)', zh: '接口地址（默认 api.openai.com）' },
  'settings.openaiModel': { en: 'Model (default: gpt-4o-mini)', zh: '模型（默认 gpt-4o-mini）' },
  'settings.anthropicKey': { en: 'API key (sk-ant-…)', zh: 'API 密钥 (sk-ant-…)' },
  'settings.anthropicModel': { en: 'Model (default: claude-3-haiku)', zh: '模型（默认 claude-3-haiku）' },
  'settings.configSaved': { en: 'Configuration saved', zh: '配置已保存' },

  'dialog.deleteTitle': { en: 'Delete Script', zh: '删除脚本' },
  'dialog.deleteMsg': { en: 'Remove "{name}"? This cannot be undone.', zh: '确定要移除「{name}」吗？此操作不可撤销' },
  'dialog.delete': { en: 'Delete', zh: '删除' },
  'toast.scriptDeleted': { en: 'Script deleted', zh: '脚本已删除' },
  'dialog.cancel': { en: 'Cancel', zh: '取消' },
  'dialog.confirm': { en: 'Confirm', zh: '确认' },
  'common.save': { en: 'Save', zh: '保存' },

  'popup.noScripts': { en: 'No scripts active on this page', zh: '此页面无活跃脚本' },
  'popup.loading': { en: 'Loading…', zh: '加载中…' },
  'popup.dashboard': { en: 'Open dashboard', zh: '打开管理面板' },
  'popup.currentSite': { en: 'Current site', zh: '当前站点' },
  'popup.activeCount': { en: '{count} active', zh: '{count} 个活跃' },
  'popup.tabError': { en: 'Cannot determine current tab', zh: '无法识别当前标签页' },
  'popup.failed': { en: 'Failed to load', zh: '加载失败' },

  'meta.name': { en: 'Name', zh: '名称' },
  'meta.version': { en: 'Version', zh: '版本' },
  'meta.description': { en: 'Description', zh: '描述' },
  'meta.namespace': { en: 'Namespace', zh: '命名空间' },
  'meta.runAt': { en: 'Run At', zh: '运行时机' },
  'meta.match': { en: 'Match Rules', zh: '匹配规则' },
  'meta.include': { en: 'Include Rules', zh: '包含规则' },
  'meta.exclude': { en: 'Exclude Rules', zh: '排除规则' },
  'meta.grants': { en: 'API Grants', zh: 'API 授权' },
  'meta.connect': { en: 'Connect Domains', zh: '连接域名' },
  'meta.addMatch': { en: '+ Add match', zh: '+ 添加匹配' },
  'meta.addInclude': { en: '+ Add include', zh: '+ 添加包含' },
  'meta.addExclude': { en: '+ Add exclude', zh: '+ 添加排除' },
  'meta.addConnect': { en: '+ Add connect', zh: '+ 添加连接' },
  'meta.warnings': { en: 'Warnings', zh: '警告' },

  'preview.title': { en: 'Script Preview', zh: '脚本预览' },
  'preview.noBlock': { en: 'No metadata block found.', zh: '未找到元数据块' },
  'preview.unnamed': { en: '(unnamed)', zh: '（未命名）' },
  'preview.risk': { en: 'Risk', zh: '风险' },
  'preview.compat': { en: 'Compatibility', zh: '兼容性' },
  'preview.matches': { en: 'Matches', zh: '匹配' },
  'preview.includes': { en: 'Includes', zh: '包含' },
  'preview.grants': { en: 'Grants', zh: '授权' },
  'preview.connects': { en: 'Connects', zh: '连接' },
  'preview.warnings': { en: 'Warnings', zh: '警告' },
  'preview.existingUpdate': { en: 'Same name/namespace already installed ({name}{version}). Installing will update it.', zh: '已安装同名同命名空间的脚本（{name}{version}），继续安装将覆盖更新' },
  'preview.aiSafety': { en: 'AI Safety Check', zh: 'AI 安全检查' },
  'preview.analyze': { en: 'Analyze', zh: '分析' },
  'preview.analyzing': { en: 'Analyzing…', zh: '分析中…' },

  'gf.banner': { en: 'Install {count} scripts with ScriptFox', zh: '用 ScriptFox 安装 {count} 个脚本' },
  'gf.bannerOne': { en: 'Install script with ScriptFox', zh: '用 ScriptFox 安装脚本' },
  'gf.installing': { en: 'Installing…', zh: '安装中…' },
  'gf.installed': { en: '{ok}/{total} installed!', zh: '已完成 {ok}/{total}！' },
};

const LOCALE_STORAGE_KEY = 'sf_locale';

function detectLocale(): Locale {
  const lang = (navigator.language || 'en').toLowerCase();
  return lang.startsWith('zh') ? 'zh' : 'en';
}

export const locale = signal<Locale>(detectLocale());
export const localePreference = signal<LocalePreference>('auto');

function resolveLocale(pref: LocalePreference): Locale {
  return pref === 'auto' ? detectLocale() : pref;
}

export async function initLocale(): Promise<void> {
  try {
    const stored = (await chrome.storage.local.get(LOCALE_STORAGE_KEY))[LOCALE_STORAGE_KEY] as LocalePreference | undefined;
    const pref: LocalePreference = stored === 'en' || stored === 'zh' || stored === 'auto' ? stored : 'auto';
    localePreference.value = pref;
    locale.value = resolveLocale(pref);
  } catch {
    locale.value = detectLocale();
  }
}

export async function setLocalePreference(pref: LocalePreference): Promise<void> {
  localePreference.value = pref;
  locale.value = resolveLocale(pref);
  await chrome.storage.local.set({ [LOCALE_STORAGE_KEY]: pref });
}

export function t(key: string, params?: Record<string, string | number>): string {
  const strings = STRINGS[key];
  if (!strings) return key;

  let text = strings[locale.value] || strings.en || key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}

export function tDomainCount(count: number): string {
  if (locale.value === 'zh') return t('script.domainCount', { count });
  return count === 1 ? t('script.domainCount', { count }) : t('script.domainsCount', { count });
}
