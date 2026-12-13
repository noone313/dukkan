import Link from 'next/link';

export default function StorefrontNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <p className="text-5xl font-semibold tracking-tight" style={{ color: 'var(--st-primary)' }}>
        404
      </p>
      <h1 className="mt-3 text-lg font-semibold">الصفحة غير موجودة · Page not found</h1>
      <p className="mt-2 text-sm" style={{ color: 'var(--st-muted)' }}>
        ربما تغيّر الرابط أو أُزيلت الصفحة.
      </p>
      <Link
        href="."
        className="mt-6 inline-flex h-10 items-center rounded-[var(--st-radius)] px-6 text-sm font-medium"
        style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
      >
        العودة للرئيسية · Back to home
      </Link>
    </div>
  );
}
