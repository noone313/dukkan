import { NextResponse, type NextRequest } from 'next/server';

const LOCALES = ['ar', 'en'] as const;
const PUBLIC_FILES = /^\/(favicon\.ico|robots\.txt|sitemap\.xml|icon\.svg|manifest\.webmanifest)$/;
const STATIC_ASSET = /\.(?:ico|png|jpe?g|webp|avif|gif|svg|css|js|txt|xml|webmanifest|woff2?)$/i;
// Path-based tenancy is the default; subdomains are opt-in.
const SUBDOMAINS_ENABLED = process.env.ENABLE_SUBDOMAINS === 'true';
const PREVIEW_KEYS = [
  'theme',
  'color',
  'accent',
  'radius',
  'motion',
  'hidden',
  'fontAr',
  'fontEn',
  'annAr',
  'annEn',
  'hAr',
  'hEn',
  'hsAr',
  'hsEn',
  'productView',
  'showFilters',
  'showReviews',
  // FIX: gallery and market theme options for live preview
  'gridMode',
  'imageRatio',
  'priceVisibility',
  'gridDensity',
  'showSidebar',
  'showDiscountBadge',
  // FIX: journal and boutique theme options for live preview
  'layoutStyle',
  'showAuthorByline',
  'featuredHero',
  'heroStyle',
  'cardHover',
  'showQuickAdd',
] as const;

function localeFromCookie(req: NextRequest): 'ar' | 'en' {
  const value = req.cookies.get('NEXT_LOCALE')?.value;
  return value === 'en' ? 'en' : 'ar';
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || PUBLIC_FILES.test(pathname) || STATIC_ASSET.test(pathname)) {
    return NextResponse.next();
  }

  const host = (req.headers.get('host') ?? '').split(':')[0] ?? '';
  const locale = localeFromCookie(req);
  const sub = host.endsWith('.localhost') ? host.slice(0, -'.localhost'.length) : '';

  // Live theme preview: pass appearance overrides from the query string to the
  // storefront layout through a request header (layouts cannot read searchParams).
  const previewHeaders = new Headers(req.headers);
  // REVIEW-FIX: strip client-supplied x-store-preview to prevent header spoofing
  previewHeaders.delete('x-store-preview');
  previewHeaders.set('x-pathname', pathname);
  if (req.nextUrl.searchParams.get('preview') === '1') {
    const overrides: Record<string, string> = {};
    for (const key of PREVIEW_KEYS) {
      const value = req.nextUrl.searchParams.get(key);
      if (value) overrides[key] = value;
    }
    previewHeaders.set('x-store-preview', encodeURIComponent(JSON.stringify(overrides)));
  }

  if (SUBDOMAINS_ENABLED && sub && sub !== 'www') {
    const url = req.nextUrl.clone();
    const rest = pathname === '/' ? '' : pathname;
    const alreadyLocale = /^\/(ar|en)(\/|$)/.test(rest);
    url.pathname = alreadyLocale ? rest : `/${locale}/s/${sub}${rest}`;
    previewHeaders.set('x-pathname', url.pathname);
    return NextResponse.rewrite(url, { request: { headers: previewHeaders } });
  }

  if (/\/(ar|en)(\/|$)/.test(pathname) && req.nextUrl.searchParams.get('preview') === '1') {
    return NextResponse.next({ request: { headers: previewHeaders } });
  }

  if (/^\/(ar|en)(\/|$)/.test(pathname)) return NextResponse.next({ request: { headers: previewHeaders } });
  if (pathname === '/' || pathname === '') {
    const url = req.nextUrl.clone();
    url.pathname = `/${locale}`;
    return NextResponse.redirect(url);
  }
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
