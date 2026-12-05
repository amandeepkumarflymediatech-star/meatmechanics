document.addEventListener('DOMContentLoaded', () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealItems = document.querySelectorAll('.reveal-on-scroll');

    if (reduceMotion) {
        revealItems.forEach((item) => item.classList.add('is-visible'));
    } else if ('IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const delay = entry.target.dataset.revealDelay;
                    if (delay) {
                        entry.target.style.setProperty('--reveal-delay', `${delay}ms`);
                    }
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });

        revealItems.forEach((item, index) => {
            if (!item.dataset.revealDelay && item.closest('.food-gallery, .menu-grid, .catered-gallery')) {
                item.dataset.revealDelay = String((index % 5) * 70);
            }
            revealObserver.observe(item);
        });
    } else {
        revealItems.forEach((item) => item.classList.add('is-visible'));
    }

    const counters = document.querySelectorAll('[data-count-to]');
    const animateCounter = (counter) => {
        const target = Number(counter.dataset.countTo);
        if (reduceMotion) {
            counter.textContent = String(target);
            return;
        }

        const duration = 850;
        const start = performance.now();
        counter.textContent = '0';
        const tick = (now) => {
            const progress = Math.min((now - start) / duration, 1);
            counter.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
            if (progress < 1) {
                window.requestAnimationFrame(tick);
            }
        };
        window.requestAnimationFrame(tick);
    };

    if ('IntersectionObserver' in window && counters.length) {
        const counterObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.6 });
        counters.forEach((counter) => counterObserver.observe(counter));
    }

    document.querySelectorAll('[data-faq-toggle]').forEach((toggle) => {
        toggle.addEventListener('click', () => {
            const answer = document.getElementById(toggle.getAttribute('aria-controls'));
            const isOpen = toggle.getAttribute('aria-expanded') === 'true';

            document.querySelectorAll('[data-faq-toggle]').forEach((otherToggle) => {
                const otherAnswer = document.getElementById(otherToggle.getAttribute('aria-controls'));
                otherToggle.setAttribute('aria-expanded', 'false');
                if (otherAnswer) {
                    otherAnswer.style.maxHeight = '0px';
                    otherAnswer.hidden = true;
                }
            });

            toggle.setAttribute('aria-expanded', String(!isOpen));
            if (answer) {
                answer.hidden = isOpen;
                if (!isOpen) {
                    answer.style.maxHeight = `${answer.scrollHeight}px`;
                }
            }
        });
    });

    const carousel = document.querySelector('[data-carousel]');
    if (carousel) {
        const track = carousel.querySelector('[data-carousel-track]');
        const slides = [...carousel.querySelectorAll('[data-carousel-slide]')];
        const dots = [...carousel.querySelectorAll('[data-carousel-dot]')];
        const previousButton = carousel.querySelector('[data-carousel-prev]');
        const nextButton = carousel.querySelector('[data-carousel-next]');
        const getVisibleSlides = () => {
            if (window.innerWidth <= 544) {
                return 1;
            }
            if (window.innerWidth <= 832) {
                return 2;
            }
            return 3;
        };
        let visibleSlides = getVisibleSlides();
        let currentIndex = 0;
        let autoAdvance;

        const updateCarousel = (nextIndex) => {
            const maxIndex = Math.max(0, slides.length - visibleSlides);
            currentIndex = Math.max(0, Math.min(nextIndex, maxIndex));
            track.style.transform = `translate3d(-${currentIndex * (100 / visibleSlides)}%, 0, 0)`;

            slides.forEach((slide, index) => {
                const isVisible = index >= currentIndex && index < currentIndex + visibleSlides;
                slide.setAttribute('aria-hidden', String(!isVisible));
            });

            dots.forEach((dot, index) => {
                const isActive = index === currentIndex;
                dot.classList.toggle('is-active', isActive);
                dot.setAttribute('aria-current', String(isActive));
                dot.hidden = index > maxIndex;
            });
        };

        const moveCarousel = (direction) => {
            const maxIndex = Math.max(0, slides.length - visibleSlides);
            const nextIndex = currentIndex + direction;
            updateCarousel(nextIndex > maxIndex ? 0 : nextIndex < 0 ? maxIndex : nextIndex);
        };

        const stopAutoAdvance = () => {
            window.clearInterval(autoAdvance);
        };

        const startAutoAdvance = () => {
            stopAutoAdvance();
            if (!reduceMotion) {
                autoAdvance = window.setInterval(() => updateCarousel(currentIndex + 1), 5500);
            }
        };

        previousButton?.addEventListener('click', () => {
            moveCarousel(-1);
            startAutoAdvance();
        });

        nextButton?.addEventListener('click', () => {
            moveCarousel(1);
            startAutoAdvance();
        });

        dots.forEach((dot) => {
            dot.addEventListener('click', () => {
                updateCarousel(Number(dot.dataset.carouselDot));
                startAutoAdvance();
            });
        });

        carousel.addEventListener('mouseenter', stopAutoAdvance);
        carousel.addEventListener('mouseleave', startAutoAdvance);
        carousel.addEventListener('focusin', stopAutoAdvance);
        carousel.addEventListener('focusout', (event) => {
            if (!carousel.contains(event.relatedTarget)) {
                startAutoAdvance();
            }
        });
        carousel.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                moveCarousel(-1);
                startAutoAdvance();
            }
            if (event.key === 'ArrowRight') {
                event.preventDefault();
                moveCarousel(1);
                startAutoAdvance();
            }
        });

        window.addEventListener('resize', () => {
            const nextVisibleSlides = getVisibleSlides();
            if (nextVisibleSlides !== visibleSlides) {
                visibleSlides = nextVisibleSlides;
                updateCarousel(currentIndex);
            }
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopAutoAdvance();
            } else {
                startAutoAdvance();
            }
        });

        updateCarousel(0);
        startAutoAdvance();
    }

    const menuCarousel = document.querySelector('[data-menu-carousel]');
    if (menuCarousel) {
        const track = menuCarousel.querySelector('[data-menu-carousel-track]');
        const slides = [...menuCarousel.querySelectorAll('[data-menu-carousel-slide]')];
        const dots = [...menuCarousel.querySelectorAll('[data-menu-carousel-dot]')];
        const previousButton = menuCarousel.querySelector('[data-menu-carousel-prev]');
        const nextButton = menuCarousel.querySelector('[data-menu-carousel-next]');
        const getVisibleSlides = () => {
            if (window.innerWidth <= 544) {
                return 1;
            }
            if (window.innerWidth <= 768) {
                return 2;
            }
            if (window.innerWidth <= 1024) {
                return 3;
            }
            return 4;
        };
        let visibleSlides = getVisibleSlides();
        let currentIndex = 0;
        let autoAdvance;

        const updateMenuCarousel = (nextIndex) => {
            const maxIndex = Math.max(0, slides.length - visibleSlides);
            currentIndex = Math.max(0, Math.min(nextIndex, maxIndex));
            const slideWidth = slides[0]?.getBoundingClientRect().width || 0;
            const gap = Number.parseFloat(window.getComputedStyle(track).columnGap || window.getComputedStyle(track).gap) || 0;
            track.style.transform = `translate3d(-${currentIndex * (slideWidth + gap)}px, 0, 0)`;

            slides.forEach((slide, index) => {
                const isVisible = index >= currentIndex && index < currentIndex + visibleSlides;
                slide.setAttribute('aria-hidden', String(!isVisible));
                slide.inert = !isVisible;
            });

            dots.forEach((dot, index) => {
                const isActive = index === currentIndex;
                dot.classList.toggle('is-active', isActive);
                dot.setAttribute('aria-current', String(isActive));
                dot.hidden = index > maxIndex;
            });
        };

        const moveMenuCarousel = (direction) => {
            const maxIndex = Math.max(0, slides.length - visibleSlides);
            const nextIndex = currentIndex + direction;
            updateMenuCarousel(nextIndex > maxIndex ? 0 : nextIndex < 0 ? maxIndex : nextIndex);
        };

        const stopMenuAutoAdvance = () => {
            window.clearInterval(autoAdvance);
        };

        const startMenuAutoAdvance = () => {
            stopMenuAutoAdvance();
            if (!reduceMotion) {
                autoAdvance = window.setInterval(() => moveMenuCarousel(1), 6000);
            }
        };

        previousButton?.addEventListener('click', () => {
            moveMenuCarousel(-1);
            startMenuAutoAdvance();
        });

        nextButton?.addEventListener('click', () => {
            moveMenuCarousel(1);
            startMenuAutoAdvance();
        });

        dots.forEach((dot) => {
            dot.addEventListener('click', () => {
                updateMenuCarousel(Number(dot.dataset.menuCarouselDot));
                startMenuAutoAdvance();
            });
        });

        menuCarousel.addEventListener('mouseenter', stopMenuAutoAdvance);
        menuCarousel.addEventListener('mouseleave', startMenuAutoAdvance);
        menuCarousel.addEventListener('focusin', stopMenuAutoAdvance);
        menuCarousel.addEventListener('focusout', (event) => {
            if (!menuCarousel.contains(event.relatedTarget)) {
                startMenuAutoAdvance();
            }
        });
        menuCarousel.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                moveMenuCarousel(-1);
                startMenuAutoAdvance();
            }
            if (event.key === 'ArrowRight') {
                event.preventDefault();
                moveMenuCarousel(1);
                startMenuAutoAdvance();
            }
        });

        window.addEventListener('resize', () => {
            const nextVisibleSlides = getVisibleSlides();
            if (nextVisibleSlides !== visibleSlides) {
                visibleSlides = nextVisibleSlides;
                updateMenuCarousel(currentIndex);
            }
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopMenuAutoAdvance();
            } else {
                startMenuAutoAdvance();
            }
        });

        updateMenuCarousel(0);
        startMenuAutoAdvance();
    }

    const menuLightbox = document.querySelector('[data-menu-lightbox]');
    if (menuLightbox) {
        const lightboxImage = menuLightbox.querySelector('[data-menu-lightbox-image]');
        const lightboxCaption = menuLightbox.querySelector('[data-menu-lightbox-caption]');
        const closeButton = menuLightbox.querySelector('.menu-lightbox__close');
        let lastFocusedElement;

        const closeMenuLightbox = () => {
            menuLightbox.hidden = true;
            document.body.classList.remove('menu-lightbox-open');
            if (lastFocusedElement) {
                lastFocusedElement.focus();
            }
        };

        document.querySelectorAll('[data-menu-lightbox-trigger]').forEach((trigger) => {
            trigger.addEventListener('click', () => {
                lastFocusedElement = trigger;
                lightboxImage.src = trigger.dataset.menuLightboxSrc;
                lightboxImage.alt = trigger.dataset.menuLightboxAlt;
                lightboxCaption.textContent = trigger.dataset.menuLightboxAlt;
                menuLightbox.hidden = false;
                document.body.classList.add('menu-lightbox-open');
                closeButton?.focus();
            });
        });

        menuLightbox.querySelectorAll('[data-menu-lightbox-close]').forEach((closeTarget) => {
            closeTarget.addEventListener('click', closeMenuLightbox);
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !menuLightbox.hidden) {
                closeMenuLightbox();
            }
        });
    }
});