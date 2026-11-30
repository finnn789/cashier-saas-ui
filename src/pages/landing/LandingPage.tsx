import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Boxes,
  ChevronDown,
  Clock,
  Menu,
  Receipt,
  Send,
  Sparkles,
  Store,
  TrendingDown,
  Users,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { BrandLogo } from '@/components/common/BrandLogo'
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher'
import { ScrollReveal } from '@/components/animation'
import { PRODUCT_COPYRIGHT, PRODUCT_TITLE } from '@/constants/brand'
import { useLocale } from '@/context/LocaleContext'
import { formatCurrency } from '@/utils/formatCurrency'
import { cn } from '@/utils/cn'
import { PricingSection } from './PricingSection'

const NAV_LINKS = [
  { id: 'fitur', key: 'features' },
  { id: 'harga', key: 'pricing' },
  { id: 'ai-asisten', key: 'aiAssistant' },
  { id: 'faq', key: 'faq' },
] as const

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
const BTN = `inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition duration-150 hover:-translate-y-px active:translate-y-px ${FOCUS}`
const BTN_PRIMARY = `${BTN} bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-active`
const BTN_OUTLINE = `${BTN} border border-outline-variant bg-surface text-on-surface hover:bg-surface-container`

const scrollToId = (e: React.MouseEvent<HTMLAnchorElement>, id: string, after?: () => void) => {
  const el = document.getElementById(id)
  if (el) {
    e.preventDefault()
    el.scrollIntoView({ behavior: 'smooth' })
    history.replaceState(null, '', `#${id}`)
  }
  after?.()
}

const SectionTitle: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => (
  <div className="mx-auto max-w-2xl text-center">
    <h2 className="text-3xl font-bold tracking-tight text-on-surface md:text-4xl">{title}</h2>
    {subtitle && <p className="mt-3 text-on-surface-variant">{subtitle}</p>}
  </div>
)

const Navbar: React.FC = () => {
  const [open, setOpen] = useState(false)
  const { t } = useLocale()
  const linkClass = `rounded-lg px-3 py-2 text-sm font-medium text-on-surface-variant hover:text-on-surface ${FOCUS}`
  return (
    <header className="sticky top-0 z-50 border-b border-outline-variant/40 bg-surface/80 backdrop-blur-xl">
      <nav aria-label={t.landing.nav.mainAria} className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandLogo to="/" size="md" showSubtitle />
        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((l) => (
            <a key={l.id} href={`#${l.id}`} onClick={(e) => scrollToId(e, l.id)} className={linkClass}>
              {t.landing.nav[l.key]}
            </a>
          ))}
        </div>
        <div className="hidden items-center gap-2 md:flex">
          <LanguageSwitcher />
          <Link to="/login" className={`${BTN} text-on-surface-variant hover:bg-surface-container hover:text-on-surface`}>
            {t.landing.login}
          </Link>
          <Link to="/register" className={BTN_PRIMARY}>
            {t.landing.registerFree}
          </Link>
        </div>
        <div className="flex items-center gap-1 md:hidden">
          <LanguageSwitcher />
          <button
            type="button"
            className={`rounded-lg p-2 text-on-surface hover:bg-surface-container ${FOCUS}`}
            aria-label={open ? t.landing.nav.closeMenu : t.landing.nav.openMenu}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X aria-hidden className="h-6 w-6" /> : <Menu aria-hidden className="h-6 w-6" />}
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="space-y-1 border-t border-outline-variant/40 bg-surface px-4 py-3 md:hidden">
          {NAV_LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              onClick={(e) => scrollToId(e, l.id, () => setOpen(false))}
              className={`block ${linkClass}`}
            >
              {t.landing.nav[l.key]}
            </a>
          ))}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Link to="/login" className={BTN_OUTLINE}>
              {t.landing.login}
            </Link>
            <Link to="/register" className={BTN_PRIMARY}>
              {t.landing.registerFree}
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}

const POS_ITEMS = [
  { name: 'Nasi Goreng Spesial', line: 28000 },
  { name: 'Ayam Bakar Madu', line: 24000 },
  { name: 'Es Teh Manis x2', line: 14000 },
]
const POS_TOTAL = POS_ITEMS.reduce((sum, i) => sum + i.line, 0)

