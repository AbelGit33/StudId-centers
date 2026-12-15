import { Mail, MapPin, Phone } from "lucide-react";
import { useLanguage } from "@/components/language-provider";

export function TopContactBar() {
  const { t } = useLanguage();

  return (
    <div className="top-contact-bar hidden lg:block">
      <div className="page-container flex h-10 items-center justify-between gap-5">
        <div className="flex items-center gap-6">
          <a className="top-contact-link" href="tel:+251582272111">
            <Phone className="h-3.5 w-3.5" />
            +251-(0)58-227-21-11
          </a>
          <a className="top-contact-link" href="mailto:injibarauniversity@inu.edu.et">
            <Mail className="h-3.5 w-3.5" />
            injibarauniversity@inu.edu.et
          </a>
        </div>
        <a
          className="top-contact-link"
          href="https://maps.google.com/?q=Injibara+University,+Ethiopia"
          target="_blank"
          rel="noreferrer"
        >
          <MapPin className="h-3.5 w-3.5" />
          {t.footer.address}
        </a>
      </div>
    </div>
  );
}
