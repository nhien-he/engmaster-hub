import { lookupDictionary } from './audio';
import { callGeminiSmart } from './geminiClient';

export interface SmartDraftItem {
  tempId: string;
  selected: boolean;
  word: string;
  meaningVi: string;
  partOfSpeech: string;
  ipa: string;
  exampleEn: string;
  exampleVi: string;
  audioUrl?: string;
  wordFamily: string[];
  collocations: string[];
  confusingNotes: string;
  tags: string[];
  meaningProvidedByUser: boolean;
  enrichedBy?: 'gemini' | 'free' | 'manual';
}

export interface ParsedLineInput {
  word: string;
  meaningVi: string;
  partOfSpeech: string;
  ipa: string;
  exampleEn: string;
  exampleVi: string;
}

const VALID_POS = new Set(['noun', 'verb', 'adj', 'adv', 'phrase']);

function normalizePos(raw?: string): string {
  const s = (raw || '').trim().toLowerCase();
  if (s.startsWith('n')) return 'noun';
  if (s.startsWith('v')) return 'verb';
  if (s.startsWith('adj') || s === 'a') return 'adj';
  if (s.startsWith('adv')) return 'adv';
  if (s.includes('phrase') || s.includes('idiom')) return 'phrase';
  return VALID_POS.has(s) ? s : 'noun';
}

