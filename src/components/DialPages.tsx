import { Children, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export function DialPages({ children: content, size }: { children: ReactNode; size: number }) {
  const children = Children.toArray(content);
  const viewport = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const [page, setPage] = useState(0);
  const columns = Math.max(1, Math.floor((bounds.width + 22) / (size + 22)));
  const rowHeight = Math.ceil(size * 0.62) + 48;
  const rows = Math.max(1, Math.floor((bounds.height - 24 + 22) / (rowHeight + 22)));
  const capacity = columns * rows;
  const count = Math.ceil(children.length / capacity);
  const current = Math.min(page, count - 1);
  const go = (index: number, instant = false) => {
    const el = viewport.current;
    if (!el) return;
    const next = Math.max(0, Math.min(count - 1, index));
    el.scrollTo({ left: next * el.clientWidth, behavior: instant || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  useLayoutEffect(() => {
    const el = viewport.current!;
    const observer = new ResizeObserver(() => setBounds({ width: el.clientWidth, height: el.clientHeight }));
    observer.observe(el);
    setBounds({ width: el.clientWidth, height: el.clientHeight });
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    go(current, true);
    setPage(current);
  }, [bounds.width, capacity, count]);

  useLayoutEffect(() => {
    const el = viewport.current!;
    if (count < 2) return;
    let last = 0;
    let delta = 0;
    let turned = false;
    const wheel = (event: WheelEvent) => {
      // Let Chrome handle horizontal trackpad gestures and pinch zoom.
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (event.timeStamp - last > 150 || Math.sign(delta) !== Math.sign(event.deltaY)) {
        delta = 0;
        turned = false;
      }
      last = event.timeStamp;
      delta += event.deltaY * (event.deltaMode ? 40 : 1);
      if (!turned && Math.abs(delta) >= 30) {
        go(Math.round(el.scrollLeft / el.clientWidth) + Math.sign(delta));
        turned = true;
      }
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [count]);

  // One stable parent keeps pointer listeners alive when a dragged dial
  // crosses a page boundary. Hold near an edge to advance another page.
  useLayoutEffect(() => {
    const el = viewport.current!;
    if (count < 2) return;
    let direction = 0;
    let timer = 0;
    const stop = () => { clearInterval(timer); direction = 0; };
    const move = (e: PointerEvent) => {
      if (!(e.buttons & 1) || !el.querySelector('.is-dragging')) return stop();
      const rect = el.getBoundingClientRect();
      const next = e.clientY < rect.top || e.clientY > rect.bottom ? 0 :
        e.clientX <= rect.left + 20 ? -1 : e.clientX >= rect.right - 20 ? 1 : 0;
      if (direction === next) return;
      stop();
      direction = next;
      if (next) timer = window.setInterval(() => {
        go(Math.round(el.scrollLeft / el.clientWidth) + next, true);
      }, 520);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('blur', stop);
    return () => {
      stop();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('blur', stop);
    };
  }, [count]);

  const pages = Array.from({ length: count }, (_, i) => i);
  return (
    <section className="dial-pages" aria-label="Bookmarks"
      style={{ minHeight: rowHeight + 64 }}
      onKeyDown={e => {
        if (e.altKey || e.ctrlKey || e.metaKey || count < 2) return;
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        viewport.current?.focus({ preventScroll: true });
        go(current + (e.key === 'ArrowLeft' ? -1 : 1));
      }}>
      <div ref={viewport} className="dial-viewport" tabIndex={0}
        aria-label={`Bookmark page ${current + 1} of ${count}`}
        onScroll={e => setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {pages.map(i => (
          <span key={i} className="dial-snap" aria-hidden="true" style={{ left: i * 100 + '%' }} />
        ))}
        {children.map((child, i) => {
          const index = Math.floor(i / capacity);
          return <div key={(child as React.ReactElement).key ?? 'add'} className="dial-cell" style={{
            left: (index + (i % columns) / columns) * 100 + '%',
            width: 100 / columns + '%',
            top: 12 + Math.floor((i % capacity) / columns) * (rowHeight + 22),
          }}>{child}</div>;
        })}
      </div>
      {count > 1 && <>
        {[-1, 1].map(step => (
          <button key={step} type="button" className={'dial-arrow ' + (step < 0 ? 'prev' : 'next')}
            aria-label={step < 0 ? 'Previous bookmarks' : 'Next bookmarks'}
            disabled={current + step < 0 || current + step >= count}
            onClick={() => go(current + step)}>
            <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        ))}
        <nav className="dial-dots" aria-label="Bookmark pages">
          {pages.filter(i => Math.abs(i - Math.max(3, Math.min(current, count - 4))) <= 3).map(i =>
            <button type="button" key={i} aria-label={`Bookmark page ${i + 1} of ${count}`}
              aria-current={current === i ? 'page' : undefined} onClick={() => go(i)} />)}
        </nav>
      </>}
    </section>
  );
}
