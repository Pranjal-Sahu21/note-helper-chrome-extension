const fs = require('fs');

const fileContent = \import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function styleArticleContent(title: string, content: string): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    console.warn("No GEMINI_API_KEY found, returning mock data.");
    return \# \\\n\\n*API Key missing. This is a mock response.* \\n\\n\...\;
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = \\\
You are an expert reading assistant. Your task is to take the extracted text of an article and format it into beautiful, highly readable Markdown.

Guidelines:
- Create a clear hierarchy using Markdown headings (##, ###).
- Use **bold** text to highlight key takeaways, important names, or crucial statistics.
- If there is any code or technical configuration, format it cleanly using \\\\\\\\\ code blocks.
- Break up large walls of text into smaller, digestible paragraphs.
- Add a bulleted 'Key Takeaways' section at the top if the article is long.
- Do not hallucinate or add new information. Only style and format the provided text.

Article Title: \

Article Content:
\
\\\;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API Error:', error);
    throw new Error('Failed to style content with AI');
  }
}
\;
fs.writeFileSync('backend/src/ai/llm/gemini.ts', fileContent);