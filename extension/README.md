# PageGist Chrome Extension

The frontend extension workspace built with React 18, Vite, TypeScript, and Tailwind CSS.

## Architecture

- **Popup (`src/popup`)**: Toolbar popup UI.
- **Dashboard (`src/dashboard`)**: Full page tab interface for managing annotations.
- **Options (`src/options`)**: Extension settings page.
- **Background (`src/background`)**: MV3 Service worker handling background events.
- **Content (`src/content`)**: Content script injected into web pages.
- **Storage (`src/storage`)**: Storage abstractions using `chrome.storage.local`.
- **Messaging (`src/messaging`)**: Typed cross-context message definitions.

## Commands

- `npm run dev`: Start Vite development server.
- `npm run build`: Build Chrome extension into `dist/`.
- `npm run test`: Run Vitest tests.
