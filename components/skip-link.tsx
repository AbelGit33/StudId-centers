"use client";

import { useLanguage } from "@/components/language-provider";

export function SkipLink() {
  const { t } = useLanguage();
  return <a className="skip-link" href="#main-content">{t.nav.skipToContent}</a>;
}
