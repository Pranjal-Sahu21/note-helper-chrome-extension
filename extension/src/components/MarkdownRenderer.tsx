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
    <div className={`wm-markdown text-[13px] text-zinc-700 leading-relaxed ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-base text-zinc-950 mt-4 mb-2 first:mt-0 pb-1 border-b border-zinc-200">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-[15px] text-zinc-950 mt-4 mb-1.5 first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-[13.5px] text-blue-600 mt-3 mb-1 first:mt-0">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-[13px] text-zinc-900 mt-2.5 mb-1 first:mt-0">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="text-[13px] text-zinc-700 leading-relaxed mb-2.5 last:mb-0">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="text-zinc-950">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-zinc-700">{children}</em>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-4 space-y-1 mb-2.5 text-zinc-700">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-4 space-y-1 mb-2.5 text-zinc-700">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-[13px] leading-relaxed pl-0.5">{children}</li>
          ),
          hr: () => <hr className="border-zinc-200 my-3" />,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-blue-500 pl-3 py-1 my-2.5 text-zinc-600 italic bg-blue-50/60 rounded-r">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-700 underline underline-offset-2"
            >
              {children}
            </a>
          ),
          pre: ({ children }) => (
            <pre className="bg-[#f4f7fb] border border-blue-200/70 rounded-md p-3 my-2.5 overflow-x-auto text-[11px] leading-normal text-zinc-900">
              {children}
            </pre>
          ),
          code: ({ className: codeClassName, children, ...props }) => {
            const isBlock =
              Boolean(codeClassName) || String(children).includes("\n");
            if (isBlock) {
              return (
                <code
                  className={`${codeClassName || ""} text-[11px] text-zinc-900`}
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <code
                className="bg-[#f4f7fb] border border-blue-200/60 text-blue-700 px-1 py-0.5 rounded text-[11px]"
                {...props}
              >
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto my-2.5 rounded-md border border-blue-200/70">
              <table className="w-full text-left border-collapse text-[11.5px]">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#f4f7fb] text-zinc-900">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="px-2.5 py-1.5 border-b border-blue-200/70 text-zinc-950">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-2.5 py-1.5 border-b border-zinc-200/70 text-zinc-700 align-top">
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