function isLikelyEnglishToken(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return false;
  return /^[a-zA-Z\s'-]+$/.test(cleaned) && cleaned.split(/\s+/).length <= 4;
}

export function parseSmartVocabLines(rawText: string): ParsedLineInput[] {
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const results: ParsedLineInput[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: ParsedLineInput) => {
    const cleanWord = item.word.trim().replace(/^["']|["']$/g, '');
    if (!cleanWord) return;
    const key = cleanWord.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    results.push({ ...item, word: cleanWord });
  };

  for (const originalLine of lines) {
    const line = originalLine.replace(/^(?:\d+[.)]\s*|[-•*+]\s+)/, '').trim();
    if (!line) continue;

    if (line.includes('|')) {
      const parts = line.split('|').map((p) => p.trim());
      pushUnique({
        word: parts[0] || '',
        meaningVi: parts[1] || '',
        partOfSpeech: parts[2] ? normalizePos(parts[2]) : '',
        ipa: parts[3] || '',
        exampleEn: parts[4] || '',
        exampleVi: parts[5] || '',
      });
      continue;
    }

    if (line.includes('\t')) {
      const parts = line.split('\t').map((p) => p.trim());
      pushUnique({
        word: parts[0] || '',
        meaningVi: parts[1] || '',
        partOfSpeech: parts[2] ? normalizePos(parts[2]) : '',
        ipa: parts[3] || '',
        exampleEn: parts[4] || '',
        exampleVi: parts[5] || '',
      });
      continue;
    }

    const sepMatch = line.match(/^([^:=–—]+?)(?:\s*[:=–—]\s*|\s+-\s+)(.+)$/);
    if (sepMatch) {
      pushUnique({
        word: sepMatch[1].trim(),
        meaningVi: sepMatch[2].trim(),
        partOfSpeech: '',
        ipa: '',
        exampleEn: '',
        exampleVi: '',
      });
      continue;
    }

    if (line.includes(',')) {
      const chunks = line
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      if (chunks.length > 1 && chunks.every(isLikelyEnglishToken)) {
        chunks.forEach((w) =>
          pushUnique({
            word: w,
            meaningVi: '',
            partOfSpeech: '',
            ipa: '',
            exampleEn: '',
            exampleVi: '',
          })
        );
        continue;
      }
    }

    pushUnique({
      word: line,
      meaningVi: '',
      partOfSpeech: '',
      ipa: '',
      exampleEn: '',
      exampleVi: '',
    });
  }

  return results;
}

export async function translateEnToViFree(text: string): Promise<string> {
  const clean = text.trim();
  if (!clean) return '';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);

  try {
    const res = await fetch(
      `[https://api.mymemory.translated.net/get?q=$](https://api.mymemory.translated.net/get?q=$){encodeURIComponent(clean)}&langpair=en|vi`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) return '';
    const json = (await res.json()) as {
      responseData?: { translatedText?: string };
    };
    const translated = json?.responseData?.translatedText?.trim() || '';
    if (!translated || translated.toLowerCase() === clean.toLowerCase()) return '';
    return translated;
  } catch {
    clearTimeout(timeout);
    return '';
  }
}

interface GeminiEnrichRow {
  word: string;
  ipa?: string;
  partOfSpeech?: string;
  meaningVi?: string;
  exampleEn?: string;
  exampleVi?: string;
  wordFamily?: string[];
  collocations?: string[];
  confusingNotes?: string;
  tags?: string[];
}

async function callGeminiBatchEnrich(
  items: ParsedLineInput[],
  apiKey: string
): Promise<GeminiEnrichRow[] | null> {
  const payloadList = items.map((it) => ({
    word: it.word,
    userMeaningVi: it.meaningVi || null,
  }));

  const prompt = `Bạn là chuyên gia từ vựng tiếng Anh TOEIC và giao tiếp thực tế cho người Việt.
Hãy bổ sung đầy đủ thông tin cho danh sách từ sau và CHỈ trả về một mảng JSON hợp lệ (không thêm lời mở đầu, không bọc markdown).

Quy tắc bắt buộc:
1. Nếu "userMeaningVi" có sẵn (khác null): hãy giữ nguyên sát ý nghĩa người dùng đã nhập (chỉ chỉnh chính tả nếu sai rõ ràng).
2. Nếu "userMeaningVi" là null: hãy dịch nghĩa tiếng Việt thật SÁT, tự nhiên và chuẩn ngữ cảnh TOEIC/giao tiếp (ngắn gọn, rõ ý, có thể nêu 1-2 nét nghĩa chính cách nhau bằng dấu phẩy).
3. "partOfSpeech" chỉ dùng 1 trong 5 giá trị: "noun", "verb", "adj", "adv", "phrase".
4. "ipa": phiên âm chuẩn dạng /.../.
5. "exampleEn": 1 câu ví dụ thực tế (công sở/TOEIC/đời sống), ngắn gọn dễ nhớ.
6. "exampleVi": dịch sát nghĩa tự nhiên câu ví dụ sang tiếng Việt.
7. "wordFamily": mảng tối đa 3 họ từ kèm loại từ (vd: ["allocation (n)", "allocated (adj)"]), nếu không có để [].
8. "collocations": mảng 2 cụm từ hay đi kèm thực tế.
9. "confusingNotes": ghi chú ngắn 1 câu bằng tiếng Việt về từ dễ nhầm hoặc mẹo TOEIC (nếu không cần thiết để "").
10. "tags": mảng 1-2 thẻ như ["TOEIC"], ["Giao tiếp"], ["Công việc"], ["Tài chính"], ["Du lịch"].

Danh sách đầu vào:
${JSON.stringify(payloadList)}`;

  const res = await callGeminiSmart(apiKey, prompt, {
    temperature: 0.25,
    jsonMode: true,
    timeoutMs: 25000,
  });
  if (!res.ok || !res.text) return null;

  try {
    const cleaned = res.text
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned) as GeminiEnrichRow[];
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function enrichVocabBatch(
  parsedItems: ParsedLineInput[],
  existingWordsLower: Set<string>,
  geminiApiKey: string,
  onProgress?: (done: number, total: number, label: string) => void
): Promise<{ drafts: SmartDraftItem[]; usedEngine: 'gemini' | 'free' }> {
  const total = parsedItems.length;
  const trimmedKey = geminiApiKey.trim();

  if (trimmedKey) {
    onProgress?.(0, total, 'Đang nhờ Gia sư Gemini dịch sát nghĩa & phân tích họ từ...');
    const aiRows = await callGeminiBatchEnrich(parsedItems, trimmedKey);

    if (aiRows && aiRows.length > 0) {
      const aiMap = new Map<string, GeminiEnrichRow>();
      aiRows.forEach((row) => {
        if (row?.word) aiMap.set(row.word.trim().toLowerCase(), row);
      });

      const drafts: SmartDraftItem[] = [];
      let completed = 0;

      const chunkSize = 4;
      for (let i = 0; i < parsedItems.length; i += chunkSize) {
        const chunk = parsedItems.slice(i, i + chunkSize);
        const chunkResults = await Promise.all(
          chunk.map(async (item, localIdx) => {
            const globalIdx = i + localIdx;
            const ai = aiMap.get(item.word.toLowerCase()) || aiRows[globalIdx];
            const dict = await lookupDictionary(item.word);
            const isDup = existingWordsLower.has(item.word.toLowerCase());

            return {
              tempId: `draft-${Date.now()}-${globalIdx}`,
              selected: !isDup,
              word: item.word,
              meaningVi: item.meaningVi || ai?.meaningVi || '',
              partOfSpeech: item.partOfSpeech || normalizePos(ai?.partOfSpeech || dict?.partOfSpeech),
              ipa: item.ipa || ai?.ipa || dict?.ipa || '',
              exampleEn: item.exampleEn || ai?.exampleEn || dict?.exampleEn || '',
              exampleVi: item.exampleVi || ai?.exampleVi || '',
              audioUrl: dict?.audioUrl,
              wordFamily: Array.isArray(ai?.wordFamily) ? ai.wordFamily : [],
              collocations: Array.isArray(ai?.collocations) ? ai.collocations : [],
              confusingNotes: ai?.confusingNotes || '',
              tags: Array.isArray(ai?.tags) && ai.tags.length > 0 ? ai.tags : ['TOEIC'],
              meaningProvidedByUser: Boolean(item.meaningVi),
              enrichedBy: 'gemini' as const,
            };
          })
        );
        drafts.push(...chunkResults);
        completed += chunk.length;
        onProgress?.(completed, total, `Đã tải giọng đọc thật ${completed}/${total} từ...`);
      }

      return { drafts, usedEngine: 'gemini' };
    }
  }

  const drafts: SmartDraftItem[] = [];
  const chunkSize = 3;
  let completed = 0;

  for (let i = 0; i < parsedItems.length; i += chunkSize) {
    const chunk = parsedItems.slice(i, i + chunkSize);
    onProgress?.(
      completed,
      total,
      `Đang tra từ điển & tự dịch ${Math.min(completed + 1, total)}/${total} từ...`
    );

    const chunkResults = await Promise.all(
      chunk.map(async (item, localIdx) => {
        const globalIdx = i + localIdx;
        const dict = await lookupDictionary(item.word);

        const finalExampleEn = item.exampleEn || dict?.exampleEn || '';
        const [autoMeaningVi, autoExampleVi] = await Promise.all([
          item.meaningVi ? Promise.resolve(item.meaningVi) : translateEnToViFree(item.word),
          item.exampleVi
            ? Promise.resolve(item.exampleVi)
            : finalExampleEn
            ? translateEnToViFree(finalExampleEn)
            : Promise.resolve(''),
        ]);

        const isDup = existingWordsLower.has(item.word.toLowerCase());

        return {
          tempId: `draft-${Date.now()}-${globalIdx}`,
          selected: !isDup,
          word: item.word,
          meaningVi: autoMeaningVi,
          partOfSpeech: item.partOfSpeech || normalizePos(dict?.partOfSpeech),
          ipa: item.ipa || dict?.ipa || '',
          exampleEn: finalExampleEn,
          exampleVi: autoExampleVi,
          audioUrl: dict?.audioUrl,
          wordFamily: [],
          collocations: [],
          confusingNotes: '',
          tags: ['TOEIC'],
          meaningProvidedByUser: Boolean(item.meaningVi),
          enrichedBy: 'free' as const,
        };
      })
    );

    drafts.push(...chunkResults);
    completed += chunk.length;
    onProgress?.(completed, total, `Đã hoàn tất ${completed}/${total} từ...`);
  }

  return { drafts, usedEngine: 'free' };
}

export async function enrichSingleWord(
  word: string,
  existingMeaningVi: string,
  geminiApiKey: string
): Promise<SmartDraftItem | null> {
  const parsed = parseSmartVocabLines(
    existingMeaningVi.trim() ? `${word.trim()} | ${existingMeaningVi.trim()}` : word.trim()
  );
  if (parsed.length === 0) return null;
  const { drafts } = await enrichVocabBatch(parsed, new Set(), geminiApiKey);
  return drafts[0] || null;
}
