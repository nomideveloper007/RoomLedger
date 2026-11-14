import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Minimal history-based router.
 *
 * The app only needs three things: current path, programmatic navigation and links that do not
 * reload the page. A dependency-free implementation keeps the dashboard bundle unchanged and
 * works offline inside the PWA (route changes never hit the network).
 *
 * Direct refresh support comes from the SPA rewrite in vercel.json.
 */

interface RouterValue {
  path: string;
  navigate: (to: string, options?: { replace?: boolean }) => void;
}

const RouterContext = createContext<RouterValue | null>(null);

function normalizePath(pathname: string): string {
  const raw = (pathname || '/').split('?')[0].split('#')[0];
  const withSlash = raw.startsWith('/') ? raw : `/${raw}`;
  if (withSlash.length > 1 && withSlash.endsWith('/')) return withSlash.slice(0, -1);
  return withSlash || '/';
}

function scrollToId(id: string) {
  if (typeof document === 'undefined' || !id) return;
  const target = document.getElementById(id);
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Retries until the anchor exists. Routes are code-split, so the section a hash
 * points at can mount after the navigation has already happened.
 */
function scrollToHash(id: string, attempt = 0) {
  if (!id || typeof document === 'undefined') return;
  if (document.getElementById(id)) {
    scrollToId(id);
    return;
  }
  if (attempt >= 25) return;
  window.setTimeout(() => scrollToHash(id, attempt + 1), 60);
}

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [path, setPath] = useState<string>(() =>
    typeof window === 'undefined' ? '/' : normalizePath(window.location.pathname)
  );

  useEffect(() => {
    const handlePop = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  // Support "/#pricing" style deep links once the page has rendered.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const id = window.location.hash.replace('#', '');
    if (id) scrollToHash(id);
  }, [path]);

  const navigate = useCallback(
    (to: string, options?: { replace?: boolean }) => {
      if (typeof window === 'undefined') return;

      // In-page anchor on the current route.
      if (to.startsWith('#')) {
        scrollToHash(to.slice(1));
        window.history.replaceState(window.history.state, '', `${window.location.pathname}${to}`);
        return;
      }

      const [rawTarget, hash = ''] = to.split('#');
      const next = normalizePath(rawTarget);
      const url = hash ? `${next}#${hash}` : next;

      if (next === path) {
        if (hash) scrollToHash(hash);
        else window.scrollTo({ top: 0, behavior: 'auto' });
        // Keep the URL truthful even when only the hash changed.
        if (hash) window.history.replaceState({}, '', url);
        return;
      }

      if (options?.replace) window.history.replaceState({}, '', url);
      else window.history.pushState({}, '', url);

      setPath(next);

      if (hash) {
        // Wait for the new route's DOM before scrolling to the anchor.
        scrollToHash(hash);
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [path]
  );

  const value = useMemo<RouterValue>(() => ({ path, navigate }), [path, navigate]);

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
};

export function useRouter(): RouterValue {
  const value = useContext(RouterContext);
  if (!value) throw new Error('useRouter must be used inside <RouterProvider>');
  return value;
}

interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  replace?: boolean;
}

/** Anchor that navigates client-side but still exposes a real href (middle-click / SEO friendly). */
export const Link: React.FC<LinkProps> = ({ to, replace, onClick, children, ...rest }) => {
  const { navigate } = useRouter();

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (rest.target && rest.target !== '_self') return;
    event.preventDefault();
    navigate(to, { replace });
  };

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
};

/** Redirect helper used by route guards. */
export const Redirect: React.FC<{ to: string }> = ({ to }) => {
  const { navigate } = useRouter();
  useEffect(() => {
    navigate(to, { replace: true });
  }, [to, navigate]);
  return null;
};