const MENU = [
  { name: 'Nasi Goreng Spesial', price: 28000, active: true },
  { name: 'Ayam Bakar Madu', price: 24000, active: true },
  { name: 'Es Teh Manis', price: 7000, active: true },
  { name: 'Mie Goreng', price: 22000 },
  { name: 'Kopi Susu', price: 18000 },
  { name: 'Pisang Bakar', price: 15000 },
]

const PosMockup: React.FC = () => {
  const { t } = useLocale()
  return (
  <div
    role="img"
    aria-label={t.landing.mockup.aria.replace('{brand}', PRODUCT_TITLE).replace('{total}', formatCurrency(POS_TOTAL))}
    className="w-full max-w-2xl overflow-hidden rounded-2xl border border-outline-variant/50 bg-surface-card shadow-2xl shadow-primary/15"
  >
    <div className="flex items-center gap-2 border-b border-outline-variant/40 bg-surface-container-low px-4 py-2.5">
      <span className="h-2.5 w-2.5 rounded-full bg-outline-variant" />
      <span className="h-2.5 w-2.5 rounded-full bg-outline-variant" />
      <span className="h-2.5 w-2.5 rounded-full bg-outline-variant" />
      <span className="ml-2 text-xs font-medium text-on-surface-variant">{t.landing.mockup.windowTitle}</span>
      <span className="ml-auto rounded-full bg-primary-container px-2.5 py-0.5 text-xs font-semibold text-on-primary-container">
        {t.landing.mockup.cashierOpen}
      </span>
    </div>
    <div className="grid sm:grid-cols-[1.4fr_1fr]">
      <div className="p-4">
        <div className="flex gap-2 text-xs font-semibold">
          <span className="rounded-full bg-primary px-3 py-1 text-on-primary">{t.landing.mockup.all}</span>
          <span className="rounded-full bg-surface-container px-3 py-1 text-on-surface-variant">{t.landing.mockup.food}</span>
          <span className="rounded-full bg-surface-container px-3 py-1 text-on-surface-variant">{t.landing.mockup.drink}</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-3">
          {MENU.map((m) => (
            <div
              key={m.name}
              className={cn(
                'rounded-xl border p-3',
                m.active ? 'border-primary bg-primary-container/15' : 'border-outline-variant/50 bg-surface',
              )}
            >
              <div className="h-12 rounded-lg bg-surface-container" />
              <p className="mt-2 text-xs font-semibold leading-tight text-on-surface">{m.name}</p>
              <p className="mt-0.5 text-xs text-on-surface-variant">{formatCurrency(m.price)}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col border-t border-outline-variant/40 bg-surface-container-low p-4 sm:border-l sm:border-t-0">
        <p className="font-bold text-on-surface">{t.landing.mockup.newOrder}</p>
        <ul className="mt-3 flex-1 divide-y divide-outline-variant/30">
          {POS_ITEMS.map((i) => (
            <li key={i.name} className="flex items-center justify-between gap-2 py-2 text-xs">
              <span className="text-on-surface">{i.name}</span>
              <span className="font-medium text-on-surface">{formatCurrency(i.line)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex items-center justify-between border-t border-outline-variant/40 pt-3">
          <span className="text-xs text-on-surface-variant">{t.landing.mockup.total}</span>
          <span className="text-lg font-bold text-on-surface">{formatCurrency(POS_TOTAL)}</span>
        </div>
        <div className="mt-3 flex gap-2 text-xs font-semibold">
          <span className="rounded-full bg-primary-container px-3 py-1 text-on-primary-container">{t.landing.mockup.cash}</span>
          <span className="rounded-full bg-surface-container px-3 py-1 text-on-surface-variant">{t.landing.mockup.nonCash}</span>
        </div>
        <div className="mt-3 rounded-xl bg-primary py-2.5 text-center text-sm font-semibold text-on-primary">
          {t.landing.mockup.pay.replace('{total}', formatCurrency(POS_TOTAL))}
        </div>
      </div>
    </div>
  </div>
  )
}

const Hero: React.FC = () => {
  const { t } = useLocale()
  return (
  <section className="bg-surface px-4 py-14 sm:px-6 md:py-24">
    <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[5fr_7fr]">
      <ScrollReveal>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-3 py-1 text-xs font-semibold text-on-secondary-fixed">
          <Sparkles aria-hidden className="h-3.5 w-3.5" />
          {t.landing.hero.badge}
        </span>
        <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-on-surface md:text-5xl lg:text-6xl">
          {t.landing.hero.title}
        </h1>
        <p className="mt-4 max-w-lg text-lg text-on-surface-variant">
          {t.landing.hero.description.replace('{brand}', PRODUCT_TITLE)}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to="/register" className={BTN_PRIMARY}>
            {t.landing.registerFree}
          </Link>
          <a href="#harga" onClick={(e) => scrollToId(e, 'harga')} className={BTN_OUTLINE}>
            {t.landing.hero.viewPricing}
          </a>
        </div>
        <p className="mt-3 text-sm text-on-surface-variant">{t.landing.hero.note}</p>
      </ScrollReveal>
      <ScrollReveal direction="left" delay={0.1} className="flex justify-center lg:justify-end">
        <PosMockup />
      </ScrollReveal>
    </div>
  </section>
  )
}

const PROBLEM_ICONS: LucideIcon[] = [AlertTriangle, Clock, TrendingDown]

const Problems: React.FC = () => {
  const { t } = useLocale()
  return (
  <section className="bg-surface-container-low px-4 py-16 sm:px-6 md:py-24">
    <div className="mx-auto max-w-6xl">
      <SectionTitle title={t.landing.problems.title} />
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {t.landing.problems.items.map(({ title, text }, i) => {
          const Icon = PROBLEM_ICONS[i]
          return (
          <div key={title} className="h-full rounded-2xl bg-surface-card p-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-container text-secondary">
                <Icon aria-hidden className="h-5 w-5" />
              </span>
              <span aria-hidden className="text-sm font-semibold text-outline">0{i + 1}</span>
            </div>
            <h3 className="mt-5 font-bold text-on-surface">{title}</h3>
            <p className="mt-1 text-sm text-on-surface-variant">{text}</p>
          </div>
          )
        })}
      </div>
    </div>
  </section>
  )
}

const CARD = 'rounded-2xl border border-outline-variant/40 bg-surface-card p-6'

const STOCK_LEVELS = [
  { pct: 15, low: true },
  { pct: 20, low: true },
  { pct: 75, low: false },
]

const WEEK = [45, 60, 38, 72, 55, 90, 80]

const FeatureHead: React.FC<{ icon: LucideIcon; title: string; text: string }> = ({ icon: Icon, title, text }) => (
  <>
    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-container text-on-primary-container">
      <Icon aria-hidden className="h-5 w-5" />
    </span>
    <h3 className="mt-4 font-bold text-on-surface">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-on-surface-variant">{text}</p>
  </>
)

const Features: React.FC = () => {
  const { t } = useLocale()
  const f = t.landing.features
  return (
  <section id="fitur" className="scroll-mt-20 bg-surface px-4 py-16 sm:px-6 md:py-24">
    <div className="mx-auto max-w-6xl">
      <SectionTitle title={f.title} subtitle={f.subtitle} />
      <div className="mt-12 grid gap-5 lg:grid-cols-6">
        <div className={cn(CARD, 'lg:col-span-4')}>
          <FeatureHead icon={Receipt} title={f.pos.title} text={f.pos.text} />
          <div aria-hidden className="mt-5 flex flex-wrap items-center gap-2 rounded-xl bg-surface-container-low p-3 text-xs font-semibold">
            <span className="rounded-full bg-primary-container px-3 py-1 text-on-primary-container">{t.landing.mockup.cash}</span>
            <span className="rounded-full bg-surface-container px-3 py-1 text-on-surface-variant">{t.landing.mockup.nonCash}</span>
            <span className="ml-auto text-sm font-bold text-on-surface">{formatCurrency(POS_TOTAL)}</span>
            <span className="rounded-full bg-primary px-3 py-1 text-on-primary">{f.paid}</span>
          </div>
        </div>
        <div className={cn(CARD, 'lg:col-span-2')}>
          <FeatureHead icon={Boxes} title={f.stock.title} text={f.stock.text} />
          <ul aria-hidden className="mt-5 space-y-2.5">
            {STOCK_LEVELS.map((lvl, i) => {
              const s = { ...f.stock.items[i], ...lvl }
              return (
              <li key={s.name} className="text-xs">
                <div className="flex justify-between font-medium text-on-surface">
                  <span>{s.name}</span>
                  <span className={s.low ? 'text-tertiary' : 'text-on-surface-variant'}>{s.left}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-surface-container">
                  <div className={cn('h-full rounded-full', s.low ? 'bg-tertiary' : 'bg-primary')} style={{ width: `${s.pct}%` }} />
                </div>
              </li>
              )
            })}
          </ul>
        </div>
        <div className={cn(CARD, 'lg:col-span-2')}>
          <FeatureHead icon={BookOpen} title={f.catalog.title} text={f.catalog.text} />
        </div>
        <div className={cn(CARD, 'lg:col-span-4')}>
          <FeatureHead icon={BarChart3} title={f.reports.title} text={f.reports.text} />
          <div aria-hidden className="mt-5 flex h-20 items-end gap-2">
            {WEEK.map((h, i) => (
              <div key={i} className={cn('flex-1 rounded-t-md', i === 5 ? 'bg-primary' : 'bg-primary-container/40')} style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
        <div className={cn(CARD, 'lg:col-span-3')}>
          <FeatureHead icon={Store} title={f.multiOutlet.title} text={f.multiOutlet.text} />
        </div>
        <div className={cn(CARD, 'lg:col-span-3')}>
          <FeatureHead icon={Users} title={f.staff.title} text={f.staff.text} />
        </div>
      </div>
    </div>
  </section>
  )
}

const AiAssistant: React.FC = () => {
  const { t } = useLocale()
  const ai = t.landing.ai
  const chat: { from: 'owner' | 'bot'; text: string }[] = [
    { from: 'owner', text: ai.question1 },
    { from: 'bot', text: ai.answer1.replace('{amount}', formatCurrency(2450000)) },
    { from: 'owner', text: ai.question2 },
    { from: 'bot', text: ai.answer2 },
  ]
  return (
  <section id="ai-asisten" className="scroll-mt-20 bg-secondary-container px-4 py-16 sm:px-6 md:py-24">
    <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
      <ScrollReveal>
        <h2 className="text-3xl font-bold tracking-tight text-on-secondary-fixed md:text-4xl">
          {ai.title}
        </h2>
        <p className="mt-3 text-on-secondary-fixed-variant">
          {ai.description}
        </p>
        <ul className="mt-6 space-y-3 text-on-secondary-fixed">
          {ai.bullets.map((b) => (
            <li key={b} className="flex items-start gap-2">
              <Send aria-hidden className="mt-1 h-4 w-4 shrink-0" />
              {b}
            </li>
          ))}
        </ul>
      </ScrollReveal>
      <ScrollReveal direction="left" delay={0.1} className="flex justify-center md:justify-end">
        <div
          role="img"
          aria-label={ai.chatAria.replace('{brand}', PRODUCT_TITLE)}
          className="w-full max-w-sm space-y-3 rounded-2xl bg-surface-card p-5 shadow-lg"
        >
          <div className="flex items-center gap-3 border-b border-outline-variant/40 pb-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-on-primary">
              <Sparkles aria-hidden className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-bold leading-tight text-on-surface">{ai.assistantName.replace('{brand}', PRODUCT_TITLE)}</p>
              <p className="text-xs text-on-surface-variant">{ai.status}</p>
            </div>
          </div>
          {chat.map((m) => (
            <div key={m.text} className={cn('flex', m.from === 'owner' ? 'justify-end' : 'justify-start')}>
              <p
                className={cn(
                  'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm',
                  m.from === 'owner'
                    ? 'rounded-br-sm bg-primary text-on-primary'
                    : 'rounded-bl-sm bg-surface-container text-on-surface',
                )}
              >
                {m.text}
              </p>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </div>
  </section>
  )
}

const HowItWorks: React.FC = () => {
  const { t } = useLocale()
  return (
  <section className="bg-surface px-4 py-16 sm:px-6 md:py-24">
    <div className="mx-auto max-w-6xl">
      <SectionTitle title={t.landing.steps.title} subtitle={t.landing.steps.subtitle} />
      <ol className="mt-12 grid gap-6 md:grid-cols-3">
        {t.landing.steps.items.map((s, i) => (
          <li key={s.title} className="rounded-2xl bg-surface-container-low p-6">
            <span className="text-4xl font-bold tracking-tight text-primary">0{i + 1}</span>
            <h3 className="mt-4 font-bold text-on-surface">{s.title}</h3>
            <p className="mt-1 text-sm text-on-surface-variant">{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
  )
}

const Faq: React.FC = () => {
  const { t } = useLocale()
  const [openIdx, setOpenIdx] = useState<number | null>(0)
  return (
    <section id="faq" className="scroll-mt-20 bg-surface-container-low px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-3xl">
        <SectionTitle title={t.landing.faq.title} />
        <div className="mt-10 space-y-3">
          {t.landing.faq.items.map((f, i) => {
            const open = openIdx === i
            return (
              <div key={f.q} className="rounded-xl bg-surface-card">
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`faq-panel-${i}`}
                    id={`faq-btn-${i}`}
                    onClick={() => setOpenIdx(open ? null : i)}
                    className={`flex w-full items-center justify-between gap-4 rounded-xl px-5 py-4 text-left font-semibold text-on-surface ${FOCUS}`}
                  >
                    {f.q}
                    <ChevronDown aria-hidden className={cn('h-5 w-5 shrink-0 transition-transform', open && 'rotate-180')} />
                  </button>
                </h3>
                <div id={`faq-panel-${i}`} role="region" aria-labelledby={`faq-btn-${i}`} hidden={!open} className="px-5 pb-4 text-sm text-on-surface-variant">
                  {f.a}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

const CtaBand: React.FC = () => {
  const { t } = useLocale()
  return (
  <section className="bg-primary px-4 py-16 text-center sm:px-6">
    <h2 className="text-3xl font-bold tracking-tight text-on-primary md:text-4xl">{t.landing.cta.title}</h2>
    <p className="mt-3 text-on-primary/80">{t.landing.cta.text}</p>
    <Link to="/register" className={`${BTN} mt-8 bg-surface px-6 py-3 text-on-surface hover:bg-surface-container`}>
      {t.landing.registerFree}
    </Link>
  </section>
  )
}

const Footer: React.FC = () => {
  const { t } = useLocale()
  return (
  <footer className="bg-surface-container-low px-4 py-10 sm:px-6">
    <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 md:flex-row">
      <BrandLogo size="sm" />
      <nav aria-label={t.landing.nav.footerAria} className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-on-surface-variant">
        {NAV_LINKS.map((l) => (
          <a key={l.id} href={`#${l.id}`} onClick={(e) => scrollToId(e, l.id)} className={`rounded hover:text-on-surface ${FOCUS}`}>
            {t.landing.nav[l.key]}
          </a>
        ))}
        <Link to="/login" className={`rounded hover:text-on-surface ${FOCUS}`}>{t.landing.login}</Link>
        <Link to="/register" className={`rounded hover:text-on-surface ${FOCUS}`}>{t.landing.register}</Link>
      </nav>
      <p className="text-center text-xs text-on-surface-variant">{PRODUCT_COPYRIGHT}</p>
    </div>
  </footer>
  )
}

export const LandingPage: React.FC = () => (
  <div className="min-h-screen overflow-x-hidden bg-surface text-on-surface antialiased">
    <Navbar />
    <main>
      <Hero />
      <Problems />
      <Features />
      <AiAssistant />
      <HowItWorks />
      <PricingSection />
      <Faq />
      <CtaBand />
    </main>
    <Footer />
  </div>
)
