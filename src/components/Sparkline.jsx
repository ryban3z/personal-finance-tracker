/**
 * Inline SVG sparkline. Pass a series of numbers; nulls are skipped.
 */
export default function Sparkline({ values, width = 120, height = 28, stroke = '#8C6415', strokeWidth = 1.25 }) {
  const clean = values.map(v => (v === null || v === undefined || Number.isNaN(v) ? null : v));
  const numeric = clean.filter(v => v !== null);
  if (numeric.length < 2) return <span className="inline-block" style={{ width, height }} />;

  const min = Math.min(...numeric);
  const max = Math.max(...numeric);
  const range = max - min || 1;
  const stepX = width / (clean.length - 1);

  let d = '';
  let started = false;
  clean.forEach((v, i) => {
    if (v === null) return;
    const x = i * stepX;
    const y = height - ((v - min) / range) * height;
    d += (started ? ' L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
    started = true;
  });

  return (
    <svg width={width} height={height} className="overflow-visible">
      <path d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
