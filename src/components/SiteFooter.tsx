import Link from 'next/link';
import type { Experience } from '@/lib/site-data';

interface SiteFooterProps {
  experience: Exclude<Experience, 'landing'>;
}

const OPENING_HOURS = [
  { day: 'Monday', hours: 'Closed' },
  { day: 'Tuesday', hours: 'Closed' },
  { day: 'Wednesday', hours: '5:00 PM to 9:00 PM' },
  { day: 'Thursday', hours: '5:00 PM to 9:00 PM' },
  { day: 'Friday', hours: '5:00 PM to 9:00 PM' },
  { day: 'Saturday', hours: '5:00 PM to 9:00 PM' },
  { day: 'Sunday', hours: '5:00 PM to 9:00 PM' }
];

interface FooterLink {
  label: string;
  href: string;
  external?: boolean;
}

const RESTAURANT_FOOTER_LINKS: FooterLink[] = [
  { label: 'Home', href: '/restaurant/' },
  { label: 'About Us', href: '/about/' },
  { label: 'Our Menu', href: '/our-menu/' },
  { label: 'Blog', href: '/blog/' },
  { label: 'Offers', href: '/offers/' },
  { label: 'Book A Table', href: '/book-a-table/' },
  { label: 'Order Online', href: 'https://bopple.app/meat-mechanics/menu', external: true },
  { label: 'Contact Us', href: '/contact-us/' }
];

const CATERING_FOOTER_LINKS: FooterLink[] = [
  { label: 'Home', href: '/food-truck/' },
  { label: 'About Us', href: '/about-catering/' },
  { label: 'Catering', href: '/catering/' },
  { label: 'Mexican Menu', href: '/mexican-menu/' },
  { label: 'Greek Menu', href: '/greek-menu/' },
  { label: 'American Menu', href: '/american-menu/' },
  { label: 'Deli Lunch', href: '/deli-lunch/' },
  { label: 'Cocktail Canape', href: '/cocktail-canape/' },
  { label: 'Contact Us', href: '/contact/' }
];

