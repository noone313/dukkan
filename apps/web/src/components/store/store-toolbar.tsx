'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';

export interface StoreToolbarProps {
  q: string;
  sort: string;
  placeholder: string;
  sortLabel: string;
  sortOptions: { value: string; label: string }[];
}

export function StoreToolbar({ q, sort, placeholder, sortLabel, sortOptions }: StoreToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [term, setTerm] = useState(q);

  function navigate(mutate: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    mutate(params);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <form
        className="flex min-w-0 flex-1 items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          navigate((params) => {
            const value = term.trim();
            if (value) params.set('q', value);
            else params.delete('q');
          });
        }}
      >
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2" style={{ color: 'var(--st-muted)' }} />
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder={placeholder}
            className="h-10 w-full rounded-[var(--st-radius)] border ps-9 pe-3 text-sm outline-none"
            style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)', color: 'var(--st-fg)' }}
          />
        </div>
        <button
          type="submit"
          className="h-10 rounded-[var(--st-radius)] px-4 text-sm font-medium"
          style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
        >
          {placeholder.replace(/…$/, '')}
        </button>
      </form>

      <label className="flex items-center gap-2 text-xs" style={{ color: 'var(--st-muted)' }}>
        <span>{sortLabel}</span>
        <select
          value={sort}
          onChange={(event) =>
            navigate((params) => {
              params.set('sort', event.target.value);
            })
          }
          className="h-10 rounded-[var(--st-radius)] border px-2 text-sm outline-none"
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)', color: 'var(--st-fg)' }}
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
