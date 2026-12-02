import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({
  content,
  className = "",
}: MarkdownRendererProps) {
  return (
    <div className={`wm-markdown text-[13px] text-zinc-300 leading-relaxed ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-base text-white mt-4 mb-2 first:mt-0 pb-1 border-b border-zinc-800/80">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-[15px] text-white mt-4 mb-1.5 first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-[13.5px] text-blue-300 mt-3 mb-1 first:mt-0">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-[13px] text-zinc-100 mt-2.5 mb-1 first:mt-0">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="text-[13px] text-zinc-300 leading-relaxed mb-2.5 last:mb-0">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="text-white">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-zinc-200">{children}</em>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-4 space-y-1 mb-2.5 text-zinc-300">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-4 space-y-1 mb-2.5 text-zinc-300">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-[13px] leading-relaxed pl-0.5">{children}</li>
          ),
          hr: () => <hr className="border-zinc-800/90 my-3" />,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-blue-500/60 pl-3 py-0.5 my-2.5 text-zinc-400 italic bg-zinc-900/50 rounded-r">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 underline underline-offset-2"
            >
              {children}
            </a>
          ),
          pre: ({ children }) => (
            <pre className="bg-zinc-950 border border-zinc-800 rounded-md p-2.5 my-2.5 overflow-x-auto text-[11px] leading-normal text-zinc-200">
              {children}
            </pre>
          ),
          code: ({ className: codeClassName, children, ...props }) => {
            const isBlock = Boolean(codeClassName);
            if (isBlock) {
              return (
                <code className={`${codeClassName} text-[11px]`} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <code
                className="bg-zinc-800/90 text-sky-300 px-1 py-0.5 rounded text-[11px]"
                {...props}
              >
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto my-2.5 rounded-md border border-zinc-800">
              <table className="w-full text-left border-collapse text-[11.5px]">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-zinc-900 text-zinc-200">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="px-2.5 py-1.5 border-b border-zinc-800 text-white">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-2.5 py-1.5 border-b border-zinc-800/60 text-zinc-300 align-top">
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
