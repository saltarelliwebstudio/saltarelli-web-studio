import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, Sparkles, Phone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { trackButtonClick } from "@/lib/analytics";
import logo from "@/assets/sws-logo.png";
import { watchPageUrl } from "@/lib/attribution";
import { TELEPHONE_HREF, TELEPHONE_DISPLAY } from "@/lib/schema";
import { isEventDetailPath } from "@/lib/eventPage";

export const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  // Event pages: the RSVP form is the only action, so no "Talk to an Expert" (Adam 12/10).
  const showExpertCta = !isEventDetailPath(location.pathname);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close menu on route change
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  // Prevent scroll when the menu is open.
  //
  // Deliberately a class on <html>, NOT document.body.style.overflow. Radix's
  // react-remove-scroll locks body through an injected stylesheet carrying
  // `!important` plus a REFCOUNTED `data-scroll-locked` attribute, so an inline
  // body.style.overflow write here was outranked while a dialog was open and
  // then cleared to "" on the way out — two owners, one property, and whoever
  // tore down last decided whether scroll came back.
  //
  // html and body are independent channels: body's overflow only propagates to
  // the viewport while html's is `visible`, so each lock holds on its own and
  // neither teardown can unlock while the other is still up. Rule in index.css.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("nav-open", isMenuOpen);
    return () => root.classList.remove("nav-open");
  }, [isMenuOpen]);

  // /events/<slug> keeps "Events" highlighted.
  const isActive = (href: string) =>
    location.pathname === href || (href !== "/" && location.pathname.startsWith(`${href}/`));

  const navLinks: Array<{
    href: string;
    label: string;
    external?: boolean;
    badge?: string;
  }> = [
    { href: "/", label: "Home" },
    { href: "/about", label: "About" },
    { href: "/events", label: "Events" },
    { href: "/refer", label: "Refer & Earn" },
    { href: "/free-resources", label: "Free Resources", badge: "FREE" },
    { href: "https://saltarelli-hub.vercel.app/login", label: "Dashboard", external: true },
  ];

  const menuVariants = {
    closed: {
      x: "100%",
      transition: {
        type: "spring" as const,
        stiffness: 400,
        damping: 40,
      },
    },
    open: {
      x: 0,
      transition: {
        type: "spring" as const,
        stiffness: 400,
        damping: 40,
      },
    },
  };

  const linkVariants = {
    closed: { opacity: 0, x: 20 },
    open: (i: number) => ({
      opacity: 1,
      x: 0,
      transition: {
        delay: i * 0.1 + 0.2,
        duration: 0.4,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    }),
  };

  return (
    <header
      style={{ top: "var(--banner-height, 0px)" }}
      className={`fixed left-0 right-0 w-full z-50 transition-all duration-500 ${
        isScrolled
          ? "bg-background/70 backdrop-blur-2xl border-b border-border/50 shadow-lg shadow-background/20"
          : "bg-transparent"
      }`}
    >
      <nav className="container mx-auto px-5 md:px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group relative z-50">
            <motion.img
              src={logo}
              alt="Saltarelli Web Studio"
              className="h-10 w-10 md:h-12 md:w-12"
              whileHover={{ scale: 1.1, rotate: 5 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            />
            <span className="font-heading font-bold text-lg md:text-xl text-foreground hidden sm:block lg:hidden xl:block whitespace-nowrap">
              Saltarelli Web Studio
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-5 xl:gap-8">
            {navLinks.map((link) =>
              link.external ? (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative text-sm font-medium whitespace-nowrap transition-colors duration-300 inline-flex items-center gap-1.5 text-foreground/70 hover:text-foreground"
                >
                  {link.label}
                  {link.badge && (
                    <span className="text-[10px] font-bold uppercase bg-primary/20 text-primary border border-primary/30 rounded-full px-1.5 py-0.5 leading-none">
                      {link.badge}
                    </span>
                  )}
                </a>
              ) : (
                <Link
                  key={link.href}
                  to={link.href}
                  className={`relative text-sm font-medium whitespace-nowrap transition-colors duration-300 inline-flex items-center gap-1.5 ${
                    isActive(link.href)
                      ? "text-primary"
                      : "text-foreground/70 hover:text-foreground"
                  }`}
                >
                  {link.label}
                  {link.badge && (
                    <span className="text-[10px] font-bold uppercase bg-primary/20 text-primary border border-primary/30 rounded-full px-1.5 py-0.5 leading-none">
                      {link.badge}
                    </span>
                  )}
                  {isActive(link.href) && (
                    <motion.div
                      layoutId="activeNav"
                      className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-primary to-accent rounded-full"
                    />
                  )}
                </Link>
              )
            )}
            {/* Icon only until there is room for the full number. */}
            <a
              href={TELEPHONE_HREF}
              aria-label={`Call ${TELEPHONE_DISPLAY}`}
              title={`Call ${TELEPHONE_DISPLAY}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80 transition-colors whitespace-nowrap"
            >
              <Phone size={16} />
              <span className="hidden 2xl:inline text-foreground/80">{TELEPHONE_DISPLAY}</span>
            </a>
            {showExpertCta && (
            <Button variant="hero" size="sm" asChild className="ml-2">
              <a href={watchPageUrl("header_qualify")} target="_blank" rel="noopener noreferrer" onClick={(e) => trackButtonClick("header_qualify", "Talk to an Expert", e.currentTarget.href)} className="gap-2 inline-flex items-center">
                <Sparkles size={16} />
                Talk to an Expert
              </a>
            </Button>
            )}
          </div>

          {/* Mobile: tap-to-call sits next to the menu toggle, always visible. */}
          <div className="lg:hidden flex items-center gap-1 relative z-50">
          <a
            href={TELEPHONE_HREF}
            aria-label={`Call ${TELEPHONE_DISPLAY}`}
            className="w-10 h-10 flex items-center justify-center text-primary"
          >
            <Phone size={20} />
          </a>
          <motion.button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="relative z-50 w-10 h-10 flex items-center justify-center text-foreground"
            aria-label="Toggle menu"
            whileTap={{ scale: 0.9 }}
          >
            <AnimatePresence mode="wait">
              {isMenuOpen ? (
                <motion.div
                  key="close"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <X size={24} />
                </motion.div>
              ) : (
                <motion.div
                  key="menu"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Menu size={24} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
          </div>
        </div>

        {/* Mobile Navigation Overlay */}
        <AnimatePresence>
          {isMenuOpen && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed inset-0 bg-background/80 backdrop-blur-sm lg:hidden"
                onClick={() => setIsMenuOpen(false)}
                style={{ top: 0, left: 0 }}
              />

              {/* Slide-in Menu */}
              <motion.div
                variants={menuVariants}
                initial="closed"
                animate="open"
                exit="closed"
                className="fixed top-0 right-0 h-screen w-[80%] max-w-sm bg-card/95 backdrop-blur-2xl border-l border-border/50 lg:hidden flex flex-col"
                style={{ zIndex: 40 }}
              >
                <div className="flex flex-col h-full pt-24 px-8 pb-8">
                  <div className="flex flex-col gap-6 flex-1">
                    {navLinks.map((link, index) => (
                      <motion.div
                        key={link.href}
                        custom={index}
                        variants={linkVariants}
                        initial="closed"
                        animate="open"
                      >
                        {link.external ? (
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-2xl font-heading font-semibold transition-colors duration-300 inline-flex items-center gap-2 text-foreground/80 hover:text-foreground"
                            onClick={() => setIsMenuOpen(false)}
                          >
                            {link.label}
                            {link.badge && (
                              <span className="text-[10px] font-bold uppercase bg-primary/20 text-primary border border-primary/30 rounded-full px-1.5 py-0.5 leading-none">
                                {link.badge}
                              </span>
                            )}
                          </a>
                        ) : (
                          <Link
                            to={link.href}
                            className={`text-2xl font-heading font-semibold transition-colors duration-300 inline-flex items-center gap-2 ${
                              isActive(link.href)
                                ? "text-primary"
                                : "text-foreground/80 hover:text-foreground"
                            }`}
                            onClick={() => setIsMenuOpen(false)}
                          >
                            {link.label}
                            {link.badge && (
                              <span className="text-[10px] font-bold uppercase bg-primary/20 text-primary border border-primary/30 rounded-full px-1.5 py-0.5 leading-none">
                                {link.badge}
                              </span>
                            )}
                          </Link>
                        )}
                      </motion.div>
                    ))}
                  </div>
                  
                  {/* CTA Button */}
                  {showExpertCta && (
                  <motion.div
                    custom={navLinks.length}
                    variants={linkVariants}
                    initial="closed"
                    animate="open"
                    className="mt-auto"
                  >
                    <Button variant="hero" size="lg" asChild className="w-full">
                      <a href={watchPageUrl("header_mobile_qualify")} target="_blank" rel="noopener noreferrer" onClick={(e) => trackButtonClick("header_mobile_qualify", "Talk to an Expert", e.currentTarget.href)} className="gap-2 inline-flex items-center justify-center">
                        <Sparkles size={18} />
                        Talk to an Expert
                      </a>
                    </Button>
                  </motion.div>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
};
