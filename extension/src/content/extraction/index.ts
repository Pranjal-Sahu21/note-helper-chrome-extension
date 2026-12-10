import { Readability } from '@mozilla/readability';

export interface ExtractionResult {
  title: string;
  content: string; // HTML content
  textContent: string; // Plain text content
  length: number;
  siteName: string;
  byline: string;
  dir: string;
  lang: string;
}

export function extractPageContent(): ExtractionResult | null {
  try {
    // 1. Clone the document so we don't mutate the actual page
    const documentClone = document.cloneNode(true) as Document;

    // 2. Parse using Mozilla Readability
    const reader = new Readability(documentClone, {
      keepClasses: false,
      debug: false,
    });
    
    const article = reader.parse();
    if (!article) {
      // Fallback if Readability thinks it's not an article
      return {
        title: document.title || 'Extracted Page',
        content: document.body.innerHTML,
        textContent: document.body.innerText.trim(),
        length: document.body.innerText.length,
        siteName: window.location.hostname,
        byline: '',
        dir: '',
        lang: document.documentElement.lang || '',
      };
    }

    return {
      title: article.title || document.title || '',
      content: article.content || '',
      textContent: (article.textContent || '').trim(),
      length: article.length || 0,
      siteName: article.siteName || '',
      byline: article.byline || '',
      dir: article.dir || '',
      lang: article.lang || '',
    };
  } catch (error) {
    console.error('[PageGist] Content extraction failed:', error);
    return null;
  }
}