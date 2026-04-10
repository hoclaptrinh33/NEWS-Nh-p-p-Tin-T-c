export const AI_PIPELINE_QUEUE_NAME = 'ai-pipeline';

export const AI_SCORE_ARTICLE_JOB_NAME = 'ai.score.article';

export const AI_SUMMARIZE_ARTICLE_JOB_NAME = 'ai.summarize.article';

export const RULE_WEIGHT = 0.7;

export const AI_WEIGHT = 0.3;

export const DEFAULT_SCORE_THRESHOLD = 7.5;

export const DEFAULT_HIGHLIGHT_CACHE_TTL_SECONDS = 180;

export interface ScoreArticleJobData {
  articleId: string;
  publishedAt: string;
  triggerUserId: string;
}

export interface SummarizeArticleJobData {
  articleId: string;
  highlightScoreId: string;
}
