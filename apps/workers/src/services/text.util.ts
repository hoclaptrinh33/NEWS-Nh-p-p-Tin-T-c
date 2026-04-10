export function stripHtml(input: string): string {
  return input
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildExtractiveSummary(rawText: string, maxSentences = 4): string {
  const cleaned = stripHtml(rawText);
  if (!cleaned) {
    return 'Bài viết đang được cập nhật nội dung tóm tắt.';
  }

  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);

  if (sentences.length === 0) {
    return cleaned.slice(0, 320);
  }

  const selected = sentences.slice(0, Math.max(1, maxSentences));
  return selected.join(' ').slice(0, 500);
}

export function clampScore(value: number): number {
  if (Number.isNaN(value)) {
    return 0;
  }

  return Math.max(0, Math.min(10, value));
}

export function roundTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}
