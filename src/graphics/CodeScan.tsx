import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useEffect, useRef, useState} from 'react';

const CODE = `int sum(int *a, int n) {
  int total;
  for (int i = 0; i <= n; i++)
    total += a[i];
  return total;
}

int main(void) {
  int *a = calloc(4, sizeof *a);
  int big = INT_MAX;
  big += sum(a, 4) + 1;
  return big;
}`.split('\n');

const FINDINGS: Record<number, {tool: string; text: string}> = {
  1: {tool: 'gcc -Wall', text: "'total' is used uninitialized"},
  2: {tool: 'cppcheck', text: 'loop runs one step past the array'},
  3: {tool: 'ASan', text: 'heap-buffer-overflow, READ of size 4'},
  8: {tool: 'cppcheck', text: 'memory leak: a'},
  10: {tool: 'UBSan', text: 'signed integer overflow'},
};

// A C submission under review. The scan line follows the cursor; on its own it sweeps once and rests on the overflow.
export function CodeScan() {
  const ref = useRef<HTMLPreElement>(null);
  const [line, setLine] = useState(3);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      let at = CODE.length;
      timer = window.setInterval(() => {
        setLine(--at);
        if (at === 3) clearInterval(timer);
      }, 130);
    }, {threshold: 0.6});
    seen.observe(ref.current!);
    const stop = () => { seen.disconnect(); clearInterval(timer); };
    ref.current!.addEventListener('pointerenter', stop);
    return stop;
  }, []);

  const finding = FINDINGS[line];
  return (
    <VStack gap={3}>
      <pre ref={ref} className="code-scan" tabIndex={0} aria-label="A C program with five defects. Use the arrow keys to move the scan line."
        onKeyDown={(event) => {
          const move = {ArrowDown: 1, ArrowUp: -1}[event.key];
          if (!move) return;
          event.preventDefault();
          setLine((l) => Math.min(CODE.length - 1, Math.max(0, l + move)));
        }}>
        {CODE.map((text, i) => (
          <code key={i} onPointerEnter={() => setLine(i)}
            className={[FINDINGS[i] && 'is-bad', i === line && 'is-scanned'].filter(Boolean).join(' ') || undefined}>
            {text || ' '}
          </code>
        ))}
      </pre>
      <VStack className="code-report" aria-live="polite">
        <Text type="body" weight="semibold">{finding ? `${finding.tool}, line ${line + 1}` : `Line ${line + 1}`}</Text>
        <Text type="body">{finding ? finding.text : 'nothing to report'}</Text>
      </VStack>
      <Text type="supporting" color="secondary">Illustration of the checks, not AutoGrader’s own output.</Text>
    </VStack>
  );
}
