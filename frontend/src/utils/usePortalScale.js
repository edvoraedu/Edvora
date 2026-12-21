import { useEffect } from 'react';

// Logged-in portals size everything in rem. Adding `ev-portal` to <html> lets
// edvoraTheme.css grow the root font size gently on large / high-resolution
// screens, so dashboards stay readable instead of shrinking into a small column.
export default function usePortalScale() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('ev-portal');
    return () => root.classList.remove('ev-portal');
  }, []);
}
