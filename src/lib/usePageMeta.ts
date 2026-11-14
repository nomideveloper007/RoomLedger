import { useEffect } from 'react';

const SITE_NAME = 'RoomLedger';

function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export interface PageMeta {
  /** Full document title. Use the "Page — RoomLedger" pattern. */
  title: string;
  description: string;
  /** Set false on private routes so they are never indexed. */
  indexable?: boolean;
  /** Overrides the canonical URL path, e.g. '/home' canonicalising to '/'. */
  canonicalPath?: string;
}

/**
 * Per-route document metadata (title, description, Open Graph, canonical URL).
 * Applied on mount and whenever the route content changes.
 */
export function usePageMeta({ title, description, indexable = true, canonicalPath }: PageMeta) {
  useEffect(() => {
    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'robots', indexable ? 'index,follow' : 'noindex,nofollow');

    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${canonicalPath ?? window.location.pathname}`;
      upsertMeta('property', 'og:url', url);
      // Open Graph requires an absolute image URL.
      upsertMeta('property', 'og:image', `${window.location.origin}/pwa-512x512.png`);

      let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', url);
    }
  }, [title, description, indexable, canonicalPath]);
}
