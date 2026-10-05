import { Router } from 'express';
import { styleArticleContent } from '../ai/llm/gemini';

const router = Router();

router.post('/style-content', async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const styledMarkdown = await styleArticleContent(title || '', content);
    res.json({ markdown: styledMarkdown });
  } catch (error) {
    res.status(500).json({ error: 'Failed to style content' });
  }
});

export default router;