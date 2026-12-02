import Groq from 'groq-sdk';

export type SummaryMode = 'quick' | 'detailed' | 'study' | 'simple';

export async function summarizeContent(title: string, content: string, mode: SummaryMode): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.warn("No GROQ_API_KEY found, returning mock data.");
    return `# ${title} (${mode} summary)\n\n*API Key missing. This is a mock response.* \n\nHere is where the summary would be.`;
  }

  const groq = new Groq({ apiKey });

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

    const prompt = `You are an expert reading assistant. ${systemPrompt}\nFormat your response in clean Markdown.\n\nArticle Title: ${title}\n\nArticle Content:\n${content}`;

    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'openai/gpt-oss-20b',
    });

    return chatCompletion.choices[0]?.message?.content || "";
  } catch (error: any) {
    console.error('Groq API Error:', error);
    const msg = error?.message || 'Failed to summarize content with AI';
    throw new Error(msg);
  }
}
