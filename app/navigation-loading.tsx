'use client';

import { useEffect, useState } from 'react';
import LoadingIndicator from './loading-indicator';

export default function NavigationLoading() {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let delay: ReturnType<typeof setTimeout> | undefined;
    let reset: ReturnType<typeof setTimeout> | undefined;
    const clear = () => { clearTimeout(delay); clearTimeout(reset); setLoading(false); };
    const navigate = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target.closest('a[href]') as HTMLAnchorElement | null : null;
      if (!target || target.hasAttribute('download') || (target.target && target.target !== '_self')) return;
      const url = new URL(target.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      clearTimeout(delay); clearTimeout(reset);
      delay = setTimeout(() => setLoading(true), 180);
      reset = setTimeout(clear, 12000);
    };
    document.addEventListener('click', navigate);
    window.addEventListener('pageshow', clear);
    return () => { document.removeEventListener('click', navigate); window.removeEventListener('pageshow', clear); clearTimeout(delay); clearTimeout(reset); };
  }, []);
  return loading ? <LoadingIndicator /> : null;
}