export function SiteFooter({ experience }: SiteFooterProps) {
  const isCatering = experience === 'catering';
  const navLinks = isCatering ? CATERING_FOOTER_LINKS : RESTAURANT_FOOTER_LINKS;

  return (
    <>
      <a
        href="https://wa.me/61477610101"
        className="whatsapp-float"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
      >
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path
            fill="currentColor"
            d="M16.04 2.67A13.25 13.25 0 0 0 4.67 22.74L2.8 29.33l6.75-1.77a13.3 13.3 0 0 0 6.48 1.68h.01c7.33 0 13.29-5.96 13.3-13.29a13.2 13.2 0 0 0-3.9-9.4 13.2 13.2 0 0 0-9.4-3.88Zm0 24.34a11.1 11.1 0 0 1-5.65-1.54l-.4-.24-4.01 1.05 1.07-3.91-.26-.41a11.03 11.03 0 1 1 9.25 5.05Zm6.06-8.27c-.33-.17-1.95-.96-2.25-1.07-.3-.11-.52-.17-.74.17-.22.33-.85 1.07-1.04 1.29-.19.22-.39.25-.72.08-.33-.17-1.4-.52-2.67-1.65-.99-.88-1.66-1.96-1.85-2.29-.19-.33-.02-.51.14-.67.15-.15.33-.39.5-.58.16-.2.22-.33.33-.55.11-.22.06-.42-.03-.58-.08-.17-.74-1.79-1.02-2.45-.27-.64-.54-.55-.74-.56h-.63c-.22 0-.58.08-.88.41-.3.33-1.15 1.13-1.15 2.75s1.18 3.19 1.35 3.41c.16.22 2.32 3.54 5.62 4.96.79.34 1.4.54 1.87.69.79.25 1.5.22 2.07.13.63-.09 1.95-.8 2.23-1.57.27-.77.27-1.43.19-1.57-.08-.14-.3-.22-.63-.38Z"
          />
        </svg>
      </a>
      <footer
        id="site-footer"
        className={`site-footer ${isCatering ? 'site-footer--catering' : 'site-footer--restaurant'}`}
      >
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <p className="site-footer__kicker">Meat Mechanics</p>
          <Link
            href={isCatering ? '/food-truck/' : '/restaurant/'}
            aria-label={isCatering ? 'Meat Mechanics Catering home' : 'Meat Mechanics Restaurant home'}
          >
            <picture>
              <source
                type="image/webp"
                srcSet="/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935-480w.webp 480w, /assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935-800w.webp 800w"
                sizes="192px"
              />
              <img
                className="site-footer__logo"
                src="/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935.png"
                alt="Meat Mechanics"
                width={1980}
                height={935}
                loading="lazy"
                decoding="async"
              />
            </picture>
          </Link>
          <p className="site-footer__tagline">Good tastes good.</p>
          <p className="site-footer__intro">
            {isCatering
              ? 'Food truck moments and generous catering for every kind of gathering.'
              : 'Smoky BBQ, gourmet burgers and good times in Altona.'}
          </p>
          <div className="site-footer__map-card">
            <iframe
              className="site-footer__map-frame"
              title="Meat Mechanics Google Map"
              src={
                isCatering
                  ? 'https://www.google.com/maps?q=Food+Truck+Caterer+Melbourne+%7C+Meat+Mechanics&output=embed'
                  : 'https://www.google.com/maps?q=Meat+Mechanics,+Altona+VIC+3018&output=embed'
              }
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <a
              className="site-footer__map-link"
              href="https://share.google/Vkz60Lyhi04ymA7lu"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Location &amp; Reviews <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        <div className="site-footer__column">
          <h2 className="site-footer__heading">{isCatering ? 'Catering' : 'Restaurant'}</h2>
          <ul className="site-footer__links">
            {navLinks.map((item) => (
              <li key={item.href}>
                {item.external ? (
                  <a href={item.href} target="_blank" rel="noopener noreferrer">
                    {item.label}
                  </a>
                ) : (
                  <Link href={item.href}>{item.label}</Link>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="site-footer__column site-footer__hours">
          <h2 className="site-footer__heading">Opening Hours</h2>
          <ul className="site-footer__links">
            {OPENING_HOURS.map((row) => (
              <li key={row.day}>
                <span className="site-footer__hours-day">{row.day}</span>
                <span className="site-footer__hours-value">{row.hours}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="site-footer__column site-footer__contact">
          <h2 className="site-footer__heading">Stay Connected</h2>
          <ul className="site-footer__links">
            <li>
              <a href="tel:0477610101">0477610101</a>
            </li>
            <li>
              <a href="mailto:info@meatmechanics.com.au">info@meatmechanics.com.au</a>
            </li>
            <li>
              <a
                href="https://share.google/Vkz60Lyhi04ymA7lu"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Location &amp; Reviews ↗
              </a>
            </li>
          </ul>
          <div className="site-footer__socials" aria-label="Social media">
            <a href="http://facebook.com/meatmechanics/" target="_blank" rel="noopener noreferrer">
              Facebook
            </a>
            <a href="https://www.instagram.com/meatmechanicsau/" target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
            <a
              href="https://www.youtube.com/channel/UC63PUy5SlHqYlkKlwyL2SYA/videos"
              target="_blank"
              rel="noopener noreferrer"
            >
              Youtube
            </a>
          </div>
        </div>
      </div>

      <div className="site-footer__bottom">
        <p>© 2026 Meat Mechanics. All rights reserved.</p>
        <p className="site-footer__credit">
          Designed and Developed By{' '}
          <a href="https://flymediatech.com/" target="_blank" rel="noopener noreferrer">
            Flymedia Technology
          </a>
        </p>
      </div>
    </footer>
    </>
  );
}
