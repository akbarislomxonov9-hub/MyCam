import { ArrowRight, Bluetooth, Mail, Monitor, QrCode, Server, Sliders, Smartphone } from 'lucide-react';
import type { AppView } from '../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';

interface LandingViewProps {
  t: Translations;
  activeServerCount: number;
  onNavigate: (view: AppView) => void;
}

const HERO_IMG = '/src/assets/images/hero_camera_studio_1797870093741.jpg';
const LENS_IMG = '/src/assets/images/optical_lens_macro_1797870094019.jpg';

export function LandingView({
  t,
  activeServerCount,
  onNavigate,
}: LandingViewProps) {
  const methods = [
    {
      index: '01',
      icon: QrCode,
      title: t.home.methods.qrTitle,
      desc: t.home.methods.qrDesc,
    },
    {
      index: '02',
      icon: Server,
      title: t.home.methods.serverTitle,
      desc: t.home.methods.serverDesc,
    },
    {
      index: '03',
      icon: Bluetooth,
      title: t.home.methods.bluetoothTitle,
      desc: t.home.methods.bluetoothDesc,
    },
    {
      index: '04',
      icon: Mail,
      title: t.home.methods.emailTitle,
      desc: t.home.methods.emailDesc,
    },
  ];

  return (
    <main className="mx-auto max-w-[1440px] px-4 pb-20 pt-8 sm:px-6 sm:pt-12 lg:px-8 lg:pt-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col justify-center lg:col-span-5">
          <p className="mb-4 text-xs font-medium tracking-wide text-[#94A0B8]">
            {t.home.heroCaption}
          </p>
          <h1
            className="text-3xl font-semibold leading-[1.12] tracking-tight text-[#F2F4F8] sm:text-4xl lg:text-[44px]"
            style={{ textWrap: 'balance' }}
          >
            {t.home.heroTitle}
          </h1>
          <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-[#94A0B8]">
            {t.home.heroSubtitle}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => onNavigate('pc')}
              className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#3B82F6] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0D11]"
            >
              <Monitor className="h-4 w-4" aria-hidden="true" />
              <span>{t.home.openPcBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('phone')}
              className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#262C3A] bg-[#13161D] px-6 py-3 text-sm font-semibold text-[#F2F4F8] transition-colors hover:border-[#3A4357] hover:bg-[#1B1F29] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              <span>{t.home.openPhoneBtn}</span>
            </button>
          </div>

          {activeServerCount > 0 && (
            <div className="mt-6 flex items-center gap-2 text-xs text-[#94A0B8]">
              <span className="font-mono tabular-nums text-[#F2F4F8]">
                {activeServerCount}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t.pc.serverActive}</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <div className="relative h-full min-h-[260px] overflow-hidden rounded-xl border border-[#262C3A] bg-[#13161D] sm:min-h-[380px] lg:min-h-[440px]">
            <img
              src={HERO_IMG}
              alt="Smartphone on desk tripod paired with monitor"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0D11]/55 via-transparent to-transparent"
            />
          </div>
        </div>
      </section>

      {/* Role Selector Band */}
      <section className="mt-16 grid grid-cols-1 gap-6 border-t border-[#262C3A] pt-12 md:grid-cols-2 lg:gap-10">
        <button
          type="button"
          onClick={() => onNavigate('pc')}
          className="group flex cursor-pointer flex-col justify-between rounded-xl border border-[#262C3A] bg-[#13161D] p-7 text-left transition-colors hover:border-[#3B82F6]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <div>
            <div className="flex items-center justify-between">
              <Monitor className="h-5 w-5 text-[#3B82F6]" aria-hidden="true" />
              <ArrowRight
                className="h-4 w-4 text-[#94A0B8] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#F2F4F8]"
                aria-hidden="true"
              />
            </div>
            <h2 className="mt-5 text-xl font-semibold text-[#F2F4F8]">
              {t.home.rolePcTitle}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#94A0B8]">
              {t.home.rolePcDesc}
            </p>
          </div>
          <span className="mt-6 text-sm font-medium text-[#3B82F6]">
            {t.home.openPcBtn}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('phone')}
          className="group flex cursor-pointer flex-col justify-between rounded-xl border border-[#262C3A] bg-[#13161D] p-7 text-left transition-colors hover:border-[#3B82F6]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <div>
            <div className="flex items-center justify-between">
              <Smartphone className="h-5 w-5 text-[#E5484D]" aria-hidden="true" />
              <ArrowRight
                className="h-4 w-4 text-[#94A0B8] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#F2F4F8]"
                aria-hidden="true"
              />
            </div>
            <h2 className="mt-5 text-xl font-semibold text-[#F2F4F8]">
              {t.home.rolePhoneTitle}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#94A0B8]">
              {t.home.rolePhoneDesc}
            </p>
          </div>
          <span className="mt-6 text-sm font-medium text-[#F2F4F8]">
            {t.home.openPhoneBtn}
          </span>
        </button>
      </section>

      {/* Four Connection Methods */}
      <section className="mt-20 border-t border-[#262C3A] pt-14">
        <div className="max-w-2xl">
          <h2
            className="text-2xl font-semibold tracking-tight text-[#F2F4F8] sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            {t.home.methodsTitle}
          </h2>
          <p className="mt-3 text-base text-[#94A0B8]">
            {t.home.methodsSubtitle}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {methods.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.index}
                className="border-t border-[#262C3A] pt-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tabular-nums text-[#94A0B8]">
                    {item.index}
                  </span>
                  <Icon className="h-4 w-4 text-[#94A0B8]" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#F2F4F8]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A0B8]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Lens & Control Craft Section */}
      <section className="mt-20 grid grid-cols-1 items-center gap-10 border-t border-[#262C3A] pt-14 lg:grid-cols-12 lg:gap-12">
        <div className="overflow-hidden rounded-xl border border-[#262C3A] bg-[#13161D] lg:col-span-6">
          <img
            src={LENS_IMG}
            alt="Precision multi-lens smartphone camera detail"
            referrerPolicy="no-referrer"
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
        <div className="space-y-8 lg:col-span-6">
          <div>
            <div className="flex items-center gap-2.5 text-[#F2F4F8]">
              <Smartphone className="h-4 w-4 text-[#E5484D]" aria-hidden="true" />
              <h3 className="text-xl font-semibold">
                {t.home.featureControlTitle}
              </h3>
            </div>
            <p className="mt-2.5 max-w-[54ch] text-sm leading-relaxed text-[#94A0B8]">
              {t.home.featureControlDesc}
            </p>
          </div>
          <div className="border-t border-[#262C3A] pt-8">
            <div className="flex items-center gap-2.5 text-[#F2F4F8]">
              <Sliders className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
              <h3 className="text-xl font-semibold">
                {t.home.featureFiltersTitle}
              </h3>
            </div>
            <p className="mt-2.5 max-w-[54ch] text-sm leading-relaxed text-[#94A0B8]">
              {t.home.featureFiltersDesc}
            </p>
          </div>
        </div>
      </section>

      <footer className="mt-20 border-t border-[#262C3A] pt-8 text-xs text-[#94A0B8]">
        <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
          <span>{t.home.footerNote}</span>
          <span>UZ · EN · RU</span>
        </div>
      </footer>
    </main>
  );
}
