import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bluetooth,
  Check,
  Copy,
  Download,
  ExternalLink,
  FlipHorizontal,
  Mail,
  Maximize2,
  Minimize2,
  Monitor,
  PhoneOff,
  QrCode,
  Server,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CapturedPhoto,
  ClientMessage,
  EmailInviteResponse,
  Language,
  PendingJoinRequest,
  ServerListing,
  ServerMessage,
  StreamMeta,
} from '../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';
import { isWebBluetoothSupported, requestNearbyBluetoothDevice } from '../lib/bluetooth.ts';
import { QrCodeBox } from './QrCodeBox.tsx';

type PcTab = 'qr' | 'server' | 'bluetooth' | 'email';

interface PcStudioViewProps {
  t: Translations;
  lang: Language;
  socketStatus: 'connecting' | 'connected' | 'reconnecting';
  appUrl: string;
  send: (msg: ClientMessage) => boolean;
  lastMessage: { seq: number; msg: ServerMessage } | null;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PcStudioView({
  t,
  lang,
  socketStatus,
  appUrl,
  send,
  lastMessage,
}: PcStudioViewProps) {
  const [serverNameInput, setServerNameInput] = useState<string>(() => {
    try {
      return localStorage.getItem('lenzlink_pc_name') || '';
    } catch {
      return '';
    }
  });
  const [activeServer, setActiveServer] = useState<ServerListing | null>(null);
  const [tab, setTab] = useState<PcTab>('qr');
  const [autoApproveQr, setAutoApproveQr] = useState(true);
  const [bluetoothDiscoverable, setBluetoothDiscoverable] = useState(true);
  const [btScanning, setBtScanning] = useState(false);
  const [btDeviceName, setBtDeviceName] = useState<string | null>(null);
  const [btStatusMsg, setBtStatusMsg] = useState<string | null>(null);

  // Pairing & live state
  const [pendingRequest, setPendingRequest] = useState<PendingJoinRequest | null>(null);
  const [pairedDevice, setPairedDevice] = useState<{
    deviceName: string;
    method: PendingJoinRequest['method'];
  } | null>(null);
  const [streamMeta, setStreamMeta] = useState<StreamMeta>({
    state: 'idle',
    mode: 'video',
    filter: 'none',
    brightness: 100,
    contrast: 100,
    cameraFacing: 'environment',
    startedAt: null,
    transport: 'webrtc',
  });
  const [relayFrameUrl, setRelayFrameUrl] = useState<string | null>(null);
  const [webrtcActive, setWebrtcActive] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Email invite state
  const [emailInput, setEmailInput] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailResult, setEmailResult] = useState<EmailInviteResponse | null>(null);

  // Received photos gallery
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [lightboxPhoto, setLightboxPhoto] = useState<CapturedPhoto | null>(null);

  const monitorRef = useRef<HTMLDivElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const activeServerRef = useRef<ServerListing | null>(null);
  const btSupported = useMemo(() => isWebBluetoothSupported(), []);

