'use client';

import { useState } from 'react';
import { ImageOff } from 'lucide-react';

export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  const current = images[active];

  if (images.length === 0) {
    return (
      <div
        className="grid aspect-square w-full place-items-center rounded-[var(--st-radius)] border"
        style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)', color: 'var(--st-muted)' }}
      >
        <ImageOff className="size-10" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        className="overflow-hidden rounded-[var(--st-radius)] border"
        style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={current} alt={alt} className="aspect-square w-full object-cover" />
      </div>
      {images.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              className="size-16 overflow-hidden rounded-md border-2 transition"
              style={{ borderColor: index === active ? 'var(--st-primary)' : 'var(--st-border)' }}
              aria-label={`${alt} ${index + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
