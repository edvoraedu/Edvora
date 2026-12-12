import { useEffect } from 'react';

// Per-page SEO: title, description, canonical URL, Open Graph / Twitter text, robots.
export const SITE_URL = 'https://edvora.lk';
export const SITE_NAME = 'Edvora';
export const DEFAULT_DESCRIPTION =
  'Edvora is an online learning platform for Sri Lankan students. Join live Zoom classes, watch secure recorded lessons and learn from the best O/L and A/L teachers, from anywhere.';

const setMeta = (attr, key, value) => {
  if (value === undefined || value === null) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
};

const setCanonical = (href) => {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

export function usePageMeta({ title, description, path, noindex = false, image } = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Online Classes for O/L and A/L Students in Sri Lanka`;
    const desc = description || DEFAULT_DESCRIPTION;
    const url = `${SITE_URL}${path ?? window.location.pathname}`;
    document.title = fullTitle;
    setMeta('name', 'description', desc);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', url);
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', desc);
    if (image) {
      setMeta('property', 'og:image', image);
      setMeta('name', 'twitter:image', image);
    }
    setCanonical(url);
  }, [title, description, path, noindex, image]);
}
