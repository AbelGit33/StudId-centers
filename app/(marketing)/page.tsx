"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  IdCard,
  Pause,
  Play,
  QrCode,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/components/language-provider";
import { ScrollReveal } from "@/components/scroll-reveal";
import { getLandingStats } from "@/lib/stats";

const serviceIcons = [GraduationCap, Camera, IdCard, QrCode];
const stepIcons = [IdCard, Camera, BadgeCheck, QrCode];
const newsImages = ["/student-graduate.jpg", "/university-hall-seats.jpg", "/university-hall.jpg"];
const slides = [
  { image: "/campus-gate.jpg", position: "center 46%" },
  { image: "/campus-aerial.jpg", position: "center 50%" },
  { image: "/university-hall.jpg", position: "center 58%" },
];

export default function Home() {
  const { t } = useLanguage();
  const [reduceMotion, setReduceMotion] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const stats = getLandingStats();

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReduceMotion(media.matches);
    updatePreference();
    media.addEventListener("change", updatePreference);
    return () => media.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    for (const slide of slides) {
      const image = new window.Image();
      image.src = slide.image;
    }
  }, []);

  useEffect(() => {
    if (hoverPaused || manualPaused || reduceMotion) return;
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [hoverPaused, manualPaused, reduceMotion]);

  const changeSlide = (direction: number) => {
    setActiveSlide((current) => (current + direction + slides.length) % slides.length);
  };

  return (
    <main id="main-content" tabIndex={-1}>
      <section
        id="home"
        aria-label={t.hero.sliderLabel}
        aria-roledescription="carousel"
        className="hero-section relative isolate flex min-h-[min(760px,calc(100svh-116px))] items-center overflow-hidden bg-forest-950 text-white"
        onMouseEnter={() => setHoverPaused(true)}
        onMouseLeave={() => setHoverPaused(false)}
      >
        <MotionConfig reducedMotion="never">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide}
              data-hero-media=""
              className="absolute inset-0 -z-20 bg-cover"
              style={{ backgroundImage: `url("${slides[activeSlide].image}")`, backgroundPosition: slides[activeSlide].position }}
              initial={reduceMotion ? false : { opacity: 0, scale: 1.035 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 1.2, ease: "easeOut" }}
              aria-hidden="true"
            />
          </AnimatePresence>
        </MotionConfig>
        <div className="hero-overlay absolute inset-0 -z-10" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-36 top-20 -z-10 h-[520px] w-[520px] rounded-full border border-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-16 top-40 -z-10 h-[360px] w-[360px] rounded-full border border-white/10" aria-hidden="true" />

        <div className="page-container relative z-10 w-full pb-20 pt-24 sm:pb-24 sm:pt-28 lg:pb-28 lg:pt-32">
          <MotionConfig reducedMotion="never">
            <AnimatePresence mode="wait">
              <motion.div
                key={`hero-copy-${activeSlide}`}
                data-hero-copy=""
                initial={reduceMotion ? false : { opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: reduceMotion ? 0 : 0.55, delay: reduceMotion ? 0 : 0.08 }}
                className="max-w-3xl"
              >
                <Badge className="border border-white/25 bg-white/10 text-white backdrop-blur-md">
                  <Sparkles className="mr-1.5 h-3.5 w-3.5 text-gold-300" />
                  {t.hero.eyebrow}
                </Badge>
                <h1 className="mt-7 max-w-[760px] text-balance text-5xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-6xl lg:text-[76px]">
                  {t.hero.headline}
                </h1>
                <p className="mt-6 max-w-xl text-pretty text-base leading-7 text-white/75 sm:text-lg sm:leading-8">
                  {t.hero.slideDescriptions[activeSlide]}
                </p>
                <div className="mt-9 flex flex-wrap items-center gap-3">
                  <Button asChild size="lg" className="group">
                    <Link href="/login">
                      {t.hero.getStarted}
                      <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outlineLight">
                    <Link href="/scan">
                      <QrCode className="mr-2 h-4 w-4" />
                      {t.hero.verify}
                    </Link>
                  </Button>
                </div>
                <div className="mt-12 flex items-center gap-3 text-sm text-white/65">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 backdrop-blur-sm">
                    <ArrowDown className="h-4 w-4" />
                  </span>
                  <span>{t.hero.scroll}</span>
                </div>
              </motion.div>
            </AnimatePresence>
          </MotionConfig>

          <div className="absolute bottom-8 right-5 flex items-center gap-3 sm:bottom-10 sm:right-8 lg:right-12">
            <span className="mr-2 hidden text-xs font-medium tracking-[0.18em] text-white/60 sm:inline">
              0{activeSlide + 1} <span className="mx-1 text-white/35">/</span> 0{slides.length}
            </span>
            <button
              type="button"
              onClick={() => changeSlide(-1)}
              className="hero-control"
              aria-label={t.hero.previousSlide}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => changeSlide(1)}
              className="hero-control"
              aria-label={t.hero.nextSlide}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setManualPaused((current) => !current)}
              className="hero-control"
              aria-label={manualPaused ? t.hero.playSlider : t.hero.pauseSlider}
              aria-pressed={manualPaused}
            >
              {manualPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>
          <div className="absolute bottom-[2.4rem] left-5 flex gap-2 sm:left-8 lg:left-12" aria-label={t.hero.chooseSlide}>
            {slides.map((slide, index) => (
              <button
                key={slide.image}
                type="button"
                onClick={() => setActiveSlide(index)}
                aria-label={`${t.hero.slide} ${index + 1}`}
                aria-current={activeSlide === index ? "true" : undefined}
                className={`h-1 rounded-full transition-all duration-300 ${activeSlide === index ? "w-10 bg-gold-300" : "w-5 bg-white/40 hover:bg-white/75"}`}
              />
            ))}
          </div>
        </div>
      </section>

      <section id="services" className="relative z-10 -mt-7 sm:-mt-10">
        <div className="page-container">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.services.items.map((service, index) => {
              const Icon = serviceIcons[index];
              return (
                <ScrollReveal key={service.title} delay={index * 0.06}>
                  <Card className="service-card h-full">
                    <CardContent className="flex h-full flex-col p-5 sm:p-6">
                      <span className="icon-tile">
                        <Icon className="h-5 w-5" strokeWidth={1.8} />
                      </span>
                      <h2 className="mt-5 text-lg font-semibold tracking-tight text-foreground">{service.title}</h2>
                      <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{service.description}</p>
                      <a href="#how-it-works" className="mt-5 inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary transition-colors hover:text-gold-600">
                        {t.common.learnMore}
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    </CardContent>
                  </Card>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      <section id="about" className="section-space">
        <div className="page-container">
          <div className="grid items-center gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
            <ScrollReveal>
              <Badge variant="soft">{t.about.eyebrow}</Badge>
              <h2 className="section-heading mt-5 max-w-xl">{t.about.title}</h2>
              <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground">{t.about.description}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                {t.about.highlights.map((highlight) => (
                  <span key={highlight} className="inline-flex items-center gap-2 text-sm font-medium text-foreground/80">
                    <Check className="h-4 w-4 text-primary" />
                    {highlight}
                  </span>
                ))}
              </div>
              <Button asChild variant="link" className="mt-6 px-0">
                <a href="#academics">
                  {t.about.exploreColleges}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </ScrollReveal>

            <ScrollReveal delay={0.12}>
              <div className="relative mx-auto max-w-[540px]">
                <div className="absolute -left-7 -top-7 h-40 w-40 rounded-[28px] border border-gold-300/50" aria-hidden="true" />
                <div className="relative aspect-[1.08] overflow-hidden rounded-[28px] bg-forest-100 shadow-lift">
                  <Image
                    src="/university-hall-interior.jpg"
                    alt={t.about.imageAlt}
                    fill
                    sizes="(max-width: 1024px) 90vw, 45vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-950/70 via-transparent to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/20 bg-white/15 p-5 text-white shadow-xl backdrop-blur-xl sm:bottom-7 sm:left-7 sm:right-7">
                    <p className="text-sm font-medium text-white/75">{t.about.quoteLabel}</p>
                    <p className="mt-2 text-lg font-semibold leading-snug sm:text-xl">{t.about.quote}</p>
                  </div>
                </div>
                <div className="absolute -bottom-5 -right-4 hidden items-center gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-soft sm:flex">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
                    <GraduationCap className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs text-muted-foreground">{t.about.locationLabel}</p>
                    <p className="mt-0.5 text-sm font-semibold text-foreground">{t.about.location}</p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="section-space bg-mist">
        <div className="page-container">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <Badge variant="soft">{t.process.eyebrow}</Badge>
            <h2 className="section-heading mt-5">{t.process.title}</h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-muted-foreground">{t.process.description}</p>
          </ScrollReveal>
          <div className="relative mt-14 grid gap-8 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4 lg:gap-5">
            <div className="timeline-line hidden lg:block" aria-hidden="true" />
            {t.process.steps.map((step, index) => {
              const Icon = stepIcons[index];
              return (
                <ScrollReveal key={step.title} delay={index * 0.1} className="relative z-10">
                  <div className="mx-auto flex max-w-[270px] flex-col items-center text-center">
                    <div className="relative">
                      <div className="timeline-icon">
                        <Icon className="h-6 w-6" strokeWidth={1.7} />
                      </div>
                      <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-mist bg-gold-400 text-xs font-bold text-forest-950">
                        0{index + 1}
                      </span>
                    </div>
                    <h3 className="mt-6 text-lg font-semibold tracking-tight text-foreground">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.description}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-label={t.stats.ariaLabel} className="section-space bg-forest-950 text-white">
        <div className="page-container">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
            {stats.map((stat, index) => (
              <ScrollReveal key={stat.label} delay={index * 0.08}>
                <div className="text-center">
                  <p className="text-4xl font-semibold tracking-[-0.04em] text-gold-300 sm:text-5xl">{stat.value}</p>
                  <p className="mt-2 text-sm font-medium text-white/75">{t.stats.labels[index]}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
          <p className="mt-8 text-center text-xs text-white/70">{t.stats.placeholderNote}</p>
        </div>
      </section>

      <section id="academics" className="section-space">
        <div className="page-container">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <ScrollReveal className="max-w-2xl">
              <Badge variant="soft">{t.colleges.eyebrow}</Badge>
              <h2 className="section-heading mt-5">{t.colleges.title}</h2>
            </ScrollReveal>
            <ScrollReveal delay={0.1}>
              <p className="max-w-md text-sm leading-6 text-muted-foreground">{t.colleges.description}</p>
            </ScrollReveal>
          </div>
          <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {t.colleges.items.map((college, index) => (
              <ScrollReveal key={college} delay={index * 0.035}>
                <div className="college-tile">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                    0{index + 1}
                  </span>
                  <span className="text-sm font-medium leading-5 text-foreground/85">{college}</span>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section id="latest" className="section-space bg-mist">
        <div className="page-container">
          <div className="flex items-end justify-between gap-4">
            <ScrollReveal>
              <Badge variant="soft">{t.news.eyebrow}</Badge>
              <h2 className="section-heading mt-5">{t.news.title}</h2>
            </ScrollReveal>
            <a href="#contact" className="hidden items-center gap-2 pb-1 text-sm font-semibold text-primary hover:text-gold-600 sm:inline-flex">
              {t.news.viewAll}
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {t.news.items.map((item, index) => (
              <ScrollReveal key={item.title} delay={index * 0.08}>
                <article className="news-card group flex h-full flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-card">
                  <div className={`news-art news-art-${index + 1} relative flex h-48 items-end overflow-hidden p-5`}>
                    <Image
                      src={newsImages[index] ?? newsImages[0]}
                      alt=""
                      fill
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-forest-950/85 via-forest-950/15 to-transparent" aria-hidden="true" />
                    <span className="absolute right-5 top-5 z-10 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/20 text-white backdrop-blur-md">
                      {index === 0 ? <GraduationCap className="h-5 w-5" /> : index === 1 ? <Sparkles className="h-5 w-5" /> : <BadgeCheck className="h-5 w-5" />}
                    </span>
                    <Badge className="relative z-10 border border-white/25 bg-white/15 text-white backdrop-blur-md">{item.category}</Badge>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-xs font-medium tracking-wide text-muted-foreground">{item.date}</p>
                    <h3 className="mt-3 text-lg font-semibold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">{item.title}</h3>
                    <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">{item.description}</p>
                    <a href="#contact" className="mt-5 inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary">
                      {t.news.readMore}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </a>
                  </div>
                </article>
              </ScrollReveal>
            ))}
          </div>
          <p className="mt-5 text-center text-xs text-muted-foreground">{t.news.placeholderNote}</p>
        </div>
      </section>

      <section className="section-space">
        <div className="page-container">
          <ScrollReveal className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{t.partners.eyebrow}</p>
            <h2 className="mt-3 text-xl font-semibold tracking-tight text-foreground">{t.partners.title}</h2>
            <div className="mt-9 grid grid-cols-2 items-center gap-4 md:grid-cols-4">
              {t.partners.labels.map((label, index) => (
                <div key={label} className="partner-mark">
                  <span className={`partner-symbol partner-symbol-${index + 1}`} aria-hidden="true">
                    {index === 0 ? <GraduationCap /> : index === 1 ? <Sparkles /> : index === 2 ? <BadgeCheck /> : <IdCard />}
                  </span>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="pb-20 sm:pb-24">
        <div className="page-container">
          <ScrollReveal>
            <div className="cta-panel relative overflow-hidden rounded-[28px] px-6 py-10 sm:px-10 sm:py-12 lg:px-14">
              <div className="pointer-events-none absolute -right-8 -top-28 h-80 w-80 rounded-full border border-white/10" aria-hidden="true" />
              <div className="pointer-events-none absolute -right-20 -top-16 h-64 w-64 rounded-full border border-white/10" aria-hidden="true" />
              <div className="relative z-10 flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
                <div className="max-w-xl">
                  <Badge className="border border-white/20 bg-white/10 text-white">{t.cta.eyebrow}</Badge>
                  <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{t.cta.title}</h2>
                  <p className="mt-3 text-sm leading-6 text-white/70 sm:text-base">{t.cta.description}</p>
                </div>
                <Button asChild size="lg" variant="gold" className="shrink-0">
                  <Link href="/login">
                    {t.cta.button}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </main>
  );
}
