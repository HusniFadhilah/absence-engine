'use client';
import { useEffect, useState } from 'react';

export function useWebGL() {
  const [ok, set] = useState<boolean | null>(null);
  useEffect(() => {
    try { const c = document.createElement('canvas'); set(!!(c.getContext('webgl2') || c.getContext('webgl'))); }
    catch { set(false); }
  }, []);
  return ok;
}
export function useReducedMotion() {
  const [r, set] = useState(false);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!m) return;
    const on = () => set(m.matches);
    on(); m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return r;
}
export function useVisible(ref: React.RefObject<Element | null>) {
  const [v, set] = useState(true);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return;
    const o = new IntersectionObserver(([e]) => set(e.isIntersecting));
    o.observe(ref.current);
    return () => o.disconnect();
  }, [ref]);
  return v;
}
