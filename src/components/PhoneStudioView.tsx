import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bluetooth,
  Camera,
  Download,
  FlipHorizontal,
  Hash,
  LogOut,
  Pause,
  Play,
  QrCode,
  RefreshCw,
  Server,
  Square,
  SwitchCamera,
  Video,
} from 'lucide-react';
import type {
  CaptureMode,
  CapturedPhoto,
  ClientMessage,
  ConnectionMethod,
  FilterId,
  ServerListing,
  ServerMessage,
  StreamMeta,
  StreamState,
} from '../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';
import { FILTERS, getFilterCss } from '../lib/filters.ts';
import { isWebBluetoothSupported, requestNearbyBluetoothDevice } from '../lib/bluetooth.ts';
import { QrScannerPanel } from './QrScannerPanel.tsx';

type PhoneConnectTab = 'servers' | 'code' | 'scan' | 'bluetooth';

interface PhoneStudioViewProps {
  t: Translations;
  socketStatus: 'connecting' | 'connected' | 'reconnecting';
  servers: ServerListing[];
  initialCode?: string | null;
  initialMethod?: ConnectionMethod | null;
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

export function PhoneStudioView({
  t,
  socketStatus,
  servers,
  initialCode,
  initialMethod,
  send,
  lastMessage,
}: PhoneStudioViewProps) {
  const [deviceName, setDeviceName] = useState<string>(() => {
    try {
      return localStorage.getItem('lenzlink_phone_name') || '';
    } catch {
      return '';
    }
  });
  const [connectTab, setConnectTab] = useState<PhoneConnectTab>('servers');
  const [manualCode, setManualCode] = useState(initialCode || '');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [btScanning, setBtScanning] = useState(false);
  const [btDeviceName, setBtDeviceName] = useState<string | null>(null);
  const [btMessage, setBtMessage] = useState<string | null>(null);

  // Pairing states
  const [waitingApproval, setWaitingApproval] = useState<{
    code: string;
    serverName: string;
  } | null>(null);
  const [rejectedReason, setRejectedReason] = useState<
    'denied' | 'busy' | 'not_found' | 'closed' | null
  >(null);
  const [pairedServer, setPairedServer] = useState<{
    code: string;
    serverName: string;
  } | null>(null);

  // Camera & studio states
  const [streamState, setStreamState] = useState<StreamState>('idle');
  const [mode, setMode] = useState<CaptureMode>('video');
  const [filter, setFilter] = useState<FilterId>('none');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('environment');
  const [mirror, setMirror] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [usingVirtualFeed, setUsingVirtualFeed] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [transport, setTransport] = useState<'webrtc' | 'relay'>('webrtc');
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const autoJoinAttemptedRef = useRef(false);
  const rawVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const relayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rawStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const renderRafRef = useRef<number | null>(null);
  const virtualTickRef = useRef<number>(0);
  const relayTimerRef = useRef<number | null>(null);

  const streamStateRef = useRef<StreamState>('idle');
  const filterRef = useRef<FilterId>('none');
  const brightnessRef = useRef<number>(100);
  const contrastRef = useRef<number>(100);
  const mirrorRef = useRef<boolean>(false);
  const modeRef = useRef<CaptureMode>('video');
  const usingVirtualRef = useRef<boolean>(false);
  const cameraFacingRef = useRef<'user' | 'environment'>('environment');
  const startedAtRef = useRef<number | null>(null);
  const transportRef = useRef<'webrtc' | 'relay'>('webrtc');
  const webrtcConnectedRef = useRef<boolean>(false);

  const btSupported = useMemo(() => isWebBluetoothSupported(), []);

  useEffect(() => {
    streamStateRef.current = streamState;
    filterRef.current = filter;
    brightnessRef.current = brightness;
    contrastRef.current = contrast;
    mirrorRef.current = mirror;
    modeRef.current = mode;
    usingVirtualRef.current = usingVirtualFeed;
    cameraFacingRef.current = cameraFacing;
    startedAtRef.current = startedAt;
    transportRef.current = transport;
  }, [
    streamState,
    filter,
    brightness,
    contrast,
    mirror,
    mode,
    usingVirtualFeed,
    cameraFacing,
    startedAt,
    transport,
  ]);

  const buildMeta = useCallback((): StreamMeta => {
    return {
      state: streamStateRef.current,
      mode: modeRef.current,
      filter: filterRef.current,
      brightness: brightnessRef.current,
      contrast: contrastRef.current,
      cameraFacing: cameraFacingRef.current,
      startedAt: startedAtRef.current,
      transport: transportRef.current,
      usingVirtualFeed: usingVirtualRef.current,
    };
  }, []);

  const pushState = useCallback(
    (overrides?: Partial<StreamMeta>) => {
      const meta: StreamMeta = { ...buildMeta(), ...overrides };
      send({ type: 'stream:state', meta });
    },
    [buildMeta, send]
  );

  // Clean up media & WebRTC
  const stopCameraTracks = useCallback(() => {
    if (renderRafRef.current !== null) {
      cancelAnimationFrame(renderRafRef.current);
      renderRafRef.current = null;
    }
    if (rawStreamRef.current) {
      for (const track of rawStreamRef.current.getTracks()) {
        track.stop();
      }
      rawStreamRef.current = null;
    }
    if (rawVideoRef.current) {
      rawVideoRef.current.srcObject = null;
    }
  }, []);

  const stopRelayLoop = useCallback(() => {
    if (relayTimerRef.current !== null) {
      window.clearInterval(relayTimerRef.current);
      relayTimerRef.current = null;
    }
  }, []);

  const closePeer = useCallback(() => {
    stopRelayLoop();
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    webrtcConnectedRef.current = false;
  }, [stopRelayLoop]);

  // Canvas render loop (applies chosen live filter + brightness + contrast)
  const startRenderLoop = useCallback(() => {
    if (renderRafRef.current !== null) {
      cancelAnimationFrame(renderRafRef.current);
    }

    const drawFrame = () => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const cssFilter = getFilterCss(
            filterRef.current,
            brightnessRef.current,
            contrastRef.current
          );
          const video = rawVideoRef.current;

          if (!usingVirtualRef.current && video && video.readyState >= 2) {
            const targetW = Math.min(video.videoWidth || 960, 960);
            const targetH = Math.round(
              targetW * ((video.videoHeight || 540) / (video.videoWidth || 960))
            );
            if (canvas.width !== targetW || canvas.height !== targetH) {
              canvas.width = targetW;
              canvas.height = targetH;
            }
            ctx.save();
            ctx.filter = cssFilter;
            if (mirrorRef.current) {
              ctx.translate(canvas.width, 0);
              ctx.scale(-1, 1);
            }
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            ctx.restore();
          } else if (usingVirtualRef.current) {
            if (canvas.width !== 960 || canvas.height !== 540) {
              canvas.width = 960;
              canvas.height = 540;
            }
            virtualTickRef.current += 0.025;
            const tVal = virtualTickRef.current;
            ctx.save();
            ctx.filter = cssFilter;
            const grad = ctx.createLinearGradient(0, 0, 960, 540);
            grad.addColorStop(0, '#172033');
            grad.addColorStop(0.5, '#1F2D4A');
            grad.addColorStop(1, '#121826');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 960, 540);

            // Moving aperture geometry to show real-time filter & motion response
            const cx = 480 + Math.sin(tVal) * 110;
            const cy = 270 + Math.cos(tVal * 0.8) * 50;
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, 88, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = 'rgba(59, 130, 246, 0.35)';
            ctx.beginPath();
            ctx.arc(cx, cy, 38, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(242, 244, 248, 0.9)';
            ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('LenzLink Test Feed', 480, 260);
            ctx.fillStyle = 'rgba(148, 160, 184, 0.9)';
            ctx.font = '500 16px "JetBrains Mono", monospace';
            ctx.fillText(new Date().toLocaleTimeString(), 480, 294);
            ctx.restore();
          }
        }
      }

      renderRafRef.current = requestAnimationFrame(drawFrame);
    };

