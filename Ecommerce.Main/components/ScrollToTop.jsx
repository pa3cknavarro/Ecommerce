// Imports the effect hook that reacts to client-side route changes.
import { useEffect, useRef } from 'react';
// Imports the current location so scroll behavior follows navigation.
import { useLocation } from 'react-router-dom';

// Resets page scroll for normal route changes, but preserves it around product modals.
export default function ScrollToTop() {
  // Reads the current route pathname from React Router.
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);

  // Moves to the top after page navigation without disturbing the Store behind a modal.
  useEffect(() => {
    const isProductModalPath = path => path.startsWith('/products/');
    if (!isProductModalPath(pathname) && !isProductModalPath(previousPathname.current)) {
      window.scrollTo(0, 0);
    }
    previousPathname.current = pathname;
  }, [pathname]);

  // Renders nothing because this component only provides a route side effect.
  return null;
}