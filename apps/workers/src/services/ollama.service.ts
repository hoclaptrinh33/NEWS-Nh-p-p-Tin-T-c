import { clampScore, buildExtractiveSummary, roundTwoDecimals, stripHtml } from './text.util';

interface ArticleAiInput {
  title: string;
  excerpt: string | null;
  body: string;
  categoryCount: number;
  tagCount: number;
}

interface AiScoreResult {
  score: number;
  model: string;
  usedFallback: boolean;
}

interface AiSummaryResult {
  summary: string;
  model: string;
  usedFallback: boolean;
}

export class OllamaService {
  private readonly baseUrl: string;
  private readonly modelName: string;
  private readonly summaryModelName: string;
  private readonly scoreTimeoutMs: number;
  private readonly summaryTimeoutMs: number;
  private readonly summaryMaxTokens: number;

  constructor() {
    this.baseUrl = (process.env.OLLAMA_HOST ?? 'http://127.0.0.1:11434').replace(/\/$/, '');
    this.modelName = process.env.OLLAMA_MODEL ?? 'gemma4:e4b';
    this.summaryModelName = process.env.OLLAMA_SUMMARY_MODEL ?? this.modelName;
    this.scoreTimeoutMs = this.parseTimeout(process.env.OLLAMA_SCORE_TIMEOUT_MS, 60000);
    this.summaryTimeoutMs = this.parseTimeout(process.env.OLLAMA_SUMMARY_TIMEOUT_MS, 180000);
    this.summaryMaxTokens = this.parsePositiveInteger(process.env.OLLAMA_SUMMARY_MAX_TOKENS, 320);
  }

  async scoreArticle(input: ArticleAiInput): Promise<AiScoreResult> {
    const prompt = this.buildScorePrompt(input);

    try {
      const responseText = await this.generate(prompt, this.scoreTimeoutMs, this.modelName, {
        num_predict: 80,
      });
      const parsedScore = this.parseScore(responseText);
      if (parsedScore === null) {
        throw new Error('Model did not return parseable score');
      }

      return {
        score: roundTwoDecimals(parsedScore),
        model: this.modelName,
        usedFallback: false,
      };
    } catch {
      const fallback = this.fallbackAiScore(input);
      return {
        score: roundTwoDecimals(fallback),
        model: 'fallback:rule-proxy',
        usedFallback: true,
      };
    }
  }

  async summarizeArticle(input: ArticleAiInput): Promise<AiSummaryResult> {
    const prompt = this.buildSummaryPrompt(input);

    try {
      const responseText = await this.generate(prompt, this.summaryTimeoutMs, this.summaryModelName, {
        num_predict: this.summaryMaxTokens,
      });
      const summary = this.normalizeSummary(responseText);
      if (!summary) {
        throw new Error('Model did not return useful summary');
      }

      return {
        summary,
        model: this.summaryModelName,
        usedFallback: false,
      };
    } catch {
      const source = input.excerpt && input.excerpt.trim().length > 0 ? input.excerpt : input.body;
      return {
        summary: buildExtractiveSummary(source, 4),
        model: 'fallback:extractive',
        usedFallback: true,
      };
    }
  }

  private async generate(
    prompt: string,
    timeoutMs: number,
    modelName: string,
    extraOptions?: Record<string, unknown>,
  ): Promise<string> {
    const controller = new AbortController();
    const timeoutRef = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: modelName,
          prompt,
          stream: false,
          options: {
            temperature: 0.2,
            ...(extraOptions ?? {}),
          },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Ollama request failed with status ${response.status}`);
      }

      const payload = (await response.json()) as { response?: string };
      const text = payload.response?.trim();
      if (!text) {
        throw new Error('Ollama response is empty');
      }

      return text;
    } finally {
      clearTimeout(timeoutRef);
    }
  }

  private parseScore(text: string): number | null {
    const normalized = text.replace(/,/g, '.');
    const matches = normalized.match(/\d+(?:\.\d+)?/g);

    if (!matches || matches.length === 0) {
      return null;
    }

    for (const candidate of matches) {
      const numericValue = Number.parseFloat(candidate);
      if (!Number.isNaN(numericValue) && numericValue >= 0 && numericValue <= 10) {
        return clampScore(numericValue);
      }
    }

    return null;
  }

  private normalizeSummary(text: string): string {
    const cleaned = stripHtml(text)
      .replace(/[`*_#>]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned) {
      return '';
    }

