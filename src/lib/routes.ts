/** Routes that use a minimal layout without the full footer / map. */
export function isCatalogueRoute(path: string): boolean {
  return (
    path.startsWith('/collections/') ||
    path.startsWith('/products/') ||
    path.startsWith('/search') ||
    path === '/custom-orders'
  );
}

export function isHomeRoute(path: string): boolean {
  return path === '/';
}

export function isAdminRoute(path: string): boolean {
  return path.startsWith('/admin');
}

export function shouldShowFooter(path: string): boolean {
  return !isAdminRoute(path) && !isCatalogueRoute(path);
}

export function shouldShowPublicChrome(path: string): boolean {
  return !isAdminRoute(path);
}
