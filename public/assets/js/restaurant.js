document.addEventListener('DOMContentLoaded', () => {
    const slider = document.querySelector('[data-restaurant-slider]');
    const revealItems = document.querySelectorAll('[data-reveal]');

    if (slider) {
        const track = slider.querySelector('[data-slider-track]');
        const slides = [...slider.querySelectorAll('[data-slider-slide]')];
        const dots = [...slider.querySelectorAll('[data-slider-dot]')];
        const previous = slider.querySelector('[data-slider-prev]');
        const next = slider.querySelector('[data-slider-next]');
        const content = slider.querySelector('[data-slider-content]');
        let currentIndex = 0;
        let autoplayId;
        let touchStartX = 0;
        let touchEndX = 0;

        const showSlide = (index) => {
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
                window.requestAnimationFrame(() => {
                    content.classList.add('is-changing');
                });
            }
        };

        const stopAutoplay = () => {
            window.clearInterval(autoplayId);
        };

        const startAutoplay = () => {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                return;
            }
            stopAutoplay();
            autoplayId = window.setInterval(() => showSlide(currentIndex + 1), 6500);
        };

        previous?.addEventListener('click', () => {
            showSlide(currentIndex - 1);
            startAutoplay();
        });

        next?.addEventListener('click', () => {
            showSlide(currentIndex + 1);
            startAutoplay();
        });

        dots.forEach((dot) => {
            dot.addEventListener('click', () => {
                showSlide(Number(dot.dataset.sliderDot));
                startAutoplay();
            });
        });

        slider.addEventListener('mouseenter', stopAutoplay);
        slider.addEventListener('mouseleave', startAutoplay);
        slider.addEventListener('focusin', stopAutoplay);
        slider.addEventListener('focusout', (event) => {
            if (!slider.contains(event.relatedTarget)) {
                startAutoplay();
            }
        });

        slider.addEventListener('touchstart', (event) => {
            touchStartX = event.changedTouches[0].screenX;
            stopAutoplay();
        }, { passive: true });

        slider.addEventListener('touchend', (event) => {
            touchEndX = event.changedTouches[0].screenX;
            if (touchStartX - touchEndX > 45) {
                showSlide(currentIndex + 1);
            } else if (touchEndX - touchStartX > 45) {
                showSlide(currentIndex - 1);
            }
            startAutoplay();
        }, { passive: true });

        showSlide(0);
        startAutoplay();
    }

    const carousel = document.querySelector('[data-restaurant-carousel]');

    if (carousel) {
        const track = carousel.querySelector('[data-carousel-track]');
        const slides = [...carousel.querySelectorAll('[data-carousel-slide]')];
        const dots = [...carousel.querySelectorAll('[data-carousel-dot]')];
        const previous = carousel.querySelector('[data-carousel-prev]');
        const next = carousel.querySelector('[data-carousel-next]');
        let currentIndex = 0;
        let autoplayId;
        let touchStartX = 0;
        let touchEndX = 0;

        const getSlidesPerView = () => window.matchMedia('(max-width: 38rem)').matches ? 1 : 3;
        const getPageCount = () => Math.ceil(slides.length / getSlidesPerView());

        const showSlide = (index) => {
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

        const stopAutoplay = () => {
            window.clearInterval(autoplayId);
        };

        const startAutoplay = () => {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                return;
            }
            stopAutoplay();
            autoplayId = window.setInterval(() => showSlide(currentIndex + 1), 5000);
        };

        previous?.addEventListener('click', () => {
            showSlide(currentIndex - getSlidesPerView());
            startAutoplay();
        });

        next?.addEventListener('click', () => {
            showSlide(currentIndex + getSlidesPerView());
            startAutoplay();
        });

        dots.forEach((dot) => {
            dot.addEventListener('click', () => {
                showSlide(Number(dot.dataset.carouselDot) * getSlidesPerView());
                startAutoplay();
            });
        });

        carousel.addEventListener('mouseenter', stopAutoplay);
        carousel.addEventListener('mouseleave', startAutoplay);
        carousel.addEventListener('focusin', stopAutoplay);
        carousel.addEventListener('focusout', (event) => {
            if (!carousel.contains(event.relatedTarget)) {
                startAutoplay();
            }
        });

        carousel.addEventListener('touchstart', (event) => {
            touchStartX = event.changedTouches[0].screenX;
            stopAutoplay();
        }, { passive: true });

        carousel.addEventListener('touchend', (event) => {
            touchEndX = event.changedTouches[0].screenX;
            if (touchStartX - touchEndX > 45) {
                showSlide(currentIndex + 1);
            } else if (touchEndX - touchStartX > 45) {
                showSlide(currentIndex - 1);
            }
            startAutoplay();
        }, { passive: true });

        window.addEventListener('resize', () => showSlide(currentIndex));
        showSlide(0);
        startAutoplay();
    }

    const reveal = () => {
        if (!('IntersectionObserver' in window)) {
            revealItems.forEach((item) => item.classList.add('is-visible'));
            return;
        }

        const observer = new IntersectionObserver((entries, currentObserver) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    currentObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });

        revealItems.forEach((item) => observer.observe(item));
    };

    reveal();

    document.querySelectorAll('[data-faq-toggle]').forEach((toggle) => {
        toggle.addEventListener('click', () => {
            const answer = document.getElementById(toggle.getAttribute('aria-controls'));
            const isExpanded = toggle.getAttribute('aria-expanded') === 'true';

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
                    answer.classList.add('is-open');
                    answer.setAttribute('aria-hidden', 'false');
                    window.requestAnimationFrame(() => {
                        answer.style.maxHeight = `${answer.scrollHeight}px`;
                    });
                }
            }
        });
    });
});