  const [customBaseUrl, setCustomBaseUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('lenzlink_base_url') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    activeServerRef.current = activeServer;
  }, [activeServer]);

  const effectiveBaseUrl = useMemo(() => {
    const manual = customBaseUrl.trim().replace(/\/+$/, '');
    if (manual && /^https?:\/\//i.test(manual)) return manual;
    const raw = (appUrl || window.location.origin).replace(/\/+$/, '');
    return raw.includes('://ais-dev-')
      ? raw.replace('://ais-dev-', '://ais-pre-')
      : raw;
  }, [appUrl, customBaseUrl]);

  const inviteUrl = useMemo(() => {
    if (!activeServer) return '';
    return `${effectiveBaseUrl}/join/${encodeURIComponent(activeServer.code)}`;
  }, [activeServer, effectiveBaseUrl]);

  const handleShareLink = useCallback(async () => {
    if (!inviteUrl || !activeServer) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t.brand,
          text: `${activeServer.name} (${activeServer.code})`,
          url: inviteUrl,
        });
        return;
      } catch {
        // User cancelled or share blocked, fall back to copy
      }
    }
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedKey('link');
      window.setTimeout(() => setCopiedKey((prev) => (prev === 'link' ? null : prev)), 1800);
    } catch {
      // ignore
    }
  }, [activeServer, inviteUrl, t.brand]);

  const copyText = useCallback(async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  }, []);

  const cleanupPeerConnection = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    setWebrtcActive(false);
    setRelayFrameUrl(null);
  }, []);

  const resetPairState = useCallback(() => {
    cleanupPeerConnection();
    setPairedDevice(null);
    setStreamMeta({
      state: 'idle',
      mode: 'video',
      filter: 'none',
      brightness: 100,
      contrast: 100,
      cameraFacing: 'environment',
      startedAt: null,
      transport: 'webrtc',
    });
    setElapsedSec(0);
  }, [cleanupPeerConnection]);

  // Re-register active PC server if socket reconnects
  useEffect(() => {
    if (socketStatus === 'connected' && activeServerRef.current) {
      send({
        type: 'register:pc',
        name: activeServerRef.current.name,
        preferredCode: activeServerRef.current.code,
        bluetoothDiscoverable: activeServerRef.current.bluetoothDiscoverable,
        autoApproveQr: activeServerRef.current.autoApproveQr,
      });
    }
  }, [socketStatus, send]);

  // Clean up peer connection & server on unmount
  useEffect(() => {
    return () => {
      cleanupPeerConnection();
      send({ type: 'pc:close-server' });
    };
  }, [cleanupPeerConnection, send]);

  // Track elapsed timer while live
  useEffect(() => {
    if (streamMeta.state !== 'live' || !streamMeta.startedAt) {
      if (streamMeta.state === 'idle' || streamMeta.state === 'stopped') {
        setElapsedSec(0);
      }
      return;
    }
    const update = () => {
      const diff = Math.max(0, Math.floor((Date.now() - (streamMeta.startedAt || Date.now())) / 1000));
      setElapsedSec(diff);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [streamMeta.state, streamMeta.startedAt]);

  // Handle fullscreen change
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Process signaling messages
  useEffect(() => {
    if (!lastMessage) return;
    const msg = lastMessage.msg;

    switch (msg.type) {
      case 'pc:registered': {
        setActiveServer(msg.server);
        setAutoApproveQr(msg.server.autoApproveQr);
        setBluetoothDiscoverable(msg.server.bluetoothDiscoverable);
        break;
      }

      case 'pc:join-request': {
        setPendingRequest(msg.request);
        break;
      }

      case 'pc:join-request-cancelled': {
        setPendingRequest((prev) => (prev?.requestId === msg.requestId ? null : prev));
        break;
      }

      case 'pair:approved': {
        setPendingRequest(null);
        setPairedDevice({ deviceName: msg.deviceName, method: msg.method });
        break;
      }

      case 'pair:disconnected': {
        resetPairState();
        break;
      }

      case 'webrtc:offer': {
        const handleOffer = async () => {
          cleanupPeerConnection();
          const pc = new RTCPeerConnection(RTC_CONFIG);
          pcRef.current = pc;

          pc.onicecandidate = (event) => {
            if (event.candidate) {
              send({ type: 'webrtc:ice', candidate: event.candidate.toJSON() });
            }
          };

          pc.ontrack = (event) => {
            const [remoteStream] = event.streams;
            if (remoteVideoRef.current && remoteStream) {
              remoteVideoRef.current.srcObject = remoteStream;
              remoteVideoRef.current
                .play()
                .then(() => setWebrtcActive(true))
                .catch(() => setWebrtcActive(true));
            }
          };

          pc.onconnectionstatechange = () => {
            if (pc.connectionState === 'connected') {
              setWebrtcActive(true);
            } else if (
              pc.connectionState === 'failed' ||
              pc.connectionState === 'disconnected' ||
              pc.connectionState === 'closed'
            ) {
              setWebrtcActive(false);
            }
          };

          await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          send({ type: 'webrtc:answer', sdp: answer });
        };

        handleOffer().catch(() => {
          setWebrtcActive(false);
        });
        break;
      }

      case 'webrtc:ice': {
        if (pcRef.current && msg.candidate) {
          pcRef.current
            .addIceCandidate(new RTCIceCandidate(msg.candidate))
            .catch(() => undefined);
        }
        break;
      }

      case 'stream:state': {
        setStreamMeta(msg.meta);
        if (msg.meta.state === 'stopped' || msg.meta.state === 'idle') {
          setRelayFrameUrl(null);
        }
        break;
      }

      case 'stream:frame': {
        setStreamMeta(msg.meta);
        setRelayFrameUrl(msg.dataUrl);
        break;
      }

      case 'photo:captured': {
        setPhotos((prev) => {
          if (prev.some((p) => p.id === msg.photo.id)) return prev;
          return [msg.photo, ...prev].slice(0, 30);
        });
        break;
      }
    }
  }, [lastMessage, send, cleanupPeerConnection, resetPairState]);

  const handleCreateOrUpdateServer = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = serverNameInput.trim() || 'LenzLink PC';
    try {
      localStorage.setItem('lenzlink_pc_name', cleanName);
    } catch {
      // ignore storage errors
    }

    if (activeServer) {
      send({
        type: 'pc:update',
        name: cleanName,
        bluetoothDiscoverable,
        autoApproveQr,
      });
    } else {
      send({
        type: 'register:pc',
        name: cleanName,
        bluetoothDiscoverable,
        autoApproveQr,
      });
    }
  };

  const handleCloseServer = () => {
    send({ type: 'pc:close-server' });
    setActiveServer(null);
    setPendingRequest(null);
    setEmailResult(null);
    resetPairState();
  };

  const handleToggleAutoApproveQr = (next: boolean) => {
    setAutoApproveQr(next);
    if (activeServer) {
      send({ type: 'pc:update', autoApproveQr: next });
    }
  };

  const handleToggleBluetoothDiscoverable = (next: boolean) => {
    setBluetoothDiscoverable(next);
    if (activeServer) {
      send({ type: 'pc:update', bluetoothDiscoverable: next });
    }
  };

  const handleBluetoothScan = async () => {
    setBtStatusMsg(null);
    if (!btSupported) {
      setBtStatusMsg(t.pc.bluetoothUnsupported);
      return;
    }
    setBtScanning(true);
    const res = await requestNearbyBluetoothDevice();
    setBtScanning(false);
    if (res.ok && res.device) {
      setBtDeviceName(res.device.name);
      handleToggleBluetoothDiscoverable(true);
    } else if (res.reason === 'unsupported') {
      setBtStatusMsg(t.pc.bluetoothUnsupported);
    } else if (res.reason === 'error' && res.message) {
      setBtStatusMsg(res.message);
    }
  };

  const handleJoinResponse = (approved: boolean) => {
    if (!pendingRequest) return;
    send({
      type: 'pc:join-response',
      requestId: pendingRequest.requestId,
      approved,
    });
    setPendingRequest(null);
  };

  const handleSendEmailInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeServer) return;
    setEmailError(null);
    setEmailResult(null);

    const trimmed = emailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setEmailError(t.pc.emailInvalid);
      return;
    }

    setEmailSending(true);
    try {
      const res = await fetch('/api/invite/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmed,
          code: activeServer.code,
          serverName: activeServer.name,
          lang,
        }),
      });
      const data = (await res.json()) as EmailInviteResponse;
      if (!res.ok) {
        setEmailError(data.error || t.pc.emailInvalid);
      } else {
        setEmailResult(data);
      }
    } catch {
      setEmailError(t.pc.emailInvalid);
    } finally {
      setEmailSending(false);
    }
  };

  const handleDownloadSnapshot = () => {
    const filename = `lenzlink-frame-${Date.now()}.jpg`;
    if (webrtcActive && remoteVideoRef.current && remoteVideoRef.current.videoWidth > 0) {
      const video = remoteVideoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      if (mirror) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL('image/jpeg', 0.92);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      return;
    }

    if (relayFrameUrl) {
      const a = document.createElement('a');
      a.href = relayFrameUrl;
      a.download = filename;
      a.click();
    }
  };

  const handleToggleFullscreen = async () => {
    const el = monitorRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
    } else {
      await el.requestFullscreen?.().catch(() => undefined);
    }
  };

  const handleDownloadPhoto = (photo: CapturedPhoto) => {
    const a = document.createElement('a');
    a.href = photo.dataUrl;
    a.download = `lenzlink-photo-${photo.timestamp}.jpg`;
    a.click();
  };

  const hasVisualFeed =
    pairedDevice !== null &&
    (streamMeta.state === 'live' || streamMeta.state === 'paused') &&
    (webrtcActive || Boolean(relayFrameUrl));

  const pcTabs: Array<{ id: PcTab; label: string; icon: typeof QrCode }> = [
    { id: 'qr', label: t.pc.tabs.qr, icon: QrCode },
    { id: 'server', label: t.pc.tabs.server, icon: Server },
    { id: 'bluetooth', label: t.pc.tabs.bluetooth, icon: Bluetooth },
    { id: 'email', label: t.pc.tabs.email, icon: Mail },
  ];

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Compact Page Heading */}
      <div className="mb-6 flex flex-col justify-between gap-2 border-b border-[#262C3A] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F2F4F8]">
            {t.pc.title}
          </h1>
          <p className="mt-1 text-sm text-[#94A0B8]">{t.pc.subtitle}</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#94A0B8]">
          <span>
            {socketStatus === 'connected'
              ? t.common.connected
              : t.common.reconnecting}
          </span>
          {activeServer && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#F2F4F8]">
                {activeServer.code}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Main 12-Col Studio Split */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left: Live Monitor + Incoming Photos */}
        <div className="space-y-6 lg:col-span-8">
          <div
            ref={monitorRef}
            className="overflow-hidden rounded-xl border border-[#262C3A] bg-[#07090C]"
          >
            {/* Monitor Canvas */}
            <div className="relative aspect-video w-full bg-[#07090C]">
              {/* WebRTC video element */}
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-contain transition-opacity duration-200 ${
                  webrtcActive && (streamMeta.state === 'live' || streamMeta.state === 'paused')
                    ? 'opacity-100'
                    : 'pointer-events-none opacity-0'
                } ${mirror ? 'scale-x-[-1]' : ''}`}
              />

              {/* WebSocket relay fallback frame */}
              {!webrtcActive &&
                relayFrameUrl &&
                (streamMeta.state === 'live' || streamMeta.state === 'paused') && (
                  <img
                    src={relayFrameUrl}
                    alt="Live phone camera stream"
                    className={`absolute inset-0 h-full w-full object-contain ${
                      mirror ? 'scale-x-[-1]' : ''
                    }`}
                  />
                )}

              {/* Empty / waiting / stopped / paused overlay */}
              {!pairedDevice && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                  <Monitor className="h-10 w-10 text-[#475569]" aria-hidden="true" />
                  <h2 className="mt-4 text-lg font-medium text-[#F2F4F8]">
                    {t.pc.waitingPhoneTitle}
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-[#94A0B8]">
                    {t.pc.waitingPhoneHint}
                  </p>
                </div>
              )}

              {pairedDevice && streamMeta.state === 'idle' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0D11]/90 p-8 text-center">
                  <p className="text-base font-medium text-[#F2F4F8]">
                    {pairedDevice.deviceName}
                  </p>
                  <p className="mt-2 text-sm text-[#94A0B8]">
                    {t.pc.idleOverlay}
                  </p>
                </div>
              )}

              {pairedDevice && streamMeta.state === 'stopped' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0D11]/90 p-8 text-center">
                  <p className="text-base font-medium text-[#F2F4F8]">
                    {t.pc.stoppedOverlay}
                  </p>
                  <p className="mt-2 text-sm text-[#94A0B8]">
                    {t.pc.idleOverlay}
                  </p>
                </div>
              )}

              {pairedDevice && streamMeta.state === 'paused' && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#0B0D11]/60 backdrop-blur-[2px]">
                  <span className="rounded-lg bg-[#0B0D11]/85 px-4 py-2 text-sm font-medium text-[#F2F4F8]">
                    {t.pc.pausedOverlay}
                  </span>
                </div>
              )}

              {/* Minimal live scrim metadata when streaming */}
              {pairedDevice && (streamMeta.state === 'live' || streamMeta.state === 'paused') && (
                <div className="pointer-events-none absolute left-4 right-4 top-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 rounded-md bg-[#0B0D11]/75 px-3 py-1.5 text-xs font-medium text-[#F2F4F8] backdrop-blur-sm">
                    {streamMeta.state === 'live' && (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-[#E5484D]"
                      />
                    )}
                    <span>{t.common.stateLabels[streamMeta.state]}</span>
                    {streamMeta.state === 'live' && (
                      <>
                        <span aria-hidden="true" className="text-[#94A0B8]">·</span>
                        <span className="font-mono tabular-nums">
                          {formatTimer(elapsedSec)}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="rounded-md bg-[#0B0D11]/75 px-3 py-1.5 text-xs text-[#CBD5E1] backdrop-blur-sm">
                    <span>{t.common.filterLabels[streamMeta.filter]}</span>
                    <span aria-hidden="true" className="mx-1.5 text-[#64748B]">·</span>
                    <span>
                      {webrtcActive ? t.pc.transportWebrtc : t.pc.transportRelay}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* PC Monitor Utility Bar — STRICTLY NO Start / Pause / Stop buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#262C3A] bg-[#13161D] px-4 py-3">
              <div className="min-w-0 text-xs text-[#94A0B8]">
                {pairedDevice ? (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-medium text-[#F2F4F8]">
                      {pairedDevice.deviceName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.common.methodLabels[pairedDevice.method]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.pc.phoneOnlyNotice}</span>
                  </div>
                ) : (
                  <span>{t.pc.phoneOnlyNotice}</span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMirror((m) => !m)}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-xs font-medium transition-colors ${
                    mirror
                      ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#93C5FD]'
                      : 'border-[#262C3A] bg-[#1B1F29] text-[#CBD5E1] hover:text-[#F2F4F8]'
                  }`}
                >
                  <FlipHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.pc.mirrorBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSnapshot}
                  disabled={!hasVisualFeed}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#262C3A] bg-[#1B1F29] px-3 text-xs font-medium text-[#CBD5E1] transition-colors hover:text-[#F2F4F8] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.pc.snapshotBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#262C3A] bg-[#1B1F29] px-3 text-xs font-medium text-[#CBD5E1] transition-colors hover:text-[#F2F4F8]"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {isFullscreen ? t.pc.exitFullscreenBtn : t.pc.fullscreenBtn}
                  </span>
                </button>
                {pairedDevice && (
                  <button
                    type="button"
                    onClick={() => {
                      send({ type: 'pair:disconnect' });
                      resetPairState();
                    }}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E5484D]/40 bg-[#E5484D]/10 px-3 text-xs font-medium text-[#FCA5A5] transition-colors hover:bg-[#E5484D]/20"
                  >
                    <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.pc.disconnectPhoneBtn}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Incoming Photos Gallery */}
          <section className="border-t border-[#262C3A] pt-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F2F4F8]">
                {t.pc.incomingPhotosTitle}
              </h2>
              {photos.length > 0 && (
                <span className="font-mono text-xs tabular-nums text-[#94A0B8]">
                  {photos.length}
                </span>
              )}
            </div>

            {photos.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#262C3A] bg-[#13161D]/50 px-5 py-8 text-center text-sm text-[#94A0B8]">
                {t.pc.incomingPhotosEmpty}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="group overflow-hidden rounded-lg border border-[#262C3A] bg-[#13161D]"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxPhoto(photo)}
                      className="block w-full cursor-pointer overflow-hidden"
                    >
                      <img
                        src={photo.dataUrl}
                        alt={`Captured photo ${photo.id}`}
                        className="aspect-[4/3] w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </button>
                    <div className="flex items-center justify-between px-3 py-2 text-xs text-[#94A0B8]">
                      <span>{t.common.filterLabels[photo.filter]}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownloadPhoto(photo)}
                          aria-label={t.common.download}
                          className="cursor-pointer text-[#CBD5E1] hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPhotos((prev) => prev.filter((item) => item.id !== photo.id))
                          }
                          aria-label={t.common.close}
                          className="cursor-pointer text-[#94A0B8] hover:text-[#F87171]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: Server Setup & 4 Pairing Methods */}
        <aside className="space-y-6 rounded-xl border border-[#262C3A] bg-[#13161D] p-5 sm:p-6 lg:col-span-4">
          {/* Named Server Creation / Editor */}
          <form onSubmit={handleCreateOrUpdateServer} className="space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="pc-server-name"
                className="text-sm font-medium text-[#F2F4F8]"
              >
                {t.pc.serverNameLabel}
              </label>
              {activeServer && (
                <button
                  type="button"
                  onClick={handleCloseServer}
                  className="cursor-pointer text-xs font-medium text-[#FCA5A5] hover:text-[#F87171]"
                >
                  {t.pc.closeServerBtn}
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <input
                id="pc-server-name"
                type="text"
                maxLength={48}
                value={serverNameInput}
                onChange={(e) => setServerNameInput(e.target.value)}
                placeholder={t.pc.serverNamePlaceholder}
                className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-[#262C3A] bg-[#0B0D11] px-3.5 text-sm text-[#F2F4F8] placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
              />
              <button
                type="submit"
                disabled={socketStatus !== 'connected'}
                className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-lg bg-[#3B82F6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {activeServer ? t.pc.updateServerBtn : t.pc.createServerBtn}
              </button>
            </div>
          </form>

          {/* Active Server Pairing Methods */}
          {activeServer ? (
            <div className="space-y-5 border-t border-[#262C3A] pt-5">
              {/* Join Code Headline Readout */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#94A0B8]">{t.pc.joinCodeLabel}</p>
                  <p className="mt-1 font-mono text-3xl font-semibold tracking-[0.18em] tabular-nums text-[#F2F4F8]">
                    {activeServer.code}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(activeServer.code, 'code')}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#262C3A] bg-[#1B1F29] px-3 text-xs font-medium text-[#F2F4F8] hover:bg-[#262C3A]"
                >
                  {copiedKey === 'code' ? (
                    <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKey === 'code' ? t.common.copied : t.common.copy}</span>
                </button>
              </div>

              {/* 4-Method Segmented Switcher */}
              <div
                role="tablist"
                className="grid grid-cols-2 gap-1 rounded-lg bg-[#0B0D11] p-1 sm:grid-cols-4 lg:grid-cols-2"
              >
                {pcTabs.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#1B1F29] text-[#F2F4F8]'
                          : 'text-[#94A0B8] hover:text-[#F2F4F8]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* QR Tab */}
              {tab === 'qr' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[#F2F4F8]">
                      {t.pc.qrTitle}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#94A0B8]">
                      {t.pc.qrHint}
                    </p>
                  </div>
                  <div className="flex justify-center py-1">
                    <QrCodeBox value={inviteUrl} size={204} label={activeServer.code} />
                  </div>

                  {/* Direct clickable invite URL + edit option */}
                  <div className="space-y-1.5 rounded-lg border border-[#262C3A] bg-[#0B0D11] p-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#94A0B8]">
                      <span>{t.pc.qrUrlLabel}</span>
                      <a
                        href={inviteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#60A5FA] hover:text-[#93C5FD]"
                      >
                        <span>{t.pc.qrOpenDirectBtn}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                    <p className="break-all font-mono text-[11px] text-[#E2E8F0]">
                      {inviteUrl}
                    </p>
                    <input
                      type="url"
                      value={customBaseUrl}
                      onChange={(e) => {
                        setCustomBaseUrl(e.target.value);
                        try {
                          localStorage.setItem('lenzlink_base_url', e.target.value);
                        } catch {
                          // ignore
                        }
                      }}
                      placeholder={effectiveBaseUrl}
                      aria-label={t.pc.qrUrlLabel}
                      className="mt-1 min-h-[34px] w-full rounded border border-[#262C3A] bg-[#13161D] px-2.5 font-mono text-[11px] text-[#CBD5E1] placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
                    />
                    <p className="text-[10px] text-[#64748B]">{t.pc.qrUrlHint}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => copyText(inviteUrl, 'link')}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#262C3A] bg-[#1B1F29] px-3 text-xs font-medium text-[#F2F4F8] transition-colors hover:bg-[#262C3A]"
                    >
                      {copiedKey === 'link' ? (
                        <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedKey === 'link' ? t.common.copied : t.pc.copyLinkBtn}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleShareLink}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#2563EB]"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.pc.qrShareBtn}</span>
                    </button>
                  </div>

                  <label className="flex cursor-pointer items-start gap-3 pt-1 text-xs text-[#94A0B8]">
                    <input
                      type="checkbox"
                      checked={autoApproveQr}
                      onChange={(e) => handleToggleAutoApproveQr(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#262C3A] accent-[#3B82F6]"
                    />
                    <span>
                      <span className="block font-medium text-[#F2F4F8]">
                        {t.pc.autoApproveQr}
                      </span>
                      <span className="mt-0.5 block leading-relaxed">
                        {t.pc.autoApproveQrHint}
                      </span>
                    </span>
                  </label>
                </div>
              )}

              {/* Server & Code Tab */}
              {tab === 'server' && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#F2F4F8]">
                    {t.pc.serverTabTitle}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#94A0B8]">
                    {t.pc.serverTabHint}
                  </p>
                  <div className="rounded-lg border border-[#262C3A] bg-[#0B0D11] p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[#94A0B8]">{t.pc.serverNameLabel}</span>
                      <span className="font-medium text-[#F2F4F8]">
                        {activeServer.name}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-[#262C3A] pt-2.5">
                      <span className="text-[#94A0B8]">{t.pc.joinCodeLabel}</span>
                      <span className="font-mono font-semibold tracking-wider tabular-nums text-[#F2F4F8]">
                        {activeServer.code}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Bluetooth Tab */}
              {tab === 'bluetooth' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[#F2F4F8]">
                      {t.pc.bluetoothTitle}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#94A0B8]">
                      {t.pc.bluetoothHint}
                    </p>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#262C3A] bg-[#0B0D11] px-3.5 py-3 text-xs font-medium text-[#F2F4F8]">
                    <span>{t.pc.bluetoothDiscoverableLabel}</span>
                    <input
                      type="checkbox"
                      checked={bluetoothDiscoverable}
                      onChange={(e) =>
                        handleToggleBluetoothDiscoverable(e.target.checked)
                      }
                      className="h-4 w-4 accent-[#3B82F6]"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleBluetoothScan}
                    disabled={btScanning}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60"
                  >
                    <Bluetooth className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {btScanning ? t.pc.bluetoothScanning : t.pc.bluetoothScanBtn}
                    </span>
                  </button>

                  {btDeviceName && (
                    <p className="text-xs text-[#93C5FD]">
                      {t.pc.bluetoothPairedLabel}:{' '}
                      <span className="font-semibold text-[#F2F4F8]">
                        {btDeviceName}
                      </span>
                    </p>
                  )}

                  {btStatusMsg && (
                    <p className="text-xs leading-relaxed text-[#FBBF24]">
                      {btStatusMsg}
                    </p>
                  )}

                  {!btSupported && !btStatusMsg && (
                    <p className="text-xs leading-relaxed text-[#94A0B8]">
                      {t.pc.bluetoothUnsupported}
                    </p>
                  )}

                  <p className="border-t border-[#262C3A] pt-3 text-xs leading-relaxed text-[#94A0B8]">
                    {t.pc.bluetoothNote}
                  </p>
                </div>
              )}

              {/* Email Tab (Works completely without SMTP secrets!) */}
              {tab === 'email' && (() => {
                const emailTarget = emailInput.trim();
                const fallbackSubject = `LenzLink: ${activeServer.name} (${activeServer.code})`;
                const fallbackBody = `${activeServer.name}\n${inviteUrl}\n\n${t.pc.joinCodeLabel}: ${activeServer.code}`;
                const gmailHref =
                  emailResult?.gmailUrl ||
                  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailTarget)}&su=${encodeURIComponent(fallbackSubject)}&body=${encodeURIComponent(fallbackBody)}`;
                const outlookHref =
                  emailResult?.outlookUrl ||
                  `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(emailTarget)}&subject=${encodeURIComponent(fallbackSubject)}&body=${encodeURIComponent(fallbackBody)}`;
                const mailtoHref =
                  emailResult?.mailtoUrl ||
                  `mailto:${encodeURIComponent(emailTarget)}?subject=${encodeURIComponent(fallbackSubject)}&body=${encodeURIComponent(fallbackBody)}`;

                return (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-semibold text-[#F2F4F8]">
                        {t.pc.emailTitle}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#94A0B8]">
                        {t.pc.emailHint}
                      </p>
                    </div>

                    <form onSubmit={handleSendEmailInvite} className="space-y-3">
                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder={t.pc.emailPlaceholder}
                        className="min-h-[44px] w-full rounded-lg border border-[#262C3A] bg-[#0B0D11] px-3.5 text-sm text-[#F2F4F8] placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={emailSending}
                        className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60"
                      >
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {emailSending ? t.pc.emailSending : t.pc.emailSendBtn}
                        </span>
                      </button>
                    </form>

                    {emailError && (
                      <p className="text-xs text-[#F87171]" role="alert">
                        {emailError}
                      </p>
                    )}

                    {/* Always-available zero-setup send buttons */}
                    <div className="space-y-2 rounded-lg border border-[#262C3A] bg-[#0B0D11] p-3.5 text-xs">
                      {emailResult && (
                        <p
                          className={`mb-2 ${
                            emailResult.sent ? 'text-[#4ADE80]' : 'text-[#CBD5E1]'
                          }`}
                        >
                          {emailResult.sent
                            ? t.pc.emailSentSmtp
                            : t.pc.emailReadyMailto}
                        </p>
                      )}

                      <a
                        href={gmailHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md bg-[#1B1F29] px-3 font-medium text-[#F2F4F8] transition-colors hover:bg-[#262C3A]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.pc.emailOpenGmail}</span>
                      </a>

                      <a
                        href={outlookHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md border border-[#262C3A] bg-[#13161D] px-3 font-medium text-[#F2F4F8] transition-colors hover:bg-[#1B1F29]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.pc.emailOpenOutlook}</span>
                      </a>

                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={mailtoHref}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border border-[#262C3A] px-2.5 font-medium text-[#CBD5E1] hover:text-white"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="truncate">{t.pc.emailOpenMailClient}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(emailResult?.body || fallbackBody, 'emailBody')
                          }
                          className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#262C3A] px-2.5 font-medium text-[#CBD5E1] hover:text-white"
                        >
                          {copiedKey === 'emailBody' ? (
                            <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span className="truncate">
                            {copiedKey === 'emailBody'
                              ? t.common.copied
                              : t.pc.emailCopyMessage}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="border-t border-[#262C3A] pt-5 text-sm leading-relaxed text-[#94A0B8]">
              {t.pc.serverTabHint}
            </div>
          )}
        </aside>
      </div>

      {/* Real-Time Approval Prompt Modal (Ha / Yo'q) */}
      {pendingRequest && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="approval-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-xl border border-[#262C3A] bg-[#13161D] p-6">
            <h2
              id="approval-title"
              className="text-lg font-semibold text-[#F2F4F8]"
            >
              {t.pc.approvalTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
              <strong className="font-semibold text-white">
                {pendingRequest.deviceName}
              </strong>{' '}
              {t.pc.approvalBody}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-[#262C3A] pt-3 text-xs text-[#94A0B8]">
              <span>{t.pc.approvalVia}</span>
              <span className="font-medium text-[#F2F4F8]">
                {t.common.methodLabels[pendingRequest.method]}
                {pendingRequest.bluetoothName
                  ? ` · ${pendingRequest.bluetoothName}`
                  : ''}
              </span>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleJoinResponse(false)}
                className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#262C3A] bg-[#1B1F29] px-4 text-sm font-semibold text-[#F2F4F8] transition-colors hover:bg-[#262C3A]"
              >
                <X className="h-4 w-4 text-[#F87171]" aria-hidden="true" />
                <span>{t.pc.approvalDeny}</span>
              </button>
              <button
                type="button"
                onClick={() => handleJoinResponse(true)}
                className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{t.pc.approvalAllow}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Photo Lightbox */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-xl border border-[#262C3A] bg-[#13161D]"
          >
            <img
              src={lightboxPhoto.dataUrl}
              alt="Captured preview"
              className="max-h-[75vh] w-full bg-black object-contain"
            />
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-[#94A0B8]">
                {t.common.filterLabels[lightboxPhoto.filter]}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPhoto(lightboxPhoto)}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md bg-[#3B82F6] px-3 text-xs font-semibold text-white hover:bg-[#2563EB]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{t.common.download}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(null)}
                  className="inline-flex min-h-[38px] cursor-pointer items-center rounded-md border border-[#262C3A] px-3 text-xs font-medium text-[#CBD5E1] hover:text-white"
                >
                  {t.common.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
