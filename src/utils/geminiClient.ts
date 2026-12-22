export interface GeminiCallResult {
  ok: boolean;
  text: string;
  model?: string;
  endpointType?: 'generativelanguage';
  status?: number;
  errorMessage?: string;
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

const FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3-flash-lite',
  'gemini-3-flash',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
];

const FAST_MODEL_STORAGE_KEY = 'engmaster_fast_gemini_model_v3';

let cachedKey = '';
let cachedModels: string[] = [];
let lastGeminiErrorMessage = '';
const modelsWithoutThinkingConfig = new Set<string>();

export function getLastGeminiError(): string {
  return lastGeminiErrorMessage;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadSavedFastModel(): string | null {
  try {
    return localStorage.getItem(FAST_MODEL_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveFastModel(model: string): void {
  try {
    localStorage.setItem(FAST_MODEL_STORAGE_KEY, model);
  } catch {
    // Ignore storage errors
  }
}

function clearSavedFastModel(): void {
  try {
    localStorage.removeItem(FAST_MODEL_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function looksLikeApiKey(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (/^AIza[0-9A-Za-z_-]{20,}$/.test(trimmed)) return true;
  return trimmed.length >= 25 && trimmed.length <= 80 && /^[A-Za-z0-9_-]+$/.test(trimmed);
}

function resolveKeyAndPrompt(arg1: string, arg2: string): { apiKey: string; prompt: string } {
  const firstIsKey = looksLikeApiKey(arg1);
  const secondIsKey = looksLikeApiKey(arg2);

  if (!firstIsKey && secondIsKey) {
    return { apiKey: arg2.trim(), prompt: arg1 };
  }
  return { apiKey: arg1.trim(), prompt: arg2 };
}

function buildGenerateUrl(model: string, apiKey: string): string {
  const cleanModel = model.replace(/^models\//, '');
  return `https://generativelanguage.googleapis.com/v1beta/models/${cleanModel}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
}

function getModelScore(name: string): number {
  const lower = name.toLowerCase();
  const verMatch = lower.match(/gemini-(\d+(?:\.\d+)?)/);
  const version = verMatch ? parseFloat(verMatch[1]) : 0;

  let score = version * 100;
  if (lower.includes('lite')) score += 10;
  if (lower.includes('preview')) score -= 5;
  if (/-\d{2,}/.test(lower)) score -= 2;
  return score;
}

function extractResponseText(parts: GeminiPart[] | undefined): string {
  if (!Array.isArray(parts) || parts.length === 0) return '';
  const visibleText = parts
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text as string)
    .join('')
    .trim();

  if (visibleText) return visibleText;

  const fallbackPart = parts.find((p) => typeof p.text === 'string');
  return fallbackPart?.text?.trim() || '';
}

function normalizeJsonOutput(raw: string): string {
  const trimmed = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    JSON.parse(trimmed);
    return trimmed;
  } catch {
    const firstObj = trimmed.indexOf('{');
    const firstArr = trimmed.indexOf('[');
    let start = -1;
    let end = -1;

    if (firstArr !== -1 && (firstObj === -1 || firstArr < firstObj)) {
      start = firstArr;
      end = trimmed.lastIndexOf(']');
    } else if (firstObj !== -1) {
      start = firstObj;
      end = trimmed.lastIndexOf('}');
    }

    if (start !== -1 && end > start) {
      return trimmed.slice(start, end + 1);
    }
    return trimmed;
  }
}

function toFriendlyError(status?: number, rawMsg?: string): string {
  if (status === 429) {
    return 'Bạn tạo hơi nhanh nên chạm giới hạn lượt/phút của Google (429). Đợi 10–15 giây rồi bấm lại nhé!';
  }
  if (status === 503) {
    return 'Máy chủ Gemini đang hơi quá tải (503). Đợi vài giây rồi bấm lại nhé!';
  }
  if (status === 401 || status === 403) {
    return 'API Key không hợp lệ hoặc bị từ chối quyền truy cập. Kiểm tra lại Key ở mục Cài đặt nhé.';
  }
  return rawMsg || 'Không thể kết nối tới Gemini API.';
}

async function getAvailableFlashModels(apiKey: string): Promise<string[]> {
  const key = apiKey.trim();
  if (cachedKey === key && cachedModels.length > 0) {
    return cachedModels;
  }

  const savedModel = loadSavedFastModel();
  if (savedModel) {
    cachedKey = key;
    cachedModels = Array.from(new Set([savedModel, ...FALLBACK_MODELS]));
    return cachedModels;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(
      `[https://generativelanguage.googleapis.com/v1beta/models?key=$](https://generativelanguage.googleapis.com/v1beta/models?key=$){encodeURIComponent(key)}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);

    if (!res.ok) return FALLBACK_MODELS;

    const json = (await res.json()) as {
      models?: { name?: string; supportedGenerationMethods?: string[] }[];
    };

    const blockedKeywords = [
      'image',
      'audio',
      'tts',
      'thinking',
      'exp',
      'live',
      'native',
      'robotics',
      'computer',
      'vision',
      'embedding',
      'veo',
      'imagen',
      'learnlm',
    ];

    const flashNames = (json.models || [])
      .filter((m) => {
        if (typeof m.name !== 'string') return false;
        const lower = m.name.toLowerCase();
        return (
          lower.includes('flash') &&
          !blockedKeywords.some((kw) => lower.includes(kw)) &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
        );
      })
      .map((m) => (m.name as string).replace(/^models\//, ''));

    if (flashNames.length > 0) {
      const sorted = Array.from(new Set([...flashNames, ...FALLBACK_MODELS])).sort(
        (a, b) => getModelScore(b) - getModelScore(a)
      );
      cachedKey = key;
      cachedModels = sorted.slice(0, 8);
      return cachedModels;
    }
  } catch {
    clearTimeout(timeout);
  }

  return FALLBACK_MODELS;
}

async function trySingleCall(
  model: string,
  apiKey: string,
  prompt: string,
  options?: {
    temperature?: number;
    jsonMode?: boolean;
    timeoutMs?: number;
    useFastThinkingOff?: boolean;
  }
): Promise<GeminiCallResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? 30000);

  try {
    const generationConfig: Record<string, unknown> = {
      temperature: options?.temperature ?? 0.3,
    };
    if (options?.jsonMode) {
      generationConfig.responseMimeType = 'application/json';
    }
    if (options?.useFastThinkingOff && !modelsWithoutThinkingConfig.has(model)) {
      generationConfig.thinkingConfig = { thinkingBudget: 0 };
    }

    const res = await fetch(buildGenerateUrl(model, apiKey), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig,
      }),
    });
    clearTimeout(timeout);

    if (res.ok) {
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: GeminiPart[] } }[];
      };
      const rawText = extractResponseText(json?.candidates?.[0]?.content?.parts);
      const finalText = options?.jsonMode ? normalizeJsonOutput(rawText) : rawText;

      if (!finalText) {
        return {
          ok: false,
          text: '',
          model,
          status: res.status,
          errorMessage: 'AI trả về nội dung rỗng. Thử bấm lại nhé.',
        };
      }

      return {
        ok: true,
        text: finalText,
        model,
        endpointType: 'generativelanguage',
        status: res.status,
      };
    }

    let errorMessage = `Lỗi HTTP ${res.status}`;
    try {
      const errJson = (await res.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) {
        errorMessage = errJson.error.message;
      }
    } catch {
      // Ignore non-JSON error body
    }

    if (
      res.status === 400 &&
      options?.useFastThinkingOff &&
      !modelsWithoutThinkingConfig.has(model)
    ) {
      modelsWithoutThinkingConfig.add(model);
      return trySingleCall(model, apiKey, prompt, {
        ...options,
        useFastThinkingOff: false,
      });
    }

    return { ok: false, text: '', model, status: res.status, errorMessage };
  } catch {
    clearTimeout(timeout);
    return {
      ok: false,
      text: '',
      model,
      errorMessage: 'Quá thời gian chờ phản hồi từ Gemini. Thử bấm lại nhé.',
    };
  }
}

export async function callGeminiSmart(
  apiKeyOrPrompt: string,
  promptOrApiKey: string,
  options?: { temperature?: number; jsonMode?: boolean; timeoutMs?: number }
): Promise<GeminiCallResult> {
  const { apiKey: key, prompt } = resolveKeyAndPrompt(apiKeyOrPrompt, promptOrApiKey);

  if (!key) {
    lastGeminiErrorMessage = 'Chưa nhập API Key.';
    return { ok: false, text: '', errorMessage: lastGeminiErrorMessage };
  }

  const effectiveOptions = {
    ...options,
    jsonMode: options?.jsonMode ?? /\bjson\b/i.test(prompt),
  };

  lastGeminiErrorMessage = '';
  let models = await getAvailableFlashModels(key);
  let lastMeaningfulError: GeminiCallResult | null = null;

  for (let pass = 0; pass < 2; pass++) {
    for (const model of models) {
      let res = await trySingleCall(model, key, prompt, {
        ...effectiveOptions,
        useFastThinkingOff: true,
      });

      if (!res.ok && (res.status === 429 || res.status === 503)) {
        await sleep(res.status === 429 ? 1500 : 900);
        res = await trySingleCall(model, key, prompt, {
          ...effectiveOptions,
          useFastThinkingOff: true,
        });
      }

      if (res.ok) {
        cachedKey = key;
        cachedModels = [model, ...models.filter((m) => m !== model)];
        saveFastModel(model);
        lastGeminiErrorMessage = '';
        return res;
      }

      console.warn(`[Gemini] ${model} thất bại (${res.status ?? 'network'}):`, res.errorMessage);

      if (!lastMeaningfulError || (res.status && res.status !== 404)) {
        lastMeaningfulError = res;
      }

      if (res.status === 401 || res.status === 403) {
        lastGeminiErrorMessage = toFriendlyError(res.status, res.errorMessage);
        return { ...res, errorMessage: lastGeminiErrorMessage };
      }
    }

    if (pass === 0 && loadSavedFastModel()) {
      clearSavedFastModel();
      cachedModels = [];
      models = await getAvailableFlashModels(key);
    } else {
      break;
    }
  }

  const friendly = toFriendlyError(
    lastMeaningfulError?.status,
    lastMeaningfulError?.errorMessage
  );
  lastGeminiErrorMessage = friendly;
  return {
    ok: false,
    text: '',
    model: lastMeaningfulError?.model,
    status: lastMeaningfulError?.status,
    errorMessage: friendly,
  };
}

export async function testGeminiConnection(apiKey: string): Promise<GeminiCallResult> {
  clearSavedFastModel();
  cachedModels = [];
  return callGeminiSmart(apiKey, 'Reply with only the word OK.', {
    temperature: 0,
    jsonMode: false,
    timeoutMs: 12000,
  });
}
