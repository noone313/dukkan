import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Locale } from '@dukkan/i18n';

export function Brand({ locale, size = 'md' }: { locale: Locale; size?: 'sm' | 'md' }) {
  return (
    <Link href={`/${locale}`} className="inline-flex items-center gap-2.5">
      <span
        className={`grid place-items-center rounded-xl bg-primary text-primary-foreground font-semibold ${size === 'md' ? 'size-9 text-lg' : 'size-7 text-sm'}`}
      >
        د
      </span>
      <span className="flex flex-col leading-tight">
        <span className={`font-semibold ${size === 'md' ? 'text-lg' : 'text-sm'}`}>{locale === 'ar' ? 'دكان' : 'Dukkan'}</span>
        <span className="text-[10px] text-muted-foreground">{locale === 'ar' ? 'منصة المتاجر' : 'Store platform'}</span>
      </span>
    </Link>
  );
}

export function AuthShell({
  locale,
  title,
  subtitle,
  children,
  footer,
}: {
  locale: Locale;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.55]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 15% 20%, color-mix(in srgb, var(--primary) 14%, transparent), transparent 42%), radial-gradient(circle at 85% 75%, color-mix(in srgb, var(--primary) 10%, transparent), transparent 45%)',
        }}
      />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Brand locale={locale} />
        </div>
        <div className="rounded-2xl border border-border bg-card p-7 shadow-sm">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>}
      </div>
    </div>
  );
}
