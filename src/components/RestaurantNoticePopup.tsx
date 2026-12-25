'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export function RestaurantNoticePopup() {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="mm-center-popup"
      role="dialog"
      aria-modal="true"
      aria-label="Restaurant break and 2027 catering notice"
    >
      <div className="mm-center-popup__backdrop" onClick={() => setOpen(false)} />
      <div className="mm-center-popup__dialog">
        <button
          type="button"
          className="mm-center-popup__close"
          onClick={() => setOpen(false)}
          aria-label="Close notice"
        >
          ×
        </button>
        <div className="mm-center-popup__media">
          <picture>
            <source
              type="image/webp"
              srcSet="/assets/images/restaurant-break-notice-480w.webp 480w, /assets/images/restaurant-break-notice-640w.webp 640w"
              sizes="(max-width: 520px) 92vw, 480px"
            />
            <img
              src="/assets/images/restaurant-break-notice-640w.webp"
              alt="We're taking a short break! Our restaurant will be temporarily closed from 24 December 2026 to 7 February 2027. We're still accepting 2027 catering inquiries."
              width={960}
              height={1200}
              decoding="async"
              fetchPriority="high"
            />
          </picture>
        </div>
        <div className="mm-center-popup__actions">
          <Link
            href="/catering/"
            className="mm-center-popup__cta"
            onClick={() => setOpen(false)}
          >
            2027 Catering Inquiries <span aria-hidden="true">↗</span>
          </Link>
          <button
            type="button"
            className="mm-center-popup__dismiss"
            onClick={() => setOpen(false)}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