    const sentenceCandidates = cleaned
      .split(/(?<=[.!?])\s+/)
      .map((sentence) => sentence.trim())
      .filter((sentence) => sentence.length > 0);

    const metaSentenceRegex = /(duoi day|sau day|theo yeu cau|phuong an|ban tom tat|tom tat|viet dung 3|3 den 4 cau|khong suy dien)/;

    const meaningfulSentences = sentenceCandidates.filter((sentence, index) => {
      const normalizedSentence = this.normalizeVietnameseForMatching(sentence);

      if (index === 0 && /^(?:chao ban|duoi day|sau day|theo yeu cau|day la|toi xin|minh xin)/.test(normalizedSentence)) {
        return false;
      }

      if (metaSentenceRegex.test(normalizedSentence) && sentence.length < 220) {
        return false;
      }

      return true;
    });

    const selected = meaningfulSentences.length > 0 ? meaningfulSentences : sentenceCandidates;

    return selected
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private normalizeVietnameseForMatching(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private fallbackAiScore(input: ArticleAiInput): number {
    const bodyLength = stripHtml(input.body).length;
    const normalizedLength = clampScore(bodyLength / 900);
    const taxonomyBonus = Math.min(2, input.categoryCount * 0.35 + input.tagCount * 0.2);
    return clampScore(4.8 + normalizedLength + taxonomyBonus);
  }

  private buildScorePrompt(input: ArticleAiInput): string {
    const articleText = stripHtml(input.body).slice(0, 2500);

    return [
      'Bạn là biên tập viên chấm điểm mức độ nổi bật của bài báo.',
      'Hãy trả về duy nhất một số thực từ 0 đến 10, không kèm mô tả.',
      `Tiêu đề: ${input.title}`,
      `Mô tả ngắn: ${input.excerpt ?? 'Không có mô tả ngắn.'}`,
      `Số danh mục: ${input.categoryCount}`,
      `Số thẻ: ${input.tagCount}`,
      `Nội dung: ${articleText}`,
    ].join('\n');
  }

  private buildSummaryPrompt(input: ArticleAiInput): string {
    const articleText = stripHtml(input.body).slice(0, 3200);

    return [
      'Bạn là biên tập viên tóm tắt tin tức tiếng Việt.',
      'Yêu cầu: viết đúng 3 đến 4 câu, dễ hiểu, giữ thông tin quan trọng, không suy diễn.',
      'Bắt đầu trực tiếp bằng nội dung bản tin, không viết lời dẫn mở đầu.',
      'Tuyệt đối không dùng các cụm: "Dưới đây", "Sau đây", "Theo yêu cầu", "Bản tóm tắt".',
      'Không dùng gạch đầu dòng, không thêm tiêu đề, không markdown, không ký tự * hoặc #.',
      `Tiêu đề: ${input.title}`,
      `Mô tả ngắn: ${input.excerpt ?? 'Không có mô tả ngắn.'}`,
      `Nội dung: ${articleText}`,
    ].join('\n');
  }

  private parseTimeout(input: string | undefined, fallback: number): number {
    const parsed = Number.parseInt(input ?? '', 10);

    if (Number.isNaN(parsed) || parsed < 5000) {
      return fallback;
    }

    return parsed;
  }

  private parsePositiveInteger(input: string | undefined, fallback: number): number {
    const parsed = Number.parseInt(input ?? '', 10);

    if (Number.isNaN(parsed) || parsed < 32) {
      return fallback;
    }

    return parsed;
  }
}
