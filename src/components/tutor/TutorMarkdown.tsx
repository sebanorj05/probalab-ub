import React from 'react';
import { MathFormula } from '../MathFormula';

interface TutorMarkdownProps {
  content: string;
  className?: string;
}

function renderInlineTokens(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Soporta **negrita**, `código` y $latex$ en línea
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\$[^$\n]+\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const tokenKey = `${keyPrefix}-${idx++}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={tokenKey} className="font-semibold text-[var(--text-primary)]">
          {renderInlineTokens(token.slice(2, -2), `${tokenKey}-b`)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const inner = token.slice(1, -1);
      if (inner.includes('\\')) {
        nodes.push(
          <span
            key={tokenKey}
            className="inline-block px-1.5 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)] align-middle"
          >
            <MathFormula tex={inner} />
          </span>
        );
      } else {
        nodes.push(
          <code
            key={tokenKey}
            className="px-1.5 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-mono text-[12px] text-[var(--accent-amber)]"
          >
            {inner}
          </code>
        );
      }
    } else if (token.startsWith('$') && token.endsWith('$')) {
      const tex = token.slice(1, -1).trim();
      nodes.push(<MathFormula key={tokenKey} tex={tex} />);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function TutorMarkdown({ content, className = '' }: TutorMarkdownProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Bloque LaTeX $$ ... $$
    if (line.startsWith('$$')) {
      if (line.endsWith('$$') && line.length > 4) {
        const tex = line.slice(2, -2).trim();
        blocks.push(
          <div
            key={`math-${i}`}
            className="p-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
          >
            <MathFormula tex={tex} block />
          </div>
        );
        i += 1;
        continue;
      }

      const mathLines: string[] = [line.slice(2)];
      i += 1;
      while (i < lines.length && !lines[i].trim().endsWith('$$')) {
        mathLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        const last = lines[i].trim();
        mathLines.push(last.slice(0, -2));
        i += 1;
      }
      blocks.push(
        <div
          key={`math-block-${i}`}
          className="p-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
        >
          <MathFormula tex={mathLines.join('\n').trim()} block />
        </div>
      );
      continue;
    }

    // Bloque ```...```
    if (line.startsWith('```')) {
      const codeLines: string[] = [];
      const lang = line.slice(3).trim().toLowerCase();
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      const body = codeLines.join('\n').trim();
      if (lang === 'latex' || lang === 'tex' || lang === 'math') {
        blocks.push(
          <div
            key={`code-tex-${i}`}
            className="p-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
          >
            <MathFormula tex={body} block />
          </div>
        );
      } else {
        blocks.push(
          <pre
            key={`code-${i}`}
            className="p-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-mono text-xs overflow-x-auto text-[var(--text-primary)]"
          >
            {body}
          </pre>
        );
      }
      continue;
    }

    // Títulos ###, ##, #
    if (line.startsWith('### ')) {
      blocks.push(
        <h4
          key={`h3-${i}`}
          className="text-sm font-bold font-display text-[var(--accent-sky)] pt-1"
        >
          {renderInlineTokens(line.slice(4), `h3-${i}`)}
        </h4>
      );
      i += 1;
      continue;
    }
    if (line.startsWith('## ')) {
      blocks.push(
        <h3
          key={`h2-${i}`}
          className="text-base font-bold font-display text-[var(--text-primary)] pt-1"
        >
          {renderInlineTokens(line.slice(3), `h2-${i}`)}
        </h3>
      );
      i += 1;
      continue;
    }
    if (line.startsWith('# ')) {
      blocks.push(
        <h3
          key={`h1-${i}`}
          className="text-base font-bold font-display text-[var(--accent-amber)] pt-1"
        >
          {renderInlineTokens(line.slice(2), `h1-${i}`)}
        </h3>
      );
      i += 1;
      continue;
    }

    // Línea suelta con fórmula en backticks
    if (line.startsWith('`') && line.endsWith('`') && line.length > 2) {
      const inner = line.slice(1, -1);
      if (inner.includes('\\')) {
        blocks.push(
          <div
            key={`inline-tex-block-${i}`}
            className="p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
          >
            <MathFormula tex={inner} block />
          </div>
        );
        i += 1;
        continue;
      }
    }

    // Lista con viñetas
    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${startIdx}`} className="space-y-1.5 pl-4 list-disc text-sm text-[var(--text-secondary)]">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineTokens(item, `ul-${startIdx}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Lista numerada
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${startIdx}`} className="space-y-1.5 pl-5 list-decimal text-sm text-[var(--text-secondary)]">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineTokens(item, `ol-${startIdx}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Párrafo normal
    blocks.push(
      <p key={`p-${i}`} className="text-sm leading-relaxed text-[var(--text-secondary)]">
        {renderInlineTokens(line, `p-${i}`)}
      </p>
    );
    i += 1;
  }

  return <div className={`space-y-2.5 ${className}`.trim()}>{blocks}</div>;
}
