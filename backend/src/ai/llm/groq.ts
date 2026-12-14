import Groq from 'groq-sdk';
import { env } from '../../config/env';
import { AppError } from '../../utils/app-error';
import { logger } from '../../utils/logger';

export type SummaryMode = 'quick' | 'detailed' | 'study' | 'simple';

const MAX_OUTPUT_TOKENS = 2048;

export async function summarizeContent(title: string, content: string, mode: SummaryMode): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    logger.warn({ mode }, "No GROQ_API_KEY found, returning mock summary.");
    return `# ${title} (${mode} summary)\n\n*API Key missing. This is a mock response.* \n\nHere is where the summary would be.`;
  }

  const safeTitle = title.slice(0, 300);
  const safeContent = content.slice(0, env.AI_MAX_INPUT_CHARS);

  const groq = new Groq({
    apiKey,
    timeout: env.AI_TIMEOUT_MS,
    maxRetries: 1,
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), env.AI_TIMEOUT_MS);

  try {
    let systemPrompt = '';
    switch (mode) {
      case 'quick':
        systemPrompt = 'Provide a very concise, 2-3 sentence summary of the main points.';
        break;
      case 'detailed':
        systemPrompt = 'Provide a comprehensive summary with a main overview and key bullet points.';
        break;
      case 'study':
        systemPrompt = 'Extract the core concepts, definitions, and key facts useful for studying. Format with clear headings.';
        break;
      case 'simple':
        systemPrompt = 'Summarize the content so a 10-year-old could understand it. Use simple language.';
        break;
    }

    const prompt = `You are an expert reading assistant. ${systemPrompt}\nFormat your response in clean Markdown.\n\nArticle Title: ${safeTitle}\n\nArticle Content:\n${safeContent}`;

    const chatCompletion = await groq.chat.completions.create(
      {
        messages: [{ role: 'user', content: prompt }],
        model: 'openai/gpt-oss-20b',
        max_tokens: MAX_OUTPUT_TOKENS,
      },
      { signal: controller.signal },
    );

    return chatCompletion.choices[0]?.message?.content || "";
  } catch (error: any) {
    logger.error({ err: error, mode }, 'Groq API Error');

    const isTimeout =
      error?.name === 'AbortError' ||
      error?.name === 'APIConnectionTimeoutError' ||
      error?.code === 'ETIMEDOUT';

    if (isTimeout) {
      throw new AppError(
        504,
        'Gateway Timeout',
        `AI summary request timed out after ${Math.round(env.AI_TIMEOUT_MS / 1000)}s. Please try again.`,
      );
    }

    if (error?.status === 429) {
      throw new AppError(
        429,
        'Too Many Requests',
        'AI provider rate limit reached. Please wait a moment and try again.',
      );
    }

    const msg = error?.message || 'Failed to summarize content with AI';
    throw new Error(msg);
  } finally {
    clearTimeout(timeoutId);
  }
}
