import { GoogleGenerativeAI } from '@google/generative-ai';

export type SummaryMode = 'quick' | 'detailed' | 'study' | 'simple';

export async function summarizeContent(title: string, content: string, mode: SummaryMode): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("No GEMINI_API_KEY found, returning mock data.");
    return `# ${title} (${mode} summary)\n\n*API Key missing. This is a mock response.* \n\nHere is where the summary would be.`;
  }

  const genAI = new GoogleGenerativeAI(apiKey);

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-3.8-flash' });

    let systemPrompt = '';
    switch (mode) {
      case 'quick':
        systemPrompt = 'Provide a brief, 3-5 sentence TL;DR summary of the provided text. Focus only on the most critical information.';
        break;
      case 'detailed':
        systemPrompt = 'Provide a comprehensive summary of the text. Include an executive summary, followed by key sections outlining the main arguments, evidence, and conclusions. Use markdown headings and bullet points.';
        break;
      case 'study':
        systemPrompt = 'Analyze the text for a student. Create a study guide that includes: 1) Core concepts, 2) Important vocabulary/terms with definitions, and 3) 3-5 review questions to test understanding.';
        break;
      case 'simple':
        systemPrompt = 'Explain the main ideas of this text simply, as if explaining it to a 10-year-old. Use easy-to-understand analogies and avoid complex jargon.';
        break;
      default:
        systemPrompt = 'Summarize the text.';
    }

    const prompt = `You are an expert reading assistant. ${systemPrompt}\nFormat your response in clean Markdown.\n\nArticle Title: ${title}\n\nArticle Content:\n${content}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    const msg = error?.message || 'Failed to summarize content with AI';
    throw new Error(msg);
  }
}
