'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getNextOpenBookingDate, validateBookingDate } from '@/lib/restaurant-schedule';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          'error-callback'?: (errorCode?: string) => boolean | void;
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

let turnstileLoadPromise: Promise<void> | null = null;

function ensureTurnstileLoaded(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (turnstileLoadPromise) return turnstileLoadPromise;

  turnstileLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-cf-turnstile="true"]');
    if (existing) {
      const check = window.setInterval(() => {
        if (window.turnstile) {
          window.clearInterval(check);
          resolve();
        }
      }, 50);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.dataset.cfTurnstile = 'true';
    script.onload = () => resolve();
    script.onerror = () => {
      turnstileLoadPromise = null;
      reject(new Error('Failed to load Cloudflare Turnstile'));
    };
    document.head.appendChild(script);
  });

  return turnstileLoadPromise;
}

export function SiteScripts({ turnstileSiteKey = '' }: { turnstileSiteKey?: string }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    const cleanups: Array<() => void> = [];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Sync body landing-page class for root route
    const isRoot = pathname === '/' || pathname === '';
    document.body.classList.toggle('landing-page', isRoot);

    // 1. Restaurant hero slider
    const slider = document.querySelector<HTMLElement>('[data-restaurant-slider]');
    if (slider) {
      const track = slider.querySelector<HTMLElement>('[data-slider-track]');
      const slides = [...slider.querySelectorAll<HTMLElement>('[data-slider-slide]')];
      const dots = [...slider.querySelectorAll<HTMLElement>('[data-slider-dot]')];
      const previous = slider.querySelector<HTMLElement>('[data-slider-prev]');
      const next = slider.querySelector<HTMLElement>('[data-slider-next]');
      const content = slider.querySelector<HTMLElement>('[data-slider-content]');
      let currentIndex = 0;
      let autoplayId: number | undefined;
      let touchStartX = 0;

      const showSlide = (index: number) => {
        if (!track || slides.length === 0) return;
        currentIndex = (index + slides.length) % slides.length;
        track.style.transform = `translateX(-${currentIndex * 100}%)`;
        slides.forEach((slide, slideIndex) => {
          slide.classList.toggle('is-active', slideIndex === currentIndex);
          slide.setAttribute('aria-hidden', slideIndex === currentIndex ? 'false' : 'true');
        });
        dots.forEach((dot, dotIndex) => {
          const isActive = dotIndex === currentIndex;
          dot.classList.toggle('is-active', isActive);
          dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        if (content) {
          content.classList.remove('is-changing');
          window.requestAnimationFrame(() => content.classList.add('is-changing'));
        }
      };

      const stopAutoplay = () => window.clearInterval(autoplayId);
      const startAutoplay = () => {
        if (reduceMotion) return;
        stopAutoplay();
        autoplayId = window.setInterval(() => showSlide(currentIndex + 1), 6500);
      };

      const onPrev = () => { showSlide(currentIndex - 1); startAutoplay(); };
      const onNext = () => { showSlide(currentIndex + 1); startAutoplay(); };
      previous?.addEventListener('click', onPrev);
      next?.addEventListener('click', onNext);

      const dotHandlers = dots.map((dot) => {
        const handler = () => { showSlide(Number(dot.dataset.sliderDot)); startAutoplay(); };
        dot.addEventListener('click', handler);
        return { dot, handler };
      });

      const onTouchStart = (e: TouchEvent) => { touchStartX = e.changedTouches[0].screenX; stopAutoplay(); };
      const onTouchEnd = (e: TouchEvent) => {
        const touchEndX = e.changedTouches[0].screenX;
        if (touchStartX - touchEndX > 45) showSlide(currentIndex + 1);
        else if (touchEndX - touchStartX > 45) showSlide(currentIndex - 1);
        startAutoplay();
      };
      const onFocusOut = (e: FocusEvent) => {
        if (!slider.contains(e.relatedTarget as Node)) startAutoplay();
      };

      slider.addEventListener('mouseenter', stopAutoplay);
      slider.addEventListener('mouseleave', startAutoplay);
      slider.addEventListener('focusin', stopAutoplay);
      slider.addEventListener('focusout', onFocusOut);
      slider.addEventListener('touchstart', onTouchStart, { passive: true });
      slider.addEventListener('touchend', onTouchEnd, { passive: true });

      showSlide(0);
      startAutoplay();

      cleanups.push(() => {
        stopAutoplay();
        previous?.removeEventListener('click', onPrev);
        next?.removeEventListener('click', onNext);
        dotHandlers.forEach(({ dot, handler }) => dot.removeEventListener('click', handler));
        slider.removeEventListener('mouseenter', stopAutoplay);
        slider.removeEventListener('mouseleave', startAutoplay);
        slider.removeEventListener('focusin', stopAutoplay);
        slider.removeEventListener('focusout', onFocusOut);
        slider.removeEventListener('touchstart', onTouchStart);
        slider.removeEventListener('touchend', onTouchEnd);
      });
    }

    // 2. Restaurant dish carousel
    const rCarousel = document.querySelector<HTMLElement>('[data-restaurant-carousel]');
    if (rCarousel) {
      const track = rCarousel.querySelector<HTMLElement>('[data-carousel-track]');
      const slides = [...rCarousel.querySelectorAll<HTMLElement>('[data-carousel-slide]')];
      const dots = [...rCarousel.querySelectorAll<HTMLElement>('[data-carousel-dot]')];
      const previous = rCarousel.querySelector<HTMLElement>('[data-carousel-prev]');
      const next = rCarousel.querySelector<HTMLElement>('[data-carousel-next]');
      let currentIndex = 0;
      let autoplayId: number | undefined;
      let touchStartX = 0;

      const getSlidesPerView = () => (window.matchMedia('(max-width: 38rem)').matches ? 1 : 3);
      const getPageCount = () => Math.max(1, Math.ceil(slides.length / getSlidesPerView()));

      const showSlide = (index: number) => {
        if (!track || slides.length === 0) return;
        const slidesPerView = getSlidesPerView();
        const pageCount = getPageCount();
        const currentPage = (Math.floor(index / slidesPerView) + pageCount) % pageCount;
        currentIndex = currentPage * slidesPerView;
        track.style.transform = `translateX(-${currentPage * 100}%)`;
        slides.forEach((slide, slideIndex) => {
          const isActive = slideIndex >= currentIndex && slideIndex < currentIndex + slidesPerView;
          slide.setAttribute('aria-hidden', isActive ? 'false' : 'true');
        });
        dots.forEach((dot, dotIndex) => {
          const isVisible = dotIndex < pageCount;
          const isActive = dotIndex === currentPage;
          dot.hidden = !isVisible;
          dot.classList.toggle('is-active', isActive);
          dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
      };

      const stopAutoplay = () => window.clearInterval(autoplayId);
      const startAutoplay = () => {
        if (reduceMotion) return;
        stopAutoplay();
        autoplayId = window.setInterval(() => showSlide(currentIndex + 1), 5000);
      };

      const onPrev = () => { showSlide(currentIndex - getSlidesPerView()); startAutoplay(); };
      const onNext = () => { showSlide(currentIndex + getSlidesPerView()); startAutoplay(); };
      const onResize = () => showSlide(currentIndex);
      const onTouchStart = (e: TouchEvent) => { touchStartX = e.changedTouches[0].screenX; stopAutoplay(); };
      const onTouchEnd = (e: TouchEvent) => {
        const touchEndX = e.changedTouches[0].screenX;
        if (touchStartX - touchEndX > 45) showSlide(currentIndex + 1);
        else if (touchEndX - touchStartX > 45) showSlide(currentIndex - 1);
        startAutoplay();
      };
      const onFocusOut = (e: FocusEvent) => {
        if (!rCarousel.contains(e.relatedTarget as Node)) startAutoplay();
      };

      previous?.addEventListener('click', onPrev);
      next?.addEventListener('click', onNext);
      const dotHandlers = dots.map((dot) => {
        const handler = () => { showSlide(Number(dot.dataset.carouselDot) * getSlidesPerView()); startAutoplay(); };
        dot.addEventListener('click', handler);
        return { dot, handler };
      });
      rCarousel.addEventListener('mouseenter', stopAutoplay);
      rCarousel.addEventListener('mouseleave', startAutoplay);
      rCarousel.addEventListener('focusin', stopAutoplay);
      rCarousel.addEventListener('focusout', onFocusOut);
      rCarousel.addEventListener('touchstart', onTouchStart, { passive: true });
      rCarousel.addEventListener('touchend', onTouchEnd, { passive: true });
      window.addEventListener('resize', onResize);

      showSlide(0);
      startAutoplay();

      cleanups.push(() => {
        stopAutoplay();
        previous?.removeEventListener('click', onPrev);
        next?.removeEventListener('click', onNext);
        dotHandlers.forEach(({ dot, handler }) => dot.removeEventListener('click', handler));
        rCarousel.removeEventListener('mouseenter', stopAutoplay);
        rCarousel.removeEventListener('mouseleave', startAutoplay);
        rCarousel.removeEventListener('focusin', stopAutoplay);
        rCarousel.removeEventListener('focusout', onFocusOut);
        rCarousel.removeEventListener('touchstart', onTouchStart);
        rCarousel.removeEventListener('touchend', onTouchEnd);
        window.removeEventListener('resize', onResize);
      });
    }

    // 3. Food truck carousel
    const ftCarousel = document.querySelector<HTMLElement>('[data-carousel]');
    if (ftCarousel) {
      const track = ftCarousel.querySelector<HTMLElement>('[data-carousel-track]');
      const slides = [...ftCarousel.querySelectorAll<HTMLElement>('[data-carousel-slide]')];
      const dots = [...ftCarousel.querySelectorAll<HTMLElement>('[data-carousel-dot]')];
      const previousButton = ftCarousel.querySelector<HTMLElement>('[data-carousel-prev]');
      const nextButton = ftCarousel.querySelector<HTMLElement>('[data-carousel-next]');
      const getVisibleSlides = () => (window.innerWidth <= 544 ? 1 : window.innerWidth <= 832 ? 2 : 3);
      let visibleSlides = getVisibleSlides();
      let currentIndex = 0;
      let autoAdvance: number | undefined;

      const updateCarousel = (nextIndex: number) => {
        if (!track || slides.length === 0) return;
        const maxIndex = Math.max(0, slides.length - visibleSlides);
        currentIndex = Math.max(0, Math.min(nextIndex, maxIndex));
        track.style.transform = `translate3d(-${currentIndex * (100 / visibleSlides)}%, 0, 0)`;
        slides.forEach((slide, index) => {
          slide.setAttribute('aria-hidden', String(!(index >= currentIndex && index < currentIndex + visibleSlides)));
        });
        dots.forEach((dot, index) => {
          const isActive = index === currentIndex;
          dot.classList.toggle('is-active', isActive);
          dot.setAttribute('aria-current', String(isActive));
          dot.hidden = index > maxIndex;
        });
      };

      const moveCarousel = (direction: number) => {
        const maxIndex = Math.max(0, slides.length - visibleSlides);
        const nextIndex = currentIndex + direction;
        updateCarousel(nextIndex > maxIndex ? 0 : nextIndex < 0 ? maxIndex : nextIndex);
      };

      const stopAuto = () => window.clearInterval(autoAdvance);
      const startAuto = () => {
        stopAuto();
        if (!reduceMotion) autoAdvance = window.setInterval(() => updateCarousel(currentIndex + 1), 5500);
      };

      const onPrev = () => { moveCarousel(-1); startAuto(); };
      const onNext = () => { moveCarousel(1); startAuto(); };
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); moveCarousel(-1); startAuto(); }
        if (e.key === 'ArrowRight') { e.preventDefault(); moveCarousel(1); startAuto(); }
      };
      const onResize = () => {
        const nextV = getVisibleSlides();
        if (nextV !== visibleSlides) { visibleSlides = nextV; updateCarousel(currentIndex); }
      };
      const onVis = () => (document.hidden ? stopAuto() : startAuto());
      const onFocusOut = (e: FocusEvent) => {
        if (!ftCarousel.contains(e.relatedTarget as Node)) startAuto();
      };

      previousButton?.addEventListener('click', onPrev);
      nextButton?.addEventListener('click', onNext);
      const dotHandlers = dots.map((dot) => {
        const handler = () => { updateCarousel(Number(dot.dataset.carouselDot)); startAuto(); };
        dot.addEventListener('click', handler);
        return { dot, handler };
      });
      ftCarousel.addEventListener('mouseenter', stopAuto);
      ftCarousel.addEventListener('mouseleave', startAuto);
      ftCarousel.addEventListener('focusin', stopAuto);
      ftCarousel.addEventListener('focusout', onFocusOut);
      ftCarousel.addEventListener('keydown', onKeyDown);
      window.addEventListener('resize', onResize);
      document.addEventListener('visibilitychange', onVis);

      updateCarousel(0);
      startAuto();

      cleanups.push(() => {
        stopAuto();
        previousButton?.removeEventListener('click', onPrev);
        nextButton?.removeEventListener('click', onNext);
        dotHandlers.forEach(({ dot, handler }) => dot.removeEventListener('click', handler));
        ftCarousel.removeEventListener('mouseenter', stopAuto);
        ftCarousel.removeEventListener('mouseleave', startAuto);
        ftCarousel.removeEventListener('focusin', stopAuto);
        ftCarousel.removeEventListener('focusout', onFocusOut);
        ftCarousel.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVis);
      });
    }

    // 4. Menu carousel
    const menuCarousel = document.querySelector<HTMLElement>('[data-menu-carousel]');
    if (menuCarousel) {
      const track = menuCarousel.querySelector<HTMLElement>('[data-menu-carousel-track]');
      const slides = [...menuCarousel.querySelectorAll<HTMLElement>('[data-menu-carousel-slide]')];
      const dots = [...menuCarousel.querySelectorAll<HTMLElement>('[data-menu-carousel-dot]')];
      const previousButton = menuCarousel.querySelector<HTMLElement>('[data-menu-carousel-prev]');
      const nextButton = menuCarousel.querySelector<HTMLElement>('[data-menu-carousel-next]');
      const getVisibleSlides = () =>
        window.innerWidth <= 544 ? 1 : window.innerWidth <= 768 ? 2 : window.innerWidth <= 1024 ? 3 : 4;
      let visibleSlides = getVisibleSlides();
      let currentIndex = 0;
      let autoAdvance: number | undefined;

      const updateMenuCarousel = (nextIndex: number) => {
        if (!track || slides.length === 0) return;
        const maxIndex = Math.max(0, slides.length - visibleSlides);
        currentIndex = Math.max(0, Math.min(nextIndex, maxIndex));
        const slideWidth = slides[0]?.getBoundingClientRect().width || 0;
        const style = window.getComputedStyle(track);
        const gap = Number.parseFloat(style.columnGap || style.gap) || 0;
        track.style.transform = `translate3d(-${currentIndex * (slideWidth + gap)}px, 0, 0)`;
        slides.forEach((slide, index) => {
          const isVisible = index >= currentIndex && index < currentIndex + visibleSlides;
          slide.setAttribute('aria-hidden', String(!isVisible));
          (slide as HTMLElement & { inert: boolean }).inert = !isVisible;
        });
        dots.forEach((dot, index) => {
          const isActive = index === currentIndex;
          dot.classList.toggle('is-active', isActive);
          dot.setAttribute('aria-current', String(isActive));
          dot.hidden = index > maxIndex;
        });
      };

      const moveMenuCarousel = (dir: number) => {
        const maxIndex = Math.max(0, slides.length - visibleSlides);
        const nextIndex = currentIndex + dir;
        updateMenuCarousel(nextIndex > maxIndex ? 0 : nextIndex < 0 ? maxIndex : nextIndex);
      };

      const stopMenuAuto = () => window.clearInterval(autoAdvance);
      const startMenuAuto = () => {
        stopMenuAuto();
        if (!reduceMotion) autoAdvance = window.setInterval(() => moveMenuCarousel(1), 6000);
      };

      const onPrev = () => { moveMenuCarousel(-1); startMenuAuto(); };
      const onNext = () => { moveMenuCarousel(1); startMenuAuto(); };
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); moveMenuCarousel(-1); startMenuAuto(); }
        if (e.key === 'ArrowRight') { e.preventDefault(); moveMenuCarousel(1); startMenuAuto(); }
      };
      const onResize = () => {
        const nextV = getVisibleSlides();
        if (nextV !== visibleSlides) { visibleSlides = nextV; updateMenuCarousel(currentIndex); }
      };
      const onVis = () => (document.hidden ? stopMenuAuto() : startMenuAuto());
      const onFocusOut = (e: FocusEvent) => {
        if (!menuCarousel.contains(e.relatedTarget as Node)) startMenuAuto();
      };

      previousButton?.addEventListener('click', onPrev);
      nextButton?.addEventListener('click', onNext);
      const dotHandlers = dots.map((dot) => {
        const handler = () => { updateMenuCarousel(Number(dot.dataset.menuCarouselDot)); startMenuAuto(); };
        dot.addEventListener('click', handler);
        return { dot, handler };
      });
      menuCarousel.addEventListener('mouseenter', stopMenuAuto);
      menuCarousel.addEventListener('mouseleave', startMenuAuto);
      menuCarousel.addEventListener('focusin', stopMenuAuto);
      menuCarousel.addEventListener('focusout', onFocusOut);
      menuCarousel.addEventListener('keydown', onKeyDown);
      window.addEventListener('resize', onResize);
      document.addEventListener('visibilitychange', onVis);

      updateMenuCarousel(0);
      startMenuAuto();

      cleanups.push(() => {
        stopMenuAuto();
        previousButton?.removeEventListener('click', onPrev);
        nextButton?.removeEventListener('click', onNext);
        dotHandlers.forEach(({ dot, handler }) => dot.removeEventListener('click', handler));
        menuCarousel.removeEventListener('mouseenter', stopMenuAuto);
        menuCarousel.removeEventListener('mouseleave', startMenuAuto);
        menuCarousel.removeEventListener('focusin', stopMenuAuto);
        menuCarousel.removeEventListener('focusout', onFocusOut);
        menuCarousel.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVis);
      });
    }

    // 5. Menu Lightbox
    const menuLightbox = document.querySelector<HTMLElement>('[data-menu-lightbox]');
    if (menuLightbox) {
      const lightboxImage = menuLightbox.querySelector<HTMLImageElement>('[data-menu-lightbox-image]');
      const lightboxCaption = menuLightbox.querySelector<HTMLElement>('[data-menu-lightbox-caption]');
      const closeButton = menuLightbox.querySelector<HTMLElement>('.menu-lightbox__close');
      let lastFocused: HTMLElement | null = null;

      const closeLightbox = () => {
        menuLightbox.hidden = true;
        document.body.classList.remove('menu-lightbox-open');
        if (lightboxImage) {
          lightboxImage.src =
            'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
        }
        lastFocused?.focus();
      };

      const triggers = [...document.querySelectorAll<HTMLElement>('[data-menu-lightbox-trigger]')];
      const triggerHandlers = triggers.map((trigger) => {
        const handler = () => {
          lastFocused = trigger;
          if (lightboxImage) {
            lightboxImage.src = trigger.dataset.menuLightboxSrc || '';
            lightboxImage.alt = trigger.dataset.menuLightboxAlt || '';
          }
          if (lightboxCaption) lightboxCaption.textContent = trigger.dataset.menuLightboxAlt || '';
          menuLightbox.hidden = false;
          document.body.classList.add('menu-lightbox-open');
          closeButton?.focus();
        };
        trigger.addEventListener('click', handler);
        return { trigger, handler };
      });

      const closeTargets = [...menuLightbox.querySelectorAll<HTMLElement>('[data-menu-lightbox-close]')];
      closeTargets.forEach((t) => t.addEventListener('click', closeLightbox));
      const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !menuLightbox.hidden) closeLightbox(); };
      document.addEventListener('keydown', onEsc);

      cleanups.push(() => {
        triggerHandlers.forEach(({ trigger, handler }) => trigger.removeEventListener('click', handler));
        closeTargets.forEach((t) => t.removeEventListener('click', closeLightbox));
        document.removeEventListener('keydown', onEsc);
        document.body.classList.remove('menu-lightbox-open');
      });
    }

    // 6. Scroll reveal ([data-reveal] and .reveal-on-scroll)
    const revealEls = [...document.querySelectorAll<HTMLElement>('[data-reveal], .reveal-on-scroll')];
    if (revealEls.length) {
      if (reduceMotion || !('IntersectionObserver' in window)) {
        revealEls.forEach((el) => el.classList.add('is-visible'));
      } else {
        const observer = new IntersectionObserver(
          (entries, obs) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                const target = entry.target as HTMLElement;
                if (target.dataset.revealDelay) {
                  target.style.setProperty('--reveal-delay', `${target.dataset.revealDelay}ms`);
                }
                target.classList.add('is-visible');
                obs.unobserve(target);
              }
            });
          },
          { threshold: 0.12 }
        );
        revealEls.forEach((el, index) => {
          if (el.classList.contains('reveal-on-scroll') && !el.dataset.revealDelay && el.closest('.food-gallery, .menu-grid, .catered-gallery')) {
            el.dataset.revealDelay = String((index % 5) * 70);
          }
          observer.observe(el);
        });
        cleanups.push(() => observer.disconnect());
      }
    }

    // 7. Animated counters
    const counters = [...document.querySelectorAll<HTMLElement>('[data-count-to]')];
    if (counters.length) {
      const animateCounter = (counter: HTMLElement) => {
        const target = Number(counter.dataset.countTo);
        if (reduceMotion) { counter.textContent = String(target); return; }
        const duration = 850;
        const start = performance.now();
        counter.textContent = '0';
        const tick = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          counter.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
          if (progress < 1) window.requestAnimationFrame(tick);
        };
        window.requestAnimationFrame(tick);
      };
      if ('IntersectionObserver' in window) {
        const cObs = new IntersectionObserver(
          (entries, obs) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                animateCounter(entry.target as HTMLElement);
                obs.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.6 }
        );
        counters.forEach((c) => cObs.observe(c));
        cleanups.push(() => cObs.disconnect());
      }
    }

    // 8. FAQ accordions
    const faqToggles = [...document.querySelectorAll<HTMLElement>('[data-faq-toggle]')];
    const faqHandlers = faqToggles.map((toggle) => {
      const handler = () => {
        const controls = toggle.getAttribute('aria-controls');
        const answer = controls ? document.getElementById(controls) : null;
        const isExpanded = toggle.getAttribute('aria-expanded') === 'true';

        // Support both food-truck hidden attribute and restaurant CSS transition style
        if (answer?.hasAttribute('hidden') || (!isExpanded && answer?.hidden)) {
          faqToggles.forEach((other) => {
            const otherId = other.getAttribute('aria-controls');
            const otherAns = otherId ? document.getElementById(otherId) : null;
            other.setAttribute('aria-expanded', 'false');
            if (otherAns) {
              otherAns.style.maxHeight = '0px';
              otherAns.hidden = true;
              otherAns.classList.remove('is-open');
            }
          });
          toggle.setAttribute('aria-expanded', String(!isExpanded));
          if (answer) {
            answer.hidden = isExpanded;
            if (!isExpanded) {
              answer.classList.add('is-open');
              answer.style.maxHeight = `${answer.scrollHeight}px`;
            }
          }
          return;
        }

        toggle.setAttribute('aria-expanded', isExpanded ? 'false' : 'true');
        if (answer) {
          if (isExpanded) {
            answer.style.maxHeight = `${answer.scrollHeight}px`;
            window.requestAnimationFrame(() => {
              answer.classList.remove('is-open');
              answer.setAttribute('aria-hidden', 'true');
              answer.style.maxHeight = '0px';
            });
          } else {
            answer.hidden = false;
            answer.classList.add('is-open');
            answer.setAttribute('aria-hidden', 'false');
            window.requestAnimationFrame(() => {
              answer.style.maxHeight = `${answer.scrollHeight}px`;
            });
          }
        }
      };
      toggle.addEventListener('click', handler);
      return { toggle, handler };
    });
    cleanups.push(() => faqHandlers.forEach(({ toggle, handler }) => toggle.removeEventListener('click', handler)));

    // 9. Intercept forms inside <main>, attach Cloudflare Turnstile, and submit to /api/submit
    const mainEl = document.querySelector('main');
    const forms = mainEl ? [...mainEl.querySelectorAll('form')] : [];
    const formHandlers = forms.map((form) => {
      const submitBtn = form.querySelector<HTMLButtonElement>('button[type="submit"], input[type="submit"]');
      const bookingDateInput = form.querySelector<HTMLInputElement>('input[name="booking_date"]');
      let turnstileWrap: HTMLDivElement | null = null;
      let widgetId: string | null = null;

      const showNotice = (msg: string, isOk: boolean) => {
        const existingNotice = form.querySelector('.mm-form-status');
        existingNotice?.remove();
        const notice = document.createElement('p');
        notice.className = 'mm-form-status';
        notice.setAttribute('role', 'status');
        notice.style.marginTop = '1rem';
        notice.style.padding = '0.85rem 1rem';
        notice.style.borderRadius = '0.5rem';
        notice.style.fontWeight = '500';
        notice.style.background = isOk ? 'rgba(34, 197, 94, 0.14)' : 'rgba(239, 68, 68, 0.14)';
        notice.style.border = isOk ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(239, 68, 68, 0.4)';
        notice.textContent = msg;
        form.appendChild(notice);
      };

      const onBookingDateChange = () => {
        if (!bookingDateInput) return;
        const val = bookingDateInput.value;
        if (!val) {
          bookingDateInput.setCustomValidity('');
          return;
        }
        const check = validateBookingDate(val);
        if (!check.ok) {
          bookingDateInput.setCustomValidity(check.error || 'Selected date is unavailable.');
          showNotice(check.error || 'Selected date is unavailable.', false);
        } else {
          bookingDateInput.setCustomValidity('');
          form.querySelector('.mm-form-status')?.remove();
        }
      };

      if (bookingDateInput) {
        bookingDateInput.min = getNextOpenBookingDate();
        bookingDateInput.addEventListener('change', onBookingDateChange);
      }

      if (turnstileSiteKey) {
        form.querySelectorAll('.mm-turnstile-wrap').forEach((el) => el.remove());
        turnstileWrap = document.createElement('div');
        turnstileWrap.className = 'mm-turnstile-wrap';
        if (submitBtn && submitBtn.parentElement) {
          submitBtn.parentElement.insertBefore(turnstileWrap, submitBtn);
        } else {
          form.appendChild(turnstileWrap);
        }

        const mountContainer = turnstileWrap;
        let turnstileMounted = false;
        let mountObserver: IntersectionObserver | null = null;

        const mountTurnstile = () => {
          if (turnstileMounted || cancelled) return;
          turnstileMounted = true;
          mountObserver?.disconnect();
          void ensureTurnstileLoaded()
            .then(() => {
              if (cancelled || !window.turnstile || !mountContainer.isConnected || widgetId) return;
              widgetId = window.turnstile.render(mountContainer, {
                sitekey: turnstileSiteKey,
                theme: 'auto',
                'error-callback': () => true
              });
            })
            .catch(() => {
              turnstileMounted = false;
            });
        };

        form.addEventListener('focusin', mountTurnstile, { once: true });
        form.addEventListener('pointerdown', mountTurnstile, { once: true, passive: true });
        if ('IntersectionObserver' in window) {
          mountObserver = new IntersectionObserver(
            (entries) => {
              if (entries.some((entry) => entry.isIntersecting)) {
                mountTurnstile();
              }
            },
            { rootMargin: '250px' }
          );
          mountObserver.observe(form);
          cleanups.push(() => mountObserver?.disconnect());
        } else {
          const tId = globalThis.setTimeout(mountTurnstile, 1200);
          cleanups.push(() => globalThis.clearTimeout(tId));
        }
      }

      const onSubmit = async (e: SubmitEvent) => {
        e.preventDefault();
        if (bookingDateInput && bookingDateInput.value) {
          const dateCheck = validateBookingDate(bookingDateInput.value);
          if (!dateCheck.ok) {
            bookingDateInput.setCustomValidity(dateCheck.error || 'Selected date is unavailable.');
            showNotice(dateCheck.error || 'Selected date is unavailable.', false);
            bookingDateInput.reportValidity();
            return;
          }
        }
        const fd = new FormData(form);
        const turnstileToken = String(fd.get('cf-turnstile-response') || '').trim();

        if (turnstileSiteKey && !turnstileToken) {
          showNotice('Please complete the "Verify you are human" check before submitting.', false);
          return;
        }

        const originalText = submitBtn?.textContent || '';
        if (submitBtn) {
          submitBtn.disabled = true;
          if (submitBtn.tagName === 'BUTTON') submitBtn.textContent = 'Sending...';
        }

        form.querySelector('.mm-form-status')?.remove();

        try {
          const payload: Record<string, string> = {
            pagePath: pathname,
            turnstileToken
          };
          fd.forEach((value, key) => {
            if (key === 'cf-turnstile-response') return;
            payload[key] = typeof value === 'string' ? value : value.name;
          });
          const res = await fetch('/api/submit/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (res.ok && data.ok) {
            showNotice(data.message || 'Thank you! Your enquiry has been received.', true);
            form.reset();
          } else {
            showNotice(data.error || 'Something went wrong. Please call 0477610101.', false);
          }
        } catch {
          showNotice('Unable to send right now. Please call 0477610101 or email info@meatmechanics.com.au.', false);
        } finally {
          if (widgetId && window.turnstile) {
            window.turnstile.reset(widgetId);
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            if (submitBtn.tagName === 'BUTTON') submitBtn.textContent = originalText;
          }
        }
      };
      form.addEventListener('submit', onSubmit);
      return {
        form,
        onSubmit,
        cleanupExtra: () => {
          bookingDateInput?.removeEventListener('change', onBookingDateChange);
          if (widgetId && window.turnstile) {
            window.turnstile.remove(widgetId);
          }
          turnstileWrap?.remove();
        }
      };
    });
    cleanups.push(() =>
      formHandlers.forEach(({ form, onSubmit, cleanupExtra }) => {
        form.removeEventListener('submit', onSubmit);
        cleanupExtra();
      })
    );

    // 10. Intercept internal <a> clicks inside <main> for SPA navigation
    const onMainClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement | null)?.closest('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      const target = anchor.getAttribute('target');
      if (!href || target === '_blank' || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      if (href.startsWith('http://') || href.startsWith('https://')) {
        try {
          const u = new URL(href);
          if (u.origin !== window.location.origin) return;
          e.preventDefault();
          const dest = u.pathname + u.search + u.hash;
          router.push(dest, { scroll: false });
          if (!u.hash) {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
          }
        } catch {
          return;
        }
        return;
      }
      if (href.startsWith('/')) {
        e.preventDefault();
        router.push(href, { scroll: false });
        if (!href.includes('#')) {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
        }
      }
    };
    mainEl?.addEventListener('click', onMainClick);
    cleanups.push(() => mainEl?.removeEventListener('click', onMainClick));

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
    };
  }, [pathname, router, turnstileSiteKey]);

  return null;
}
