import { useEffect, useState } from 'react';

export function useScrollSpy(sectionIds: string[], routeKey: string) {
  const [activeId, setActiveId] = useState<string>(sectionIds[0] || '');
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    setActiveId(sectionIds[0] || '');
    setProgress(0);

    const handleScroll = () => {
      const docEl = document.documentElement;
      const scrollTop = window.scrollY || docEl.scrollTop;
      const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, Math.round((scrollTop / maxScroll) * 100)));
      setProgress(pct);

      if (sectionIds.length === 0) return;

      let current = sectionIds[0];
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 130) {
          current = id;
        }
      }
      setActiveId(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [sectionIds.join('|'), routeKey]);

  return { activeId, progress };
}
