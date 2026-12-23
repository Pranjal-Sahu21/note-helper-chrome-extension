import React from "react";

interface NoteComposerProps {
  title: string;
  content: string;
  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onCancel: () => void;
  onSave: () => void;
}

export function NoteComposer({
  title,
  content,
  onTitleChange,
  onContentChange,
  onCancel,
  onSave,
}: NoteComposerProps) {
  return (
    <div className="bg-zinc-50 border border-zinc-200 rounded-md p-3 mb-4 space-y-2">
      <input
        type="text"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder="Note title (optional)"
        className="w-full bg-white border border-zinc-200 rounded p-1.5 text-xs text-zinc-900 focus:outline-none focus:border-blue-500"
      />
      <textarea
        value={content}
        onChange={(e) => onContentChange(e.target.value)}
        placeholder="Type your standalone note..."
        rows={3}
        className="w-full bg-white border border-zinc-200 rounded p-1.5 text-xs text-zinc-900 focus:outline-none focus:border-blue-500 resize-none font-normal"
      />
      <div className="flex justify-end gap-2 pt-1">
        <button
          onClick={onCancel}
          className="px-2.5 py-1 text-xs text-zinc-500 hover:text-zinc-900"
        >
          Cancel
        </button>
        <button
          onClick={onSave}
          disabled={!content.trim()}
          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded text-xs"
        >
          Save Note
        </button>
      </div>
    </div>
  );
}
