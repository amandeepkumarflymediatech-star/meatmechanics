document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('[data-site-header]');
    const menuToggle = document.querySelector('[data-menu-toggle]');
    const navigation = document.querySelector('[data-mobile-navigation]');

    if (header) {
        const syncScrolledState = () => {
            header.classList.toggle('is-scrolled', window.scrollY > 12);
        };

        syncScrolledState();
        window.addEventListener('scroll', syncScrolledState, { passive: true });
    }

    const closeMenu = () => {
        if (menuToggle && navigation) {
            menuToggle.setAttribute('aria-expanded', 'false');
            navigation.classList.remove('is-open');
        }
        document.body.classList.remove('menu-is-open');
    };

    if (menuToggle && navigation) {
        menuToggle.addEventListener('click', () => {
            const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
            menuToggle.setAttribute('aria-expanded', String(!isOpen));
            navigation.classList.toggle('is-open', !isOpen);
            document.body.classList.toggle('menu-is-open', !isOpen);
        });

        navigation.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', closeMenu);
        });
    }

    if (navigation) {
        navigation.querySelectorAll('[data-dropdown-toggle]').forEach((dropdownToggle) => {
            const dropdownMenu = document.getElementById(dropdownToggle.getAttribute('aria-controls'));

            if (!dropdownMenu) {
                return;
            }

            dropdownToggle.addEventListener('click', () => {
                const isOpen = dropdownToggle.getAttribute('aria-expanded') === 'true';
                dropdownToggle.setAttribute('aria-expanded', String(!isOpen));
                dropdownMenu.classList.toggle('is-open', !isOpen);
            });

            dropdownToggle.addEventListener('keydown', (event) => {
                if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    dropdownToggle.setAttribute('aria-expanded', 'true');
                    dropdownMenu.classList.add('is-open');
                    dropdownMenu.querySelector('a')?.focus();
                }
            });

            dropdownMenu.addEventListener('keydown', (event) => {
                const links = [...dropdownMenu.querySelectorAll('a')];
                const currentIndex = links.indexOf(document.activeElement);

                if (event.key === 'Escape') {
                    dropdownToggle.setAttribute('aria-expanded', 'false');
                    dropdownMenu.classList.remove('is-open');
                    dropdownToggle.focus();
                }

                if (event.key === 'ArrowDown' && currentIndex < links.length - 1) {
                    event.preventDefault();
                    links[currentIndex + 1].focus();
                }

                if (event.key === 'ArrowUp' && currentIndex > 0) {
                    event.preventDefault();
                    links[currentIndex - 1].focus();
                }
            });
        });
    }

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeMenu();
            document.body.classList.remove('menu-is-open');
            document.querySelectorAll('[data-dropdown-toggle]').forEach((toggle) => {
                toggle.setAttribute('aria-expanded', 'false');
            });
            document.querySelectorAll('[data-dropdown-menu]').forEach((menu) => {
                menu.classList.remove('is-open');
            });
            menuToggle?.focus();
        }
    });

    document.addEventListener('click', (event) => {
        if (!event.target.closest('.site-navigation__item--dropdown')) {
            document.querySelectorAll('[data-dropdown-toggle]').forEach((toggle) => {
                toggle.setAttribute('aria-expanded', 'false');
            });
            document.querySelectorAll('[data-dropdown-menu]').forEach((menu) => {
                menu.classList.remove('is-open');
            });
        }
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 832) {
            closeMenu();
            document.body.classList.remove('menu-is-open');
        }
    });
});
