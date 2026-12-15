"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { ChevronDown, Menu, Moon, Sun, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { TopContactBar } from "@/components/top-contact-bar";

type MenuKey = "about" | "latest" | "academics" | "services";

const colleges = [
  "Agriculture",
  "Business and Economics",
  "Education and Behavioral Science",
  "Engineering and Technology",
  "Medicine and Health Science",
  "Natural and Computational Science",
  "Social Science and Humanities",
  "School of Law",
];

export function Header() {
  const { locale, setLocale, t } = useLanguage();
  const { setTheme } = useTheme();
  const [activeMenu, setActiveMenu] = useState<MenuKey | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const closeMenus = () => {
    setActiveMenu(null);
    setMobileOpen(false);
  };

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "light" : "dark");
  };

  const menuLabels: Record<MenuKey, string> = {
    about: t.nav.about,
    latest: t.nav.latest,
    academics: t.nav.academics,
    services: t.nav.services,
  };

  const renderMenuContent = (menu: MenuKey) => {
    if (menu === "academics") {
      return (
        <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-4">
          {colleges.map((college, index) => (
            <a key={college} href="#academics" onClick={closeMenus} className="mega-link">
              <span className="mega-number">0{index + 1}</span>
              <span>{t.colleges.items[index]}</span>
            </a>
          ))}
        </div>
      );
    }

    const content = t.nav.menus[menu];
    return (
      <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
        {content.map((item) => (
          <a key={item.title} href={item.href} onClick={closeMenus} className="mega-card">
            <span className="text-sm font-semibold text-foreground">{item.title}</span>
            <span className="mt-1 text-xs leading-5 text-muted-foreground">{item.description}</span>
          </a>
        ))}
      </div>
    );
  };

  return (
    <>
      <TopContactBar />
      <header className={`site-header sticky top-0 z-50${scrolled ? " site-header-scrolled" : ""}`}>
        <div className="page-container flex h-[76px] items-center justify-between gap-4">
          <Link href="/" className="relative flex h-12 w-[148px] shrink-0 items-center sm:w-[168px]" aria-label="Injibara University home" onClick={closeMenus}>
            <Image src="/inu-light-logo.png" alt="Injibara University" fill priority sizes="168px" className="logo-light object-contain object-left" />
            <Image src="/inu-dark-logo.png" alt="" fill priority sizes="168px" className="logo-dark object-contain object-left" aria-hidden="true" />
          </Link>

          <nav aria-label={t.nav.ariaLabel} className="hidden items-center gap-0.5 xl:flex">
            <a href="#home" className="nav-link" onClick={closeMenus}>{t.nav.home}</a>
            {(["about", "latest", "academics", "services"] as MenuKey[]).map((menu) => (
              <button
                key={menu}
                type="button"
               //  className={`nav-link${activeMenu === menu ? " nav-link-active" : ""}`}

                className={["nav-link", activeMenu === menu && "nav-link-active"].filter(Boolean).join(" ")}

                aria-expanded={activeMenu === menu}
                onClick={() => setActiveMenu((current) => current === menu ? null : menu)}
                onMouseEnter={() => setActiveMenu(menu)}
              >
                {menuLabels[menu]}
                <ChevronDown className={`ml-1 h-3.5 w-3.5 transition-transform ${activeMenu === menu ? "rotate-180" : ""}`} />
              </button>
            ))}
            <a href="#contact" className="nav-link" onClick={closeMenus}>{t.nav.contact}</a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "am" : "en")}
              className="language-toggle"
              aria-label={`EN / አማ — ${locale === "en" ? t.nav.switchToAmharic : t.nav.switchToEnglish}`}
              aria-pressed={locale === "am"}
            >
              <span className={locale === "en" ? "language-current" : ""}>EN</span>
              <span className="text-border">/</span>
              <span className={locale === "am" ? "language-current" : ""}>አማ</span>
            </button>
            <button
              type="button"
              className="icon-button hidden sm:inline-flex"
              onClick={toggleTheme}
            >
              <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
              <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
              <span className="sr-only dark:hidden">{t.nav.switchToDark}</span>
              <span className="sr-only hidden dark:inline">{t.nav.switchToLight}</span>
            </button>
            <button
              type="button"
              className="icon-button inline-flex xl:hidden"
              aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {activeMenu && (
          <div
            id="header-mega-menu"
            className="mega-menu hidden xl:block"
            onMouseLeave={() => setActiveMenu(null)}
          >
            <div className="page-container py-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{menuLabels[activeMenu]}</h2>
                <button type="button" className="text-xs font-medium text-muted-foreground hover:text-foreground" onClick={() => setActiveMenu(null)}>{t.nav.closeMenu}</button>
              </div>
              {renderMenuContent(activeMenu)}
            </div>
          </div>
        )}

        {mobileOpen && (
          <div className="mobile-menu xl:hidden">
            <nav aria-label={t.nav.ariaLabel} className="page-container flex max-h-[calc(100svh-76px)] flex-col overflow-y-auto py-3">
              <a href="#home" className="mobile-nav-link flex" onClick={closeMenus}>{t.nav.home}</a>
              {(["about", "latest", "academics", "services"] as MenuKey[]).map((menu) => (
                <div key={menu} className="border-b border-border/70">
                  <button
                    type="button"
                    className="mobile-nav-link flex w-full justify-between"
                    aria-expanded={activeMenu === menu}
                    onClick={() => setActiveMenu((current) => current === menu ? null : menu)}
                  >
                    {menuLabels[menu]}
                    <ChevronDown className={`h-4 w-4 transition-transform ${activeMenu === menu ? "rotate-180" : ""}`} />
                  </button>
                  {activeMenu === menu && <div className="pb-3">{renderMenuContent(menu)}</div>}
                </div>
              ))}
              <a href="#contact" className="mobile-nav-link flex" onClick={closeMenus}>{t.nav.contact}</a>
              <button
                type="button"
                className="mobile-nav-link flex justify-start gap-3 sm:hidden"
                onClick={toggleTheme}
              >
                <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
                <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
                <span className="dark:hidden">{t.nav.switchToDark}</span>
                <span className="hidden dark:inline">{t.nav.switchToLight}</span>
              </button>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
