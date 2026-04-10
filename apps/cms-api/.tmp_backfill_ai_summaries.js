const { PrismaClient } = require('@prisma/client');
const fs = require('fs');

function stripHtml(input) {
  return String(input || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function normalizeSummary(text) {
  const cleaned = stripHtml(text).trim();
  if (!cleaned) {
    return '';
  }

  return cleaned.replace(/\s+/g, ' ').slice(0, 600);
}

async function generateSummary({ host, model, timeoutMs, title, excerpt, body }) {
  const articleText = stripHtml(body).slice(0, 3200);
  const prompt = [
    'B?n là biên t?p viên tóm t?t tin t?c ti?ng Vi?t.',
    'Yêu c?u: vi?t ðúng 3 ð?n 4 câu, d? hi?u, gi? thông tin quan tr?ng, không suy di?n.',
    'Không dùng g?ch ð?u d?ng, không thêm tiêu ð?.',
    `Tiêu ð?: ${title}`,
    `Mô t? ng?n: ${excerpt ?? 'Không có mô t? ng?n.'}`,
    `N?i dung: ${articleText}`,
  ].join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${host}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        options: { temperature: 0.2 },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama status ${response.status}`);
    }

    const payload = await response.json();
    const summary = normalizeSummary(payload.response || '');
    if (!summary) {
      throw new Error('Empty summary');
    }

    return summary;
  } finally {
    clearTimeout(timer);
  }
}

async function run() {
  const envRaw = fs.readFileSync('../../.env', 'utf8');
  const env = Object.fromEntries(
    envRaw
      .split(/\r?\n/)
      .filter(Boolean)
      .filter((line) => !line.startsWith('#'))
      .map((line) => {
        const index = line.indexOf('=');
        return index > 0 ? [line.slice(0, index), line.slice(index + 1)] : [line, ''];
      }),
  );

  const host = (env.OLLAMA_HOST || 'http://127.0.0.1:11434').replace(/\/$/, '');
  const model = env.OLLAMA_MODEL || 'gemma4:e4b';
  const timeoutMs = Number.parseInt(env.OLLAMA_SUMMARY_TIMEOUT_MS || '180000', 10);

  const prisma = new PrismaClient();

  const candidates = await prisma.highlightScore.findMany({
    where: {
      passedThreshold: true,
      article: {
        workflowStatus: 'PUBLISHED',
      },
    },
    orderBy: [{ finalScore: 'desc' }, { scoredAt: 'desc' }],
    take: 6,
    include: {
      article: {
        select: {
          id: true,
          title: true,
          excerpt: true,
          body: true,
        },
      },
      summaries: {
        orderBy: { versionNo: 'desc' },
        take: 1,
        select: {
          versionNo: true,
          modelName: true,
          summaryText: true,
        },
      },
    },
  });

  const result = [];

  for (const item of candidates) {
    const latest = item.summaries[0];
    const shouldBackfill = !latest || latest.modelName.startsWith('fallback:');

    if (!shouldBackfill) {
      result.push({
        articleId: item.article.id.toString(),
        title: item.article.title,
        action: 'skip',
        reason: `latest model=${latest.modelName}`,
      });
      continue;
    }

    try {
      const summaryText = await generateSummary({
        host,
        model,
        timeoutMs,
        title: item.article.title,
        excerpt: item.article.excerpt,
        body: item.article.body,
      });

      const nextVersion = (latest?.versionNo ?? 0) + 1;

      await prisma.highlightSummary.create({
        data: {
          highlightScoreId: item.id,
          summaryText,
          modelName: model,
          versionNo: nextVersion,
        },
      });

      result.push({
        articleId: item.article.id.toString(),
        title: item.article.title,
        action: 'created',
        model,
        versionNo: nextVersion,
      });
    } catch (error) {
      result.push({
        articleId: item.article.id.toString(),
        title: item.article.title,
        action: 'error',
        error: String(error && error.message ? error.message : error),
      });
    }
  }

  const grouped = await prisma.highlightSummary.groupBy({
    by: ['modelName'],
    _count: { _all: true },
    orderBy: { modelName: 'asc' },
  });

  console.log(JSON.stringify({ host, model, timeoutMs, processed: result, grouped }, null, 2));
  await prisma.$disconnect();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
