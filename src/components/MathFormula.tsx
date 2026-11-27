import katex from 'katex';

interface MathFormulaProps {
  tex: string;
  block?: boolean;
  className?: string;
}

export function MathFormula({ tex, block = false, className = '' }: MathFormulaProps) {
  const html = katex.renderToString(tex, {
    displayMode: block,
    throwOnError: false,
  });

  if (block) {
    return (
      <div
        className={`overflow-x-auto max-w-full py-1 ${className}`.trim()}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
