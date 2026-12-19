'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Experience } from '@/lib/site-data';

interface SiteHeaderProps {
  experience: Exclude<Experience, 'landing'>;
  activePath: string;
}

const RESTAURANT_NAV = [
  { label: 'Home', href: '/restaurant/' },
  { label: 'About Us', href: '/about/' },
  { label: 'Our Menu', href: '/our-menu/' },
  { label: 'Blog', href: '/blog/' },
  { label: 'Offers', href: '/offers/' },
  { label: 'Book A Table', href: '/book-a-table/' },
  { label: 'Order Online', href: 'https://bopple.app/meat-mechanics/menu', external: true },
  { label: 'Contact Us', href: '/contact-us/' }
];

const CATERING_DROPDOWN = [
  { label: 'Mexican Menu', href: '/mexican-menu/' },
  { label: 'Greek Menu', href: '/greek-menu/' },
  { label: 'American Menu', href: '/american-menu/' },
  { label: 'Deli Lunch', href: '/deli-lunch/' },
  { label: 'Cocktail Canape', href: '/cocktail-canape/' }
];

export function SiteHeader({ experience, activePath }: SiteHeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const syncScroll = () => setIsScrolled(window.scrollY > 12);
    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
    return () => window.removeEventListener('scroll', syncScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
    document.body.classList.remove('menu-is-open');
  }, [activePath]);

  useEffect(() => {
    document.body.classList.toggle('menu-is-open', mobileOpen);
    return () => {
      document.body.classList.remove('menu-is-open');
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setDropdownOpen(false);
      }
    };
    const onClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && !target.closest('.site-navigation__item--dropdown')) {
        setDropdownOpen(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth > 832) {
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onClickOutside);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onClickOutside);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const isCatering = experience === 'catering';
  const isDropdownActive = CATERING_DROPDOWN.some((item) => item.href === activePath) || activePath === '/catering/';

  return (
    <header
      ref={headerRef}
      className={`site-header${isScrolled ? ' is-scrolled' : ''}`}
      data-site-header=""
    >
      <div className="site-header__brand">
        <div className="site-header__brand-rule" aria-hidden="true" />
        <Link className="site-header__logo-link" href="/" aria-label="Meat Mechanics home">
          <picture>
            <source
              type="image/webp"
              srcSet="/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935-480w.webp 480w, /assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935-800w.webp 800w"
              sizes="(max-width: 832px) 48vw, 216px"
            />
            <img
              className="site-header__logo"
              src="/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935.png"
              alt="Meat Mechanics"
              width={1980}
              height={935}
              decoding="async"
            />
          </picture>
        </Link>
        <p className="site-header__brand-note" aria-hidden="true">
          <span className="site-header__section-dot" />
          {isCatering ? 'Catering · Events' : 'Restaurant'}
        </p>
      </div>

      <div className="site-header__navigation">
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="site-navigation"
          data-menu-toggle=""
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <span className="menu-toggle__label">Menu</span>
          <span className="menu-toggle__icon" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>

        <nav
          className={`site-navigation${mobileOpen ? ' is-open' : ''}`}
          id="site-navigation"
          aria-label={isCatering ? 'Catering navigation' : 'Restaurant navigation'}
          data-mobile-navigation=""
        >
          <ul className="site-navigation__list">
            {isCatering ? (
              <>
                <li className="site-navigation__item">
                  <Link
                    className={`site-navigation__link${activePath === '/food-truck/' ? ' is-active' : ''}`}
                    href="/food-truck/"
                    aria-current={activePath === '/food-truck/' ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                  >
                    Home
                  </Link>
                </li>
                <li className="site-navigation__item">
                  <Link
                    className={`site-navigation__link${activePath === '/about-catering/' ? ' is-active' : ''}`}
                    href="/about-catering/"
                    aria-current={activePath === '/about-catering/' ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                  >
                    About Us
                  </Link>
                </li>
                <li className="site-navigation__item site-navigation__item--dropdown">
                  <button
                    className={`site-navigation__dropdown-toggle${isDropdownActive ? ' is-active' : ''}`}
                    type="button"
                    aria-expanded={dropdownOpen}
                    aria-controls="catering-menu"
                    aria-haspopup="true"
                    data-dropdown-toggle=""
                    onClick={() => setDropdownOpen((prev) => !prev)}
                  >
                    Catering
                    <span className="site-navigation__dropdown-icon" aria-hidden="true">+</span>
                  </button>
                  <ul
                    className={`site-navigation__dropdown${dropdownOpen ? ' is-open' : ''}`}
                    id="catering-menu"
                    data-dropdown-menu=""
                  >
                    {CATERING_DROPDOWN.map((sub) => (
                      <li key={sub.href}>
                        <Link
                          className={`site-navigation__dropdown-link${activePath === sub.href ? ' is-active' : ''}`}
                          href={sub.href}
                          aria-current={activePath === sub.href ? 'page' : undefined}
                          onClick={() => {
                            setDropdownOpen(false);
                            setMobileOpen(false);
                          }}
                        >
                          {sub.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
                <li className="site-navigation__item">
                  <Link
                    className={`site-navigation__link${activePath === '/contact/' ? ' is-active' : ''}`}
                    href="/contact/"
                    aria-current={activePath === '/contact/' ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                  >
                    Contact Us
                  </Link>
                </li>
              </>
            ) : (
              RESTAURANT_NAV.map((item) => {
                const isActive = !item.external && activePath === item.href;
                return (
                  <li key={item.href} className="site-navigation__item">
                    {item.external ? (
                      <a
                        className="site-navigation__link"
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setMobileOpen(false)}
                      >
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        className={`site-navigation__link${isActive ? ' is-active' : ''}`}
                        href={item.href}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => setMobileOpen(false)}
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}
