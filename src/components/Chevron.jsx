export default function Chevron({ open, size = 'w-2.5 h-2.5' }) {
  return (
    <span
      className={`inline-block ${size} border-r-[1.5px] border-b-[1.5px] border-ink-3 transition-transform duration-300 ${open ? '-rotate-[135deg]' : 'rotate-45'}`}
    />
  );
}
