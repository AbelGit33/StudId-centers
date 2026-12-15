"use client";

import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone, Play, ExternalLink } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useLanguage } from "@/components/language-provider";

const MAP_LINK = "https://maps.google.com/?q=Injibara+University,+Ethiopia";
const MAP_EMBED_URL = "https://www.google.com/maps?q=Injibara+University,+Ethiopia&z=15&output=embed";

const subscribeToHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;

export function Footer() {
  const { t } = useLanguage();
  // Load the third-party map only after hydration so browser extensions or stale
  // chunks cannot create a server/client attribute mismatch.
  const hydrated = useSyncExternalStore(subscribeToHydration, getClientHydration, getServerHydration);

  return (
    <footer id="contact" className="site-footer">
      <div className="page-container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.05fr_0.85fr_1.1fr] lg:gap-14 lg:py-16">
        <div>
          <Link
            href="/"
            className="relative block h-14 w-[190px]"
            aria-label="Injibara University home"
          >
            <Image
              src="/inu-dark-logo.png"
              alt="Injibara University"
              fill
              sizes="190px"
              className="object-contain object-left"
            />
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-6 text-white/65">
            {t.footer.description}
          </p>
          <div className="mt-6 flex items-center gap-2.5">
            <a
              className="social-link"
              href="https://www.facebook.com/InjibaraUniversity/"
              target="_blank"
              rel="noreferrer"
              aria-label="Injibara University on Facebook"
            >
              <span aria-hidden="true" className="font-serif text-lg font-bold">
                f
              </span>
            </a>
            <a
              className="social-link"
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4"
              >
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle
                  cx="18"
                  cy="6"
                  r="1"
                  fill="currentColor"
                  stroke="none"
                />
              </svg>
            </a>
            <a
              className="social-link"
              href="https://www.youtube.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
            >
              <Play className="h-4 w-4" fill="currentColor" />
            </a>
          </div>
        </div>

        <div>
          <h2 className="footer-heading">{t.footer.contactTitle}</h2>
          <ul className="mt-5 space-y-4">
            <li>
              <a className="footer-contact-link" href="tel:+251582272111">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
                <span>+251-(0)58-227-21-11</span>
              </a>
            </li>
            <li>
              <a
                className="footer-contact-link break-all"
                href="mailto:injibarauniversity@inu.edu.et"
              >
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
                <span>injibarauniversity@inu.edu.et</span>
              </a>
            </li>
            <li className="footer-contact-link">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
              <span>{t.footer.address}</span>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="footer-heading">{t.footer.findUs}</h2>
          <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/10 bg-white/5">
            {hydrated ? (
              <iframe
                title={t.footer.mapTitle}
                src={MAP_EMBED_URL}
                width="100%"
                height="190"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block border-0 grayscale-[0.25]"
                allowFullScreen
              />
            ) : (
              <div className="h-[190px] w-full" aria-hidden="true" />
            )}
            <a
              href={MAP_LINK}
              target="_blank"
              rel="noreferrer"
              className="absolute inset-0 flex items-start justify-end p-3"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#0b3d2e] shadow-sm backdrop-blur transition hover:bg-white">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {t.footer.openMap}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </span>
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="page-container flex flex-col gap-3 py-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p suppressHydrationWarning>{`© ${new Date().getFullYear()} ${t.footer.university}. ${t.footer.rights}`}</p>
          <p className="text-white/65">{t.footer.credit}</p>
        </div>
      </div>
    </footer>
  );
}
