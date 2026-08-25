import { useState, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { Menu } from 'lucide-react';
import { getGeneralEnquiryMessage, getWhatsAppUrl } from '@/lib/whatsapp';
import { isHomeRoute } from '@/lib/routes';
import { motion } from 'framer-motion';
import logo from '@/assets/generated_images/logo1.png';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

const NAV_ITEMS = [
  { label: 'About Us', href: '/#about-us' },
  { label: 'Collections', href: '/#collections' },
  { label: 'Why Junaid Textiles', href: '/#why-junaid-textiles' },
  { label: 'Visit Us', href: '/#visit-us' },
  { label: 'Custom Orders', href: '/custom-orders' },
] as const;

export function Navbar() {
  const [location] = useLocation();
  const isHome = isHomeRoute(location);
  const [heroMode, setHeroMode] = useState(isHome);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!isHome) {
      setHeroMode(false);
      return;
    }

    const handleScroll = () => {
      setHeroMode(window.scrollY <= 50);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isHome]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  const useHeroStyle = isHome && heroMode;

  const linkClass = (mobile = false) =>
    mobile
      ? 'text-sm tracking-widest uppercase text-foreground/90 hover:text-gold transition-colors py-2 min-h-[44px] flex items-center'
      : `text-sm tracking-widest uppercase transition-colors duration-300 hover:text-gold ${
          useHeroStyle ? 'text-white/90' : 'text-foreground/80'
        }`;

  return (
    <motion.header
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
        useHeroStyle
          ? 'bg-transparent py-6'
          : 'bg-background/95 backdrop-blur-sm border-b border-border/50 py-3 sm:py-4'
      }`}
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="container mx-auto px-4 sm:px-6 md:px-12 flex items-center justify-between gap-3">
        <Link href="/" className="group flex items-center gap-2 sm:gap-3 min-w-0">
          <img
            src={logo}
            alt="Junaid Textiles logo"
            className="h-9 w-9 sm:h-11 sm:w-11 rounded-full object-cover md:h-12 md:w-12 shrink-0"
          />
          <h1
            className={`font-serif text-base sm:text-2xl md:text-3xl tracking-[0.08em] sm:tracking-[0.1em] uppercase truncate transition-colors duration-300 ${
              useHeroStyle ? 'text-white' : 'text-foreground'
            }`}
          >
            Junaid Textiles
          </h1>
        </Link>

        <nav className="hidden lg:flex items-center gap-10">
          {NAV_ITEMS.map((item) => (
            <a key={item.label} href={item.href} className={linkClass()}>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:block">
            <a
              href={getWhatsAppUrl(getGeneralEnquiryMessage())}
              target="_blank"
              rel="noopener noreferrer"
              className={`border px-5 lg:px-6 py-2.5 text-xs tracking-widest uppercase transition-colors duration-300 min-h-[44px] inline-flex items-center ${
                useHeroStyle
                  ? 'border-white text-white hover:bg-white hover:text-foreground'
                  : 'border-foreground text-foreground hover:bg-foreground hover:text-background'
              }`}
            >
              Contact Us
            </a>
          </div>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className={`lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center -mr-1 transition-colors ${
                  useHeroStyle ? 'text-white' : 'text-foreground'
                }`}
                aria-label="Open menu"
              >
                <Menu className="w-6 h-6" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[min(100vw-2rem,20rem)]">
              <SheetHeader>
                <SheetTitle className="font-serif text-left tracking-widest uppercase text-base">
                  Menu
                </SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-1 mt-6">
                {NAV_ITEMS.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    className={linkClass(true)}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                ))}
                <a
                  href={getWhatsAppUrl(getGeneralEnquiryMessage())}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 border border-foreground text-foreground px-5 py-3 text-xs tracking-widest uppercase text-center hover:bg-foreground hover:text-background transition-colors min-h-[44px] flex items-center justify-center"
                  onClick={() => setMenuOpen(false)}
                >
                  Contact Us
                </a>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </motion.header>
  );
}
