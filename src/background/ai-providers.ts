export type AIProviderType = 'chrome-builtin' | 'openai' | 'anthropic' | 'custom';
import type { ScriptMeta } from '../shared/types';
import { buildAIPrompt } from './ai-prompts';

export interface AIProvider {
  name: string;
  type: AIProviderType;
  enabled: boolean;
  prompt(systemPrompt: string, userPrompt: string): Promise<string>;
}

/* ── Chrome Prompt API (Gemini Nano) ── */
async function tryChromeAI(): Promise<boolean> {
  try {
    if (!('ai' in chrome)) return false;
    const ai = (chrome as any).ai;
    if (!ai?.languageModel) return false;
    const caps = await ai.languageModel.capabilities();
    return caps.available === 'readily' || caps.available === 'after-download';
  } catch { return false; }
}

async function createChromeProvider(): Promise<AIProvider | null> {
  if (!(await tryChromeAI())) return null;
  try {
    const ai = (chrome as any).ai;
    const session = await ai.languageModel.create({
      systemPrompt: 'You are a helpful assistant for analyzing userscripts. Be concise.',
    });
    return {
      name: 'Chrome Gemini Nano (on-device)',
      type: 'chrome-builtin',
      enabled: true,
      async prompt(_system, user) {
        return session.prompt(user);
      },
    };
  } catch { return null; }
}

/* ── OpenAI Compatible ── */
class OpenAIProvider implements AIProvider {
  name = 'OpenAI Compatible';
  type: AIProviderType = 'openai';
  enabled = true;
  private apiKey: string;
  private endpoint: string;
  private model: string;

  constructor(apiKey: string, endpoint?: string, model?: string) {
    this.apiKey = apiKey;
    this.endpoint = endpoint || 'https://api.openai.com/v1/chat/completions';
    this.model = model || 'gpt-4o-mini';
  }

  async prompt(systemPrompt: string, userPrompt: string): Promise<string> {
    const resp = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 1024,
        temperature: 0.3,
      }),
    });
    const json = await resp.json();
    if (json.error) throw new Error(json.error.message || 'API error');
    return json.choices?.[0]?.message?.content || '';
  }
}

/* ── Anthropic ── */
class AnthropicProvider implements AIProvider {
  name = 'Anthropic Claude';
  type: AIProviderType = 'anthropic';
  enabled = true;
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model?: string) {
    this.apiKey = apiKey;
    this.model = model || 'claude-3-haiku-20240307';
  }

  async prompt(systemPrompt: string, userPrompt: string): Promise<string> {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.model,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
        max_tokens: 1024,
      }),
    });
    const json = await resp.json();
    if (json.error) throw new Error(json.error.message || 'API error');
    return json.content?.[0]?.text || '';
  }
}

/* ── Provider Manager ── */
let activeProvider: AIProvider | null = null;
let configuredOpenAI: string | null = null;
let configuredAnthropic: string | null = null;
let configLoaded = false;

async function loadConfig() {
  if (configLoaded) return;
  const stored = (await chrome.storage.local.get('sf_ai_config')).sf_ai_config;
  if (stored) {
    if (stored.openai) {
      const { apiKey, endpoint, model } = stored.openai;
      configuredOpenAI = JSON.stringify({ apiKey, endpoint, model });
    }
    if (stored.anthropic) {
      const { apiKey, model } = stored.anthropic;
      configuredAnthropic = JSON.stringify({ apiKey, model });
    }
  }
  configLoaded = true;
}

export async function getAIProvider(): Promise<AIProvider | null> {
  if (activeProvider) return activeProvider;
  await loadConfig();

  try {
    const chromeAI = await createChromeProvider();
    if (chromeAI) {
      activeProvider = chromeAI;
      return chromeAI;
    }
  } catch {}

  if (configuredOpenAI) {
    const { apiKey, endpoint, model } = JSON.parse(configuredOpenAI);
    activeProvider = new OpenAIProvider(apiKey, endpoint, model);
    return activeProvider;
  }

  if (configuredAnthropic) {
    const { apiKey, model } = JSON.parse(configuredAnthropic);
    activeProvider = new AnthropicProvider(apiKey, model);
    return activeProvider;
  }

  return null;
}

export async function isAIEnabled(): Promise<boolean> {
  return (await tryChromeAI()) || !!configuredOpenAI || !!configuredAnthropic;
}

export function setOpenAIConfig(apiKey: string, endpoint?: string, model?: string) {
  configuredOpenAI = JSON.stringify({ apiKey, endpoint, model });
  activeProvider = null;
  configLoaded = false;
}

export function setAnthropicConfig(apiKey: string, model?: string) {
  configuredAnthropic = JSON.stringify({ apiKey, model });
  activeProvider = null;
  configLoaded = false;
}

export function clearAIConfig() {
  configuredOpenAI = null;
  configuredAnthropic = null;
  activeProvider = null;
  configLoaded = false;
}

export function getAIConfigStatus(): { chromeAI: boolean; openai: boolean; anthropic: boolean } {
  return {
    chromeAI: false,
    openai: !!configuredOpenAI,
    anthropic: !!configuredAnthropic,
  };
}

export async function analyzeScript(action: string, code: string, context?: { meta?: ScriptMeta; runEvents?: string; currentUrl?: string }): Promise<string> {
  const provider = await getAIProvider();
  if (!provider) throw new Error('No AI provider available. Configure OpenAI/Anthropic API key in Settings, or enable Chrome AI.');

  const { system, user } = buildAIPrompt(action, {
    code,
    meta: context?.meta,
    runEvents: context?.runEvents,
    currentUrl: context?.currentUrl,
  });

  return provider.prompt(system, user);
}
