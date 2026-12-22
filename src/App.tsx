import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppView,
  ConnectionMethod,
  Language,
  ServerListing,
  ServerMessage,
} from './shared/types.ts';
import { translations } from './i18n/translations.ts';
import { useSignalingSocket } from './lib/signaling.ts';
import { TopBar } from './components/TopBar.tsx';
import { LandingView } from './components/LandingView.tsx';
import { PcStudioView } from './components/PcStudioView.tsx';
import { PhoneStudioView } from './components/PhoneStudioView.tsx';

function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem('lenzlink_lang');
    if (saved === 'uz' || saved === 'en' || saved === 'ru') return saved;
  } catch {
    // ignore storage errors
  }
  return 'uz';
}

function parseDeepLink(): {
  view: AppView;
  code: string | null;
  method: ConnectionMethod | null;
} {
  const pathname = window.location.pathname;
  const pathMatch = pathname.match(/^\/join\/([A-Za-z0-9]{6})\/?$/);
  const params = new URLSearchParams(window.location.search);
  const modeParam = params.get('mode');
  const viaParam = params.get('via');

  const rawCode = pathMatch?.[1] || params.get('code') || '';
  const codeParam = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || null;

  if (pathMatch || modeParam === 'phone' || (codeParam && codeParam.length === 6)) {
    return {
      view: 'phone',
      code: codeParam && codeParam.length === 6 ? codeParam : null,
      method: viaParam === 'email' ? 'email' : 'qr',
    };
  }
  if (modeParam === 'pc') {
    return { view: 'pc', code: null, method: null };
  }
  return { view: 'home', code: null, method: null };
}

export default function App() {
  const [lang, setLang] = useState<Language>(getInitialLanguage);
  const initialRoute = useRef(parseDeepLink());
  const [view, setView] = useState<AppView>(initialRoute.current.view);
  const [deepLinkCode, setDeepLinkCode] = useState<string | null>(initialRoute.current.code);
  const [deepLinkMethod, setDeepLinkMethod] = useState<ConnectionMethod | null>(
    initialRoute.current.method
  );
  const [servers, setServers] = useState<ServerListing[]>([]);
  const [appUrl, setAppUrl] = useState<string>(() => window.location.origin);
  const [lastMessage, setLastMessage] = useState<{
    seq: number;
    msg: ServerMessage;
  } | null>(null);
  const seqRef = useRef(0);

  const handleSocketMessage = useCallback((msg: ServerMessage) => {
    if (msg.type === 'welcome' || msg.type === 'servers:list') {
      setServers(msg.servers);
    }
    seqRef.current += 1;
    setLastMessage({ seq: seqRef.current, msg });
  }, []);

  const { status: socketStatus, send } = useSignalingSocket(handleSocketMessage);

  // Sync <html lang> and persist preference
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('lenzlink_lang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  // Fetch server-configured canonical APP_URL (for QR codes & email invites)
  useEffect(() => {
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.appUrl && typeof data.appUrl === 'string') {
          setAppUrl(data.appUrl);
        }
      })
      .catch(() => undefined);
  }, []);

  const handleNavigate = (nextView: AppView) => {
    setView(nextView);
    if (nextView !== 'phone') {
      setDeepLinkCode(null);
      setDeepLinkMethod(null);
    }
    const url = new URL(window.location.href);
    url.pathname = '/';
    url.searchParams.delete('code');
    url.searchParams.delete('via');
    if (nextView === 'home') {
      url.searchParams.delete('mode');
    } else {
      url.searchParams.set('mode', nextView);
    }
    window.history.replaceState({}, '', url.toString());
  };

  const t = translations[lang];

  return (
    <div className="min-h-screen bg-[#0B0D11] text-[#F2F4F8]">
      <TopBar
        view={view}
        lang={lang}
        t={t}
        onNavigate={handleNavigate}
        onChangeLang={setLang}
      />

      {view === 'home' && (
        <LandingView
          t={t}
          activeServerCount={servers.length}
          onNavigate={handleNavigate}
        />
      )}

      {view === 'pc' && (
        <PcStudioView
          t={t}
          lang={lang}
          socketStatus={socketStatus}
          appUrl={appUrl}
          send={send}
          lastMessage={lastMessage}
        />
      )}

      {view === 'phone' && (
        <PhoneStudioView
          t={t}
          socketStatus={socketStatus}
          servers={servers}
          initialCode={deepLinkCode}
          initialMethod={deepLinkMethod}
          send={send}
          lastMessage={lastMessage}
        />
      )}
    </div>
  );
}
