import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Mail, Phone, Instagram, Facebook, Podcast, Linkedin, Youtube, Twitter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackButtonClick } from "@/lib/analytics";
import { CITY_PAGES, GOOGLE_ADS_PAGE, TELEPHONE_HREF, TELEPHONE_DISPLAY } from "@/lib/schema";
import logo from "@/assets/sws-logo.png";
import { watchPageUrl } from "@/lib/attribution";
import { isEventDetailPath } from "@/lib/eventPage";

export const Footer = () => {
  // Event pages: the RSVP form is the only action (Adam 12/10).
  const showExpertCta = !isEventDetailPath(useLocation().pathname);
  return (
    <footer className="relative z-20 glass-strong border-t border-border/50 mt-auto">
      <div className="container mx-auto px-5 md:px-6 py-12 md:py-16">
        {/* 5 columns because the logo block spans 2. Adding Service Area to a
            4-column grid would have pushed Contact onto its own row. */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 md:gap-10">
          {/* Logo and Description */}
          <div className="sm:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <img src={logo} alt="Saltarelli Web Studio" className="h-10 w-10" />
              <span className="font-heading font-bold text-lg">Saltarelli Web Studio</span>
            </div>
            <p className="text-muted-foreground mb-6 max-w-sm leading-relaxed">
              Google Ads, managed websites, Google reviews and local SEO that get your business found on Google and bring in more booked jobs. Because your success is my priority.
            </p>
            <div className="flex gap-4">
              <a href="https://www.instagram.com/saltarelliwebstudio/" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-all" aria-label="Instagram">
                <Instagram size={18} />
              </a>
              <a href="https://www.facebook.com/profile.php?id=61585437915197&sk=directory_intro" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-all" aria-label="Facebook">
                <Facebook size={18} />
              </a>
              <a href="https://open.spotify.com/show/4Ifud59mNiYzwigcWg7lV0?si=iReDilhCTcaZ3MCSpD8A6g" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-all" aria-label="The Tech Frontier Podcast">
                <Podcast size={18} />
              </a>
              <a href="https://x.com/SaltarelliWeb" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-all" aria-label="X">
                <Twitter size={18} />
              </a>
              <a href="https://www.linkedin.com/in/adamsaltarelli" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-all" aria-label="LinkedIn">
                <Linkedin size={18} />
              </a>
              <a href="https://www.youtube.com/@saltarelliwebstudio" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-all" aria-label="YouTube">
                <Youtube size={18} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-heading font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-3">
              {[{ href: "/", label: "Home" }, { href: "/portfolio", label: "Portfolio" }, { href: "/about", label: "About Adam" }, { href: "/events", label: "Free AI Workshops" }, { href: "/free-resources", label: "Free Resources" }, { href: "/sms", label: "Text Updates" }, { href: "/privacy", label: "Privacy" }, { href: "/terms", label: "Terms" }].map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-muted-foreground hover:text-primary transition-colors">{link.label}</Link>
                </li>
              ))}
              <li>
                <a href="https://adamseye.ca" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">Adam's Eye: AI Audits</a>
              </li>
            </ul>
          </div>

          {/* Service Area — sitewide internal links to the city landing pages */}
          <div>
            <h3 className="font-heading font-semibold mb-4">Service Area</h3>
            <ul className="space-y-3">
              <li>
                <Link to={`/${GOOGLE_ADS_PAGE.slug}`} className="text-muted-foreground hover:text-primary transition-colors">
                  {GOOGLE_ADS_PAGE.label}
                </Link>
              </li>
              {CITY_PAGES.map((city) => (
                <li key={city.slug}>
                  <Link to={`/${city.slug}`} className="text-muted-foreground hover:text-primary transition-colors">
                    Web design in {city.city}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-sm text-muted-foreground/70 mt-4">
              Serving the Niagara Region, Ontario.
            </p>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="font-heading font-semibold mb-4">Contact</h3>
            <div className="space-y-3">
              <a href={TELEPHONE_HREF} className="flex items-center gap-3 text-muted-foreground hover:text-primary transition-colors">
                <Phone size={16} />
                <span className="text-sm">{TELEPHONE_DISPLAY}</span>
              </a>
              <a href="mailto:saltarelliwebstudio@gmail.com" className="flex items-center gap-3 text-muted-foreground hover:text-primary transition-colors">
                <Mail size={16} />
                <span className="text-sm">saltarelliwebstudio@gmail.com</span>
              </a>
              <p className="text-sm text-muted-foreground italic pt-2">Response time: 24-48 hours</p>
              {showExpertCta && (
              <Button variant="hero" size="sm" className="mt-4 w-full sm:w-auto" asChild>
                <a href={watchPageUrl("footer_qualify")} target="_blank" rel="noopener noreferrer" onClick={(e) => trackButtonClick("footer_qualify", "Talk to an Expert", e.currentTarget.href)}>Talk to an Expert</a>
              </Button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-border/50 text-center space-y-2">
          <p className="text-sm text-muted-foreground">All services backed by a 60-day money-back guarantee.</p>
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} Saltarelli Web Studio. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
