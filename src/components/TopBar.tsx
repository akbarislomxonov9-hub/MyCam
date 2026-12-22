import type { AppView, Language } from '../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';

interface TopBarProps {
  view: AppView;
  lang: Language;
  t: Translations;
  onNavigate: (view: AppView) => void;
  onChangeLang: (lang: Language) => void;
}

const LANGUAGES: Language[] = ['uz', 'en', 'ru'];

export function TopBar({
  view,
  lang,
  t,
  onNavigate,
  onChangeLang,
}: TopBarProps) {
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'home', label: t.nav.home },
    { id: 'pc', label: t.nav.pc },
    { id: 'phone', label: t.nav.phone },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#262C3A] bg-[#0B0D11]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="cursor-pointer whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-[#F2F4F8] transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded"
        >
          {t.brand}
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-4 sm:gap-7 overflow-x-auto no-scrollbar"
        >
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative cursor-pointer whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded ${
                  active
                    ? 'text-[#F2F4F8]'
                    : 'text-[#94A0B8] hover:text-[#F2F4F8]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-[-13px] left-0 right-0 h-[2px] bg-[#3B82F6]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Compact 3-language switcher */}
        <div
          role="group"
          aria-label="Language"
          className="flex shrink-0 items-center rounded-md bg-[#13161D] p-0.5 border border-[#262C3A]"
        >
          {LANGUAGES.map((code) => {
            const active = lang === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`cursor-pointer whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                  active
                    ? 'bg-[#262C3A] text-[#F2F4F8]'
                    : 'text-[#94A0B8] hover:text-[#F2F4F8]'
                }`}
              >
                {t.lang[code]}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