    renderRafRef.current = requestAnimationFrame(drawFrame);
  }, []);

  const initCamera = useCallback(
    async (facing: 'user' | 'environment') => {
      setCameraError(null);
      setUsingVirtualFeed(false);
      usingVirtualRef.current = false;

      if (rawStreamRef.current) {
        for (const track of rawStreamRef.current.getTracks()) track.stop();
        rawStreamRef.current = null;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(t.phone.cameraPermissionError);
        return false;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        rawStreamRef.current = stream;
        if (rawVideoRef.current) {
          rawVideoRef.current.srcObject = stream;
          await rawVideoRef.current.play().catch(() => undefined);
        }
        startRenderLoop();
        return true;
      } catch {
        setCameraError(t.phone.cameraPermissionError);
        return false;
      }
    },
    [startRenderLoop, t.phone.cameraPermissionError]
  );

  // Start WebRTC offer + automatic WebSocket relay fallback if ICE doesn't connect fast
  const startBroadcastSession = useCallback(async () => {
    closePeer();
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    // 1. Always try real WebRTC P2P first using filtered canvas stream
    try {
      const filteredStream = canvas.captureStream(24);
      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      for (const track of filteredStream.getTracks()) {
        pc.addTrack(track, filteredStream);
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          send({ type: 'webrtc:ice', candidate: event.candidate.toJSON() });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          webrtcConnectedRef.current = true;
          setTransport('webrtc');
          transportRef.current = 'webrtc';
          pushState({ transport: 'webrtc' });
        } else if (
          pc.connectionState === 'failed' ||
          pc.connectionState === 'disconnected'
        ) {
          webrtcConnectedRef.current = false;
          setTransport('relay');
          transportRef.current = 'relay';
          pushState({ transport: 'relay' });
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      send({ type: 'webrtc:offer', sdp: offer });
    } catch {
      webrtcConnectedRef.current = false;
      setTransport('relay');
      transportRef.current = 'relay';
    }

    // 2. Reliable relay frame loop whenever WebRTC isn't connected yet
    relayTimerRef.current = window.setInterval(() => {
      if (streamStateRef.current !== 'live') return;
      if (webrtcConnectedRef.current) return;
      const src = previewCanvasRef.current;
      if (!src || src.width === 0 || src.height === 0) return;

      if (!relayCanvasRef.current) {
        relayCanvasRef.current = document.createElement('canvas');
      }
      const rCanvas = relayCanvasRef.current;
      const w = 640;
      const h = Math.round((src.height / src.width) * w);
      if (rCanvas.width !== w || rCanvas.height !== h) {
        rCanvas.width = w;
        rCanvas.height = h;
      }
      const ctx = rCanvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(src, 0, 0, w, h);
      const dataUrl = rCanvas.toDataURL('image/jpeg', 0.62);
      setTransport('relay');
      transportRef.current = 'relay';
      send({
        type: 'stream:frame',
        dataUrl,
        width: w,
        height: h,
        meta: { ...buildMeta(), transport: 'relay' },
      });
    }, 110);
  }, [buildMeta, closePeer, pushState, send]);

  // Open camera once paired
  useEffect(() => {
    if (!pairedServer) {
      closePeer();
      stopCameraTracks();
      return;
    }
    initCamera(cameraFacing);
  }, [pairedServer, cameraFacing, initCamera, closePeer, stopCameraTracks]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      closePeer();
      stopCameraTracks();
    };
  }, [closePeer, stopCameraTracks]);

  // Sync live elapsed timer on phone
  useEffect(() => {
    if (streamState !== 'live' || !startedAt) {
      if (streamState === 'idle' || streamState === 'stopped') setElapsedSec(0);
      return;
    }
    const tick = () => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [streamState, startedAt]);

  // Notify PC when filter / mode / brightness / contrast changes while paired
  useEffect(() => {
    if (!pairedServer) return;
    pushState();
  }, [pairedServer, filter, brightness, contrast, mode, pushState]);

  const requestJoin = useCallback(
    (code: string, method: ConnectionMethod, extraBtName?: string) => {
      const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (normalized.length !== 6) {
        setCodeError(t.phone.codeInvalid);
        return;
      }
      setCodeError(null);
      setRejectedReason(null);

      const finalName = deviceName.trim() || 'Smartphone';
      try {
        localStorage.setItem('lenzlink_phone_name', finalName);
      } catch {
        // ignore storage errors
      }

      send({
        type: 'phone:request-join',
        code: normalized,
        deviceName: finalName,
        method,
        bluetoothName: extraBtName || btDeviceName || undefined,
      });
    },
    [btDeviceName, deviceName, send, t.phone.codeInvalid]
  );

  // Auto-join from QR / email deep link (?mode=phone&code=XXXXXX)
  useEffect(() => {
    if (
      socketStatus === 'connected' &&
      initialCode &&
      initialCode.length === 6 &&
      !autoJoinAttemptedRef.current &&
      !pairedServer
    ) {
      autoJoinAttemptedRef.current = true;
      requestJoin(initialCode, initialMethod || 'qr');
    }
  }, [socketStatus, initialCode, initialMethod, pairedServer, requestJoin]);

  // Handle signaling messages
  useEffect(() => {
    if (!lastMessage) return;
    const msg = lastMessage.msg;

    switch (msg.type) {
      case 'phone:waiting-approval': {
        setWaitingApproval({ code: msg.code, serverName: msg.serverName });
        setRejectedReason(null);
        break;
      }

      case 'pair:approved': {
        setWaitingApproval(null);
        setRejectedReason(null);
        setPairedServer({ code: msg.code, serverName: msg.serverName });
        setStreamState('idle');
        setStartedAt(null);
        break;
      }

      case 'pair:rejected': {
        setWaitingApproval(null);
        setRejectedReason(msg.reason);
        break;
      }

      case 'pair:disconnected': {
        closePeer();
        stopCameraTracks();
        setPairedServer(null);
        setWaitingApproval(null);
        setStreamState('idle');
        setStartedAt(null);
        break;
      }

      case 'webrtc:answer': {
        if (pcRef.current) {
          pcRef.current
            .setRemoteDescription(new RTCSessionDescription(msg.sdp))
            .catch(() => undefined);
        }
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
    }
  }, [lastMessage, closePeer, stopCameraTracks]);

  // Phone-only broadcast actions
  const handleStart = async () => {
    const now = Date.now();
    setStreamState('live');
    streamStateRef.current = 'live';
    setStartedAt(now);
    startedAtRef.current = now;
    pushState({ state: 'live', startedAt: now });
    await startBroadcastSession();
  };

  const handlePauseToggle = () => {
    if (streamState === 'live') {
      setStreamState('paused');
      streamStateRef.current = 'paused';
      pushState({ state: 'paused' });
    } else if (streamState === 'paused') {
      setStreamState('live');
      streamStateRef.current = 'live';
      pushState({ state: 'live' });
    }
  };

  const handleStop = () => {
    setStreamState('stopped');
    streamStateRef.current = 'stopped';
    setStartedAt(null);
    startedAtRef.current = null;
    closePeer();
    pushState({ state: 'stopped', startedAt: null });
  };

  const handleUseVirtualFeed = () => {
    setCameraError(null);
    setUsingVirtualFeed(true);
    usingVirtualRef.current = true;
    startRenderLoop();
  };

  const handleCapturePhoto = () => {
    const canvas = previewCanvasRef.current;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const photo: CapturedPhoto = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dataUrl,
      filter,
      timestamp: Date.now(),
      width: canvas.width,
      height: canvas.height,
    };

    setPhotos((prev) => [photo, ...prev].slice(0, 20));
    send({ type: 'photo:captured', photo });

    setToast(t.phone.savedPhotoToast);
    window.setTimeout(() => setToast(null), 2200);
  };

  const handleDownloadPhoto = (photo: CapturedPhoto) => {
    const a = document.createElement('a');
    a.href = photo.dataUrl;
    a.download = `lenzlink-photo-${photo.timestamp}.jpg`;
    a.click();
  };

  const handleBluetoothScan = async () => {
    setBtMessage(null);
    if (!btSupported) {
      setBtMessage(t.phone.bluetoothUnsupported);
      return;
    }
    setBtScanning(true);
    const res = await requestNearbyBluetoothDevice();
    setBtScanning(false);
    if (res.ok && res.device) {
      setBtDeviceName(res.device.name);
    } else if (res.reason === 'unsupported') {
      setBtMessage(t.phone.bluetoothUnsupported);
    } else if (res.reason === 'error' && res.message) {
      setBtMessage(res.message);
    }
  };

  const bluetoothServers = servers.filter((s) => s.bluetoothDiscoverable);

  // ---------- PAIRED CAMERA STUDIO ----------
  if (pairedServer) {
    return (
      <main className="mx-auto max-w-[1200px] px-4 pb-10 pt-5 sm:px-6 lg:px-8">
        {/* Top Paired Header */}
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#262C3A] pb-3.5">
          <div className="min-w-0">
            <p className="text-xs text-[#94A0B8]">{t.phone.studioConnectedTo}</p>
            <div className="mt-0.5 flex items-center gap-2">
              <h1 className="truncate text-base font-semibold text-[#F2F4F8]">
                {pairedServer.serverName}
              </h1>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className="font-mono text-xs tabular-nums text-[#94A0B8]">
                {pairedServer.code}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              send({ type: 'pair:disconnect' });
              closePeer();
              stopCameraTracks();
              setPairedServer(null);
              setStreamState('idle');
            }}
            className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5484D]/40 bg-[#E5484D]/10 px-3 text-xs font-medium text-[#FCA5A5] hover:bg-[#E5484D]/20"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.common.disconnect}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Live Camera Viewport + Primary Thumb Controls */}
          <div className="space-y-4 lg:col-span-8">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#262C3A] bg-[#07090C]">
              <video ref={rawVideoRef} playsInline muted className="hidden" />
              <canvas
                ref={previewCanvasRef}
                className="h-full w-full object-contain"
              />

              {/* Camera permission prompt fallback */}
              {cameraError && !usingVirtualFeed && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0D11]/95 p-6 text-center">
                  <Camera className="h-9 w-9 text-[#94A0B8]" aria-hidden="true" />
                  <p className="mt-3 max-w-sm text-sm text-[#CBD5E1]">
                    {cameraError}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => initCamera(cameraFacing)}
                      className="min-h-[44px] cursor-pointer rounded-lg border border-[#262C3A] bg-[#1B1F29] px-4 text-sm font-medium text-[#F2F4F8]"
                    >
                      {t.common.retry}
                    </button>
                    <button
                      type="button"
                      onClick={handleUseVirtualFeed}
                      className="min-h-[44px] cursor-pointer rounded-lg bg-[#3B82F6] px-4 text-sm font-semibold text-white"
                    >
                      {t.phone.useVirtualFeedBtn}
                    </button>
                  </div>
                </div>
              )}

              {/* Minimal live scrim */}
              <div className="pointer-events-none absolute left-3 right-3 top-3 flex items-center justify-between">
                <div className="flex items-center gap-2 rounded-md bg-[#0B0D11]/75 px-3 py-1.5 text-xs font-medium text-[#F2F4F8] backdrop-blur-sm">
                  {streamState === 'live' && (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-[#E5484D]"
                    />
                  )}
                  <span>{t.common.stateLabels[streamState]}</span>
                  {streamState === 'live' && (
                    <>
                      <span aria-hidden="true" className="text-[#94A0B8]">·</span>
                      <span className="font-mono tabular-nums">
                        {formatTimer(elapsedSec)}
                      </span>
                    </>
                  )}
                </div>
                <span className="rounded-md bg-[#0B0D11]/75 px-2.5 py-1.5 text-xs text-[#CBD5E1] backdrop-blur-sm">
                  {t.common.filterLabels[filter]}
                </span>
              </div>

              {toast && (
                <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg bg-[#0B0D11]/90 px-4 py-2 text-xs font-medium text-[#4ADE80]">
                  {toast}
                </div>
              )}
            </div>

            {usingVirtualFeed && (
              <p className="text-xs text-[#FBBF24]">
                {t.phone.virtualFeedNotice}
              </p>
            )}

            {/* Mode Switch (Video / Photo) + Quick Lens Utilities */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-lg border border-[#262C3A] bg-[#13161D] p-1">
                <button
                  type="button"
                  onClick={() => setMode('video')}
                  className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-md px-4 text-sm font-medium transition-colors ${
                    mode === 'video'
                      ? 'bg-[#262C3A] text-[#F2F4F8]'
                      : 'text-[#94A0B8] hover:text-[#F2F4F8]'
                  }`}
                >
                  <Video className="h-4 w-4" aria-hidden="true" />
                  <span>{t.phone.modeVideo}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('photo')}
                  className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-md px-4 text-sm font-medium transition-colors ${
                    mode === 'photo'
                      ? 'bg-[#262C3A] text-[#F2F4F8]'
                      : 'text-[#94A0B8] hover:text-[#F2F4F8]'
                  }`}
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>{t.phone.modePhoto}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCameraFacing((prev) =>
                      prev === 'environment' ? 'user' : 'environment'
                    )
                  }
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#262C3A] bg-[#13161D] px-3 text-xs font-medium text-[#CBD5E1] hover:text-white"
                >
                  <SwitchCamera className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.phone.switchCameraBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMirror((m) => !m)}
                  className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                    mirror
                      ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#93C5FD]'
                      : 'border-[#262C3A] bg-[#13161D] text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  <FlipHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.phone.mirrorBtn}</span>
                </button>
              </div>
            </div>

            {/* PHONE-ONLY PRIMARY CONTROLS: Start / Pause / Stop (or Capture in Photo mode) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {mode === 'photo' && (
                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-5 text-sm font-semibold text-white transition-transform active:scale-[0.98] hover:bg-[#2563EB] sm:col-span-3"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>{t.phone.captureBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleStart}
                disabled={streamState === 'live'}
                className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E5484D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#DC3C41] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{t.phone.startBtn}</span>
              </button>

              <button
                type="button"
                onClick={handlePauseToggle}
                disabled={streamState !== 'live' && streamState !== 'paused'}
                className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#262C3A] bg-[#1B1F29] px-4 text-sm font-semibold text-[#F2F4F8] transition-colors hover:bg-[#262C3A] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>
                  {streamState === 'paused' ? t.phone.resumeBtn : t.phone.pauseBtn}
                </span>
              </button>

              <button
                type="button"
                onClick={handleStop}
                disabled={streamState === 'idle' || streamState === 'stopped'}
                className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#262C3A] bg-[#13161D] px-4 text-sm font-semibold text-[#CBD5E1] transition-colors hover:bg-[#1B1F29] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Square className="h-4 w-4" aria-hidden="true" />
                <span>{t.phone.stopBtn}</span>
              </button>
            </div>
          </div>

          {/* Right Panel: Live Filters, Adjustments & Photo Strip */}
          <aside className="space-y-6 rounded-xl border border-[#262C3A] bg-[#13161D] p-5 lg:col-span-4">
            {/* Filters */}
            <div>
              <h2 className="mb-3 text-sm font-semibold text-[#F2F4F8]">
                {t.phone.filtersTitle}
              </h2>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-4">
                {FILTERS.map((item) => {
                  const active = filter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilter(item.id)}
                      className={`flex min-h-[48px] cursor-pointer flex-col items-center justify-center rounded-lg border px-2 py-2.5 text-center transition-colors ${
                        active
                          ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#F2F4F8]'
                          : 'border-[#262C3A] bg-[#0B0D11] text-[#94A0B8] hover:text-[#F2F4F8]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="mb-1.5 h-5 w-8 rounded"
                        style={{
                          background:
                            'linear-gradient(135deg, #3B82F6 0%, #E5484D 55%, #F59E0B 100%)',
                          filter: getFilterCss(item.id, 100, 100),
                        }}
                      />
                      <span className="text-[11px] font-medium leading-tight">
                        {t.common.filterLabels[item.id]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Brightness / Contrast Sliders */}
            <div className="space-y-4 border-t border-[#262C3A] pt-5">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="brightness-range" className="text-[#CBD5E1]">
                    {t.phone.brightnessLabel}
                  </label>
                  <span className="font-mono tabular-nums text-[#94A0B8]">
                    {brightness}%
                  </span>
                </div>
                <input
                  id="brightness-range"
                  type="range"
                  min={50}
                  max={160}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-[#3B82F6]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="contrast-range" className="text-[#CBD5E1]">
                    {t.phone.contrastLabel}
                  </label>
                  <span className="font-mono tabular-nums text-[#94A0B8]">
                    {contrast}%
                  </span>
                </div>
                <input
                  id="contrast-range"
                  type="range"
                  min={60}
                  max={170}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-[#3B82F6]"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setFilter('none');
                  setBrightness(100);
                  setContrast(100);
                }}
                className="w-full min-h-[38px] cursor-pointer rounded-lg border border-[#262C3A] bg-[#0B0D11] text-xs font-medium text-[#CBD5E1] hover:text-white"
              >
                {t.phone.resetAdjustBtn}
              </button>
            </div>

            {/* Phone Local Gallery */}
            <div className="border-t border-[#262C3A] pt-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#F2F4F8]">
                  {t.phone.galleryTitle}
                </h2>
                {photos.length > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#94A0B8]">
                    {photos.length}
                  </span>
                )}
              </div>

              {photos.length === 0 ? (
                <p className="text-xs leading-relaxed text-[#94A0B8]">
                  {t.phone.galleryEmpty}
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {photos.slice(0, 6).map((photo) => (
                    <div
                      key={photo.id}
                      className="group relative overflow-hidden rounded-lg border border-[#262C3A]"
                    >
                      <img
                        src={photo.dataUrl}
                        alt="Captured thumbnail"
                        className="aspect-square w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleDownloadPhoto(photo)}
                        aria-label={t.common.download}
                        className="absolute bottom-1 right-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded bg-[#0B0D11]/85 text-white"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    );
  }

  // ---------- UNPAIRED PHONE CONNECTION FLOW ----------
  const connectTabs: Array<{
    id: PhoneConnectTab;
    label: string;
    icon: typeof Server;
  }> = [
    { id: 'servers', label: t.phone.tabs.servers, icon: Server },
    { id: 'code', label: t.phone.tabs.code, icon: Hash },
    { id: 'scan', label: t.phone.tabs.scan, icon: QrCode },
    { id: 'bluetooth', label: t.phone.tabs.bluetooth, icon: Bluetooth },
  ];

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="mb-8 border-b border-[#262C3A] pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-[#F2F4F8] sm:text-3xl">
          {t.phone.title}
        </h1>
        <p className="mt-1.5 text-sm text-[#94A0B8]">{t.phone.subtitle}</p>
      </div>

      {/* Waiting for PC Approval State */}
      {waitingApproval && (
        <div className="mb-6 rounded-xl border border-[#3B82F6]/40 bg-[#13161D] p-6 text-center">
          <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-[#3B82F6] border-t-transparent" />
          <h2 className="text-lg font-semibold text-[#F2F4F8]">
            {t.phone.waitingApprovalTitle}
          </h2>
          <p className="mt-2 text-sm text-[#94A0B8]">
            <strong className="text-[#F2F4F8]">{waitingApproval.serverName}</strong>{' '}
            ({waitingApproval.code}) — {t.phone.waitingApprovalHint}
          </p>
          <button
            type="button"
            onClick={() => {
              send({ type: 'phone:cancel-join' });
              setWaitingApproval(null);
            }}
            className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-[#262C3A] bg-[#1B1F29] px-5 text-sm font-medium text-[#F2F4F8] hover:bg-[#262C3A]"
          >
            {t.phone.cancelRequestBtn}
          </button>
        </div>
      )}

      {/* Rejected Notice */}
      {rejectedReason && !waitingApproval && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-[#E5484D]/40 bg-[#E5484D]/10 px-4 py-3.5 text-sm text-[#FCA5A5]"
        >
          <strong className="font-semibold text-white">
            {t.phone.rejectedTitle}:{' '}
          </strong>
          {rejectedReason === 'denied' && t.phone.rejectedDenied}
          {rejectedReason === 'busy' && t.phone.rejectedBusy}
          {rejectedReason === 'not_found' && t.phone.rejectedNotFound}
          {rejectedReason === 'closed' && t.phone.rejectedClosed}
        </div>
      )}

      {/* Device Name Input */}
      <div className="mb-6">
        <label
          htmlFor="phone-device-name"
          className="mb-2 block text-sm font-medium text-[#F2F4F8]"
        >
          {t.phone.deviceNameLabel}
        </label>
        <input
          id="phone-device-name"
          type="text"
          maxLength={40}
          value={deviceName}
          onChange={(e) => setDeviceName(e.target.value)}
          placeholder={t.phone.deviceNamePlaceholder}
          className="min-h-[46px] w-full rounded-lg border border-[#262C3A] bg-[#13161D] px-4 text-sm text-[#F2F4F8] placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
        />
      </div>

      {/* 4 Connection Tabs */}
      <div
        role="tablist"
        className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-[#262C3A] bg-[#13161D] p-1 sm:grid-cols-4"
      >
        {connectTabs.map((item) => {
          const Icon = item.icon;
          const active = connectTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setConnectTab(item.id)}
              className={`inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors sm:text-sm ${
                active
                  ? 'bg-[#262C3A] text-[#F2F4F8]'
                  : 'text-[#94A0B8] hover:text-[#F2F4F8]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Panel */}
      <section className="rounded-xl border border-[#262C3A] bg-[#13161D] p-5 sm:p-6">
        {/* Live Server Directory */}
        {connectTab === 'servers' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F2F4F8]">
                {t.phone.tabs.servers}
              </h2>
              <button
                type="button"
                onClick={() => send({ type: 'servers:list:get' })}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#262C3A] bg-[#0B0D11] px-3 text-xs font-medium text-[#CBD5E1] hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.common.refresh}</span>
              </button>
            </div>

            {servers.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#262C3A] px-4 py-10 text-center">
                <Server className="mx-auto h-7 w-7 text-[#475569]" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-[#F2F4F8]">
                  {t.phone.serversEmpty}
                </p>
                <p className="mt-1.5 text-xs text-[#94A0B8]">
                  {t.phone.serversEmptyHint}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#262C3A] border-t border-[#262C3A]">
                {servers.map((srv) => (
                  <div
                    key={srv.code}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#F2F4F8]">
                        {srv.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-[#94A0B8]">
                        <span className="font-mono tabular-nums">{srv.code}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            srv.busy ? 'text-[#FBBF24]' : 'text-[#4ADE80]'
                          }
                        >
                          {srv.busy ? t.phone.serverBusy : t.phone.serverAvailable}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={srv.busy}
                      onClick={() => requestJoin(srv.code, 'server')}
                      className="min-h-[44px] shrink-0 cursor-pointer rounded-lg bg-[#3B82F6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {t.phone.serverRequestBtn}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Manual Join Code */}
        {connectTab === 'code' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              requestJoin(manualCode, 'code');
            }}
            className="space-y-4"
          >
            <div>
              <label
                htmlFor="manual-join-code"
                className="block text-sm font-semibold text-[#F2F4F8]"
              >
                {t.phone.codeLabel}
              </label>
              <input
                id="manual-join-code"
                type="text"
                maxLength={6}
                autoCapitalize="characters"
                value={manualCode}
                onChange={(e) => {
                  setManualCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                  setCodeError(null);
                }}
                placeholder={t.phone.codePlaceholder}
                className="mt-2 min-h-[54px] w-full rounded-lg border border-[#262C3A] bg-[#0B0D11] px-4 text-center font-mono text-2xl font-semibold tracking-[0.28em] tabular-nums text-[#F2F4F8] placeholder-[#475569] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            {codeError && (
              <p className="text-sm text-[#F87171]" role="alert">
                {codeError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#3B82F6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
            >
              {t.phone.codeConnectBtn}
            </button>
          </form>
        )}

        {/* Built-in QR Scanner */}
        {connectTab === 'scan' && (
          <QrScannerPanel
            t={t}
            onDetected={(code) => requestJoin(code, 'qr')}
          />
        )}

        {/* Bluetooth Pairing */}
        {connectTab === 'bluetooth' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-semibold text-[#F2F4F8]">
                {t.phone.bluetoothTitle}
              </h2>
              <p className="mt-1 text-sm text-[#94A0B8]">
                {t.phone.bluetoothHint}
              </p>
            </div>

            <button
              type="button"
              onClick={handleBluetoothScan}
              disabled={btScanning}
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60"
            >
              <Bluetooth className="h-4 w-4" aria-hidden="true" />
              <span>
                {btScanning
                  ? t.phone.bluetoothScanning
                  : t.phone.bluetoothEnableBtn}
              </span>
            </button>

            {btDeviceName && (
              <p className="text-xs text-[#93C5FD]">
                {t.phone.bluetoothPairedDevice}:{' '}
                <strong className="text-[#F2F4F8]">{btDeviceName}</strong>
              </p>
            )}

            {btMessage && (
              <p className="text-xs leading-relaxed text-[#FBBF24]">
                {btMessage}
              </p>
            )}

            {!btSupported && !btMessage && (
              <p className="text-xs leading-relaxed text-[#94A0B8]">
                {t.phone.bluetoothUnsupported}
              </p>
            )}

            {/* Bluetooth-visible active PC servers */}
            <div className="border-t border-[#262C3A] pt-4">
              <h3 className="mb-3 text-xs font-semibold text-[#CBD5E1]">
                {t.phone.bluetoothNearbyPcTitle}
              </h3>

              {bluetoothServers.length === 0 ? (
                <p className="text-xs text-[#94A0B8]">
                  {t.phone.bluetoothNearbyPcEmpty}
                </p>
              ) : (
                <div className="divide-y divide-[#262C3A]">
                  {bluetoothServers.map((srv) => (
                    <div
                      key={srv.code}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#F2F4F8]">
                          {srv.name}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-[#94A0B8]">
                          {srv.code}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={srv.busy}
                        onClick={() => requestJoin(srv.code, 'bluetooth', btDeviceName || undefined)}
                        className="min-h-[42px] cursor-pointer rounded-lg bg-[#3B82F6] px-4 text-xs font-semibold text-white hover:bg-[#2563EB] disabled:opacity-40"
                      >
                        {t.common.connect}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <p className="border-t border-[#262C3A] pt-3 text-xs leading-relaxed text-[#94A0B8]">
              {t.phone.bluetoothNote}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
