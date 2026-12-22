import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import nodemailer from 'nodemailer';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  ClientMessage,
  ConnectionMethod,
  Language,
  PendingJoinRequest,
  ServerListing,
  ServerMessage,
} from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Allowed characters for clean human-readable 6-char pairing codes (avoids 0/O, 1/I)
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ALLOWED_METHODS = new Set<ConnectionMethod>([
  'qr',
  'code',
  'server',
  'bluetooth',
  'email',
]);
const ALLOWED_STREAM_STATES = new Set(['idle', 'live', 'paused', 'stopped']);
const ALLOWED_CAPTURE_MODES = new Set(['video', 'photo']);
const ALLOWED_FILTERS = new Set([
  'none',
  'warm',
  'cool',
  'bw',
  'vivid',
  'vintage',
  'contrast',
  'soft',
]);

interface ClientRecord {
  id: string;
  ws: WebSocket;
  role: 'viewer' | 'pc' | 'phone';
  roomCode: string | null;
  pendingRequestId: string | null;
  pendingRoomCode: string | null;
  deviceName: string;
}

interface PendingRequestRecord extends PendingJoinRequest {
  phoneClientId: string;
}

interface ServerRoom {
  code: string;
  name: string;
  pcClientId: string;
  phoneClientId: string | null;
  bluetoothDiscoverable: boolean;
  autoApproveQr: boolean;
  createdAt: number;
  pendingRequests: Map<string, PendingRequestRecord>;
}

const clients = new Map<string, ClientRecord>();
const rooms = new Map<string, ServerRoom>();

function generateCode(): string {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let code = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i += 1) {
      code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function sanitizeText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  return cleaned.slice(0, maxLen) || fallback;
}

function normalizeCode(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeDataImageUrl(value: unknown, maxLength: number): value is string {
  if (typeof value !== 'string') return false;
  if (value.length > maxLength) return false;
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

function toListing(room: ServerRoom): ServerListing {
  return {
    code: room.code,
    name: room.name,
    busy: room.phoneClientId !== null,
    bluetoothDiscoverable: room.bluetoothDiscoverable,
    autoApproveQr: room.autoApproveQr,
    createdAt: room.createdAt,
  };
}

function getAllListings(): ServerListing[] {
  return Array.from(rooms.values())
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(toListing);
}

function send(ws: WebSocket, message: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function sendToClient(clientId: string, message: ServerMessage): void {
  const client = clients.get(clientId);
  if (client) send(client.ws, message);
}

function broadcastServers(): void {
  const payload: ServerMessage = { type: 'servers:list', servers: getAllListings() };
  for (const client of clients.values()) {
    send(client.ws, payload);
  }
}

function clearPendingForPhone(client: ClientRecord): void {
  if (client.pendingRoomCode && client.pendingRequestId) {
    const room = rooms.get(client.pendingRoomCode);
    if (room && room.pendingRequests.has(client.pendingRequestId)) {
      room.pendingRequests.delete(client.pendingRequestId);
      sendToClient(room.pcClientId, {
        type: 'pc:join-request-cancelled',
        requestId: client.pendingRequestId,
      });
    }
  }
  client.pendingRequestId = null;
  client.pendingRoomCode = null;
}

function closePcRoom(client: ClientRecord): void {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  if (!room || room.pcClientId !== client.id) return;

  rooms.delete(room.code);

  // Reject any pending phones
  for (const req of room.pendingRequests.values()) {
    const phone = clients.get(req.phoneClientId);
    if (phone) {
      phone.pendingRequestId = null;
      phone.pendingRoomCode = null;
      send(phone.ws, {
        type: 'pair:rejected',
        code: room.code,
        serverName: room.name,
        reason: 'closed',
      });
    }
  }
  room.pendingRequests.clear();

  // Notify currently paired phone
  if (room.phoneClientId) {
    const phone = clients.get(room.phoneClientId);
    if (phone) {
      phone.roomCode = null;
      send(phone.ws, { type: 'pair:disconnected', by: 'pc' });
    }
  }

  client.roomCode = null;
  client.role = 'viewer';
  broadcastServers();
}

function disconnectActivePair(client: ClientRecord): void {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  if (!room) {
    client.roomCode = null;
    return;
  }

  if (client.id === room.pcClientId && room.phoneClientId) {
    const phone = clients.get(room.phoneClientId);
    room.phoneClientId = null;
    if (phone) {
      phone.roomCode = null;
      send(phone.ws, { type: 'pair:disconnected', by: 'pc' });
    }
    send(client.ws, { type: 'pair:disconnected', by: 'pc' });
    broadcastServers();
  } else if (client.id === room.phoneClientId) {
    room.phoneClientId = null;
    client.roomCode = null;
    sendToClient(room.pcClientId, { type: 'pair:disconnected', by: 'phone' });
    send(client.ws, { type: 'pair:disconnected', by: 'phone' });
    broadcastServers();
  }
}

function getSafeBaseUrl(req: Request): { devUrl: string; publicUrl: string } {
  const configured = process.env.APP_URL?.trim();
  let origin = '';
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        origin = parsed.origin;
      }
    } catch {
      // Fallback to request headers
    }
  }

  if (!origin) {
    const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const proto =
      forwardedProto === 'https' || forwardedProto === 'http'
        ? forwardedProto
        : req.protocol === 'https'
          ? 'https'
          : 'http';
    const host = req.get('x-forwarded-host')?.split(',')[0]?.trim() || req.get('host');
    if (!host || !/^[a-zA-Z0-9.:-]+$/.test(host)) {
      origin = `http://localhost:${PORT}`;
    } else {
      origin = `${proto}://${host}`;
    }
  }

  // AI Studio dev URLs (`ais-dev-*`) are private; the sibling `ais-pre-*` URL opens cleanly on phones.
  const publicUrl = origin.includes('://ais-dev-')
    ? origin.replace('://ais-dev-', '://ais-pre-')
    : origin;

  return { devUrl: origin, publicUrl };
}

function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

// Simple in-memory rate limit for /api/invite/email
const emailRateBuckets = new Map<string, number[]>();
function checkEmailRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 8;
  const prev = (emailRateBuckets.get(ip) || []).filter((t) => now - t < windowMs);
  if (prev.length >= maxRequests) {
    emailRateBuckets.set(ip, prev);
    return false;
  }
  prev.push(now);
  emailRateBuckets.set(ip, prev);
  return true;
}

function buildInviteCopy(
  lang: Language,
  serverName: string,
  code: string,
  inviteUrl: string
): { subject: string; body: string; html: string } {
  const safeName = escapeHtml(serverName);
  const safeCode = escapeHtml(code);
  const safeUrl = escapeHtml(inviteUrl);

  if (lang === 'en') {
    const subject = `LenzLink: Connect your phone camera to "${serverName}"`;
    const body = [
      `Open the link below on your phone to connect its camera to "${serverName}":`,
      inviteUrl,
      ``,
      `Join code: ${code}`,
      ``,
      `On your phone you can switch between Video and Photo modes, apply live filters, and control Start, Pause, and Stop.`,
    ].join('\n');
    const html = `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;padding:24px;background:#0b0d11;color:#f2f4f8;border-radius:12px;">
        <h2 style="margin:0 0 12px;font-size:20px;">LenzLink Camera Invite</h2>
        <p style="margin:0 0 16px;color:#cbd5e1;line-height:1.5;">Connect your phone camera to <strong>${safeName}</strong> using the link or join code below.</p>
        <p style="margin:0 0 20px;font-family:monospace;font-size:26px;letter-spacing:4px;font-weight:700;color:#ffffff;">${safeCode}</p>
        <a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#3b82f6;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">Open Phone Camera</a>
        <p style="margin:18px 0 0;font-size:12px;color:#94a0b8;word-break:break-all;">${safeUrl}</p>
      </div>
    `;
    return { subject, body, html };
  }

  if (lang === 'ru') {
    const subject = `LenzLink: Подключите камеру телефона к «${serverName}»`;
    const body = [
      `Откройте ссылку на телефоне, чтобы подключить камеру к компьютеру «${serverName}»:`,
      inviteUrl,
      ``,
      `Код подключения: ${code}`,
      ``,
      `На телефоне доступны режимы Видео и Фото, живые фильтры и управление Старт / Пауза / Стоп.`,
    ].join('\n');
    const html = `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;padding:24px;background:#0b0d11;color:#f2f4f8;border-radius:12px;">
        <h2 style="margin:0 0 12px;font-size:20px;">Приглашение LenzLink</h2>
        <p style="margin:0 0 16px;color:#cbd5e1;line-height:1.5;">Подключите камеру телефона к <strong>${safeName}</strong> по ссылке или коду ниже.</p>
        <p style="margin:0 0 20px;font-family:monospace;font-size:26px;letter-spacing:4px;font-weight:700;color:#ffffff;">${safeCode}</p>
        <a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#3b82f6;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">Открыть камеру на телефоне</a>
        <p style="margin:18px 0 0;font-size:12px;color:#94a0b8;word-break:break-all;">${safeUrl}</p>
      </div>
    `;
    return { subject, body, html };
  }

  // Default Uzbek
  const subject = `LenzLink: Telefon kamerasini "${serverName}" ga ulang`;
  const body = [
    `Telefoningizda quyidagi havolani oching va kamerani "${serverName}" kompyuteriga ulang:`,
    inviteUrl,
    ``,
    `Ulanish kodi: ${code}`,
    ``,
    `Telefonda Video va Rasm bo'limlari, filtrlar hamda Boshlash / Ushlab turish / Tugatish boshqaruvi ishlaydi.`,
  ].join('\n');
  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;padding:24px;background:#0b0d11;color:#f2f4f8;border-radius:12px;">
      <h2 style="margin:0 0 12px;font-size:20px;">LenzLink ulanish taklifi</h2>
      <p style="margin:0 0 16px;color:#cbd5e1;line-height:1.5;">Telefon kamerangizni <strong>${safeName}</strong> kompyuteriga ulash uchun quyidagi havola yoki koddan foydalaning.</p>
      <p style="margin:0 0 20px;font-family:monospace;font-size:26px;letter-spacing:4px;font-weight:700;color:#ffffff;">${safeCode}</p>
      <a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#3b82f6;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">Telefonda kamerani ochish</a>
      <p style="margin:18px 0 0;font-size:12px;color:#94a0b8;word-break:break-all;">${safeUrl}</p>
    </div>
  `;
  return { subject, body, html };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, activeServers: rooms.size });
  });

  app.get('/api/config', (req: Request, res: Response) => {
    const urls = getSafeBaseUrl(req);
    res.json({
      emailSmtpConfigured: isSmtpConfigured(),
      appUrl: urls.publicUrl,
      devUrl: urls.devUrl,
    });
  });

  app.get('/api/servers', (_req: Request, res: Response) => {
    res.json({ servers: getAllListings() });
  });

  app.post('/api/invite/email', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkEmailRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many invite requests. Please wait a minute.' });
      return;
    }

    const email = sanitizeText(req.body?.email, 160);
    const code = normalizeCode(req.body?.code);
    const rawLang = sanitizeText(req.body?.lang, 4, 'uz');
    const lang: Language =
      rawLang === 'en' || rawLang === 'ru' ? rawLang : 'uz';
    const room = rooms.get(code);
    const serverName = sanitizeText(
      req.body?.serverName,
      60,
      room?.name || 'LenzLink PC'
    );

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ error: 'Invalid email address.' });
      return;
    }

    if (code.length !== 6) {
      res.status(400).json({ error: 'Invalid 6-character pairing code.' });
      return;
    }

    const { publicUrl } = getSafeBaseUrl(req);
    const inviteUrl = `${publicUrl}/join/${encodeURIComponent(code)}?via=email`;
    const copy = buildInviteCopy(lang, serverName, code, inviteUrl);
    const mailtoUrl = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(copy.subject)}&body=${encodeURIComponent(copy.body)}`;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(copy.subject)}&body=${encodeURIComponent(copy.body)}`;
    const outlookUrl = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(email)}&subject=${encodeURIComponent(copy.subject)}&body=${encodeURIComponent(copy.body)}`;

    if (isSmtpConfigured()) {
      try {
        const port = Number(process.env.SMTP_PORT || 587);
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST!.trim(),
          port,
          secure: port === 465,
          auth: {
            user: process.env.SMTP_USER!.trim(),
            pass: process.env.SMTP_PASS!.trim(),
          },
        });

        await transporter.sendMail({
          from: process.env.SMTP_FROM?.trim() || process.env.SMTP_USER!.trim(),
          to: email,
          subject: copy.subject,
          text: copy.body,
          html: copy.html,
        });

        res.json({
          sent: true,
          mode: 'smtp',
          inviteUrl,
          subject: copy.subject,
          body: copy.body,
          mailtoUrl,
          gmailUrl,
          outlookUrl,
        });
        return;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'SMTP delivery failed';
        res.status(200).json({
          sent: false,
          mode: 'mailto',
          inviteUrl,
          subject: copy.subject,
          body: copy.body,
          mailtoUrl,
          gmailUrl,
          outlookUrl,
          error: message,
        });
        return;
      }
    }

    res.json({
      sent: false,
      mode: 'mailto',
      inviteUrl,
      subject: copy.subject,
      body: copy.body,
      mailtoUrl,
      gmailUrl,
      outlookUrl,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 5 * 1024 * 1024, // 5MB max payload for high-res photo transfer
  });

  wss.on('connection', (ws: WebSocket) => {
    const clientId = crypto.randomUUID();
    const record: ClientRecord = {
      id: clientId,
      ws,
      role: 'viewer',
      roomCode: null,
      pendingRequestId: null,
      pendingRoomCode: null,
      deviceName: 'Phone',
    };
    clients.set(clientId, record);

    send(ws, {
      type: 'welcome',
      clientId,
      servers: getAllListings(),
    });

    ws.on('message', (raw: Buffer | string) => {
      let parsed: ClientMessage;
      try {
        parsed = JSON.parse(raw.toString()) as ClientMessage;
      } catch {
        send(ws, { type: 'error', code: 'bad_json', message: 'Invalid JSON payload' });
        return;
      }

      if (!parsed || typeof parsed !== 'object' || typeof parsed.type !== 'string') {
        return;
      }

      switch (parsed.type) {
        case 'ping': {
          send(ws, { type: 'pong' });
          break;
        }

        case 'servers:list:get': {
          send(ws, { type: 'servers:list', servers: getAllListings() });
          break;
        }

        case 'register:pc': {
          closePcRoom(record);
          const requestedCode = normalizeCode(parsed.preferredCode);
          const code =
            requestedCode.length === 6 && !rooms.has(requestedCode)
              ? requestedCode
              : generateCode();
          const name = sanitizeText(parsed.name, 48, `PC-${code.slice(0, 4)}`);

          const room: ServerRoom = {
            code,
            name,
            pcClientId: record.id,
            phoneClientId: null,
            bluetoothDiscoverable: Boolean(parsed.bluetoothDiscoverable),
            autoApproveQr:
              parsed.autoApproveQr === undefined ? true : Boolean(parsed.autoApproveQr),
            createdAt: Date.now(),
            pendingRequests: new Map(),
          };
          rooms.set(code, room);
          record.role = 'pc';
          record.roomCode = code;

          send(ws, { type: 'pc:registered', server: toListing(room) });
          broadcastServers();
          break;
        }

        case 'pc:update': {
          if (record.role !== 'pc' || !record.roomCode) return;
          const room = rooms.get(record.roomCode);
          if (!room || room.pcClientId !== record.id) return;

          if (parsed.name !== undefined) {
            room.name = sanitizeText(parsed.name, 48, room.name);
          }
          if (parsed.bluetoothDiscoverable !== undefined) {
            room.bluetoothDiscoverable = Boolean(parsed.bluetoothDiscoverable);
          }
          if (parsed.autoApproveQr !== undefined) {
            room.autoApproveQr = Boolean(parsed.autoApproveQr);
          }
          send(ws, { type: 'pc:registered', server: toListing(room) });
          broadcastServers();
          break;
        }

        case 'pc:close-server': {
          closePcRoom(record);
          break;
        }

        case 'phone:request-join': {
          const code = normalizeCode(parsed.code);
          const room = rooms.get(code);
          const deviceName = sanitizeText(parsed.deviceName, 40, 'Smartphone');
          const method: ConnectionMethod = ALLOWED_METHODS.has(parsed.method)
            ? parsed.method
            : 'code';
          const bluetoothName = sanitizeText(parsed.bluetoothName, 48);

          clearPendingForPhone(record);
          disconnectActivePair(record);

          if (!room) {
            send(ws, {
              type: 'pair:rejected',
              code,
              serverName: '',
              reason: 'not_found',
            });
            return;
          }

          if (room.phoneClientId && room.phoneClientId !== record.id) {
            send(ws, {
              type: 'pair:rejected',
              code: room.code,
              serverName: room.name,
              reason: 'busy',
            });
            return;
          }

          record.role = 'phone';
          record.deviceName = deviceName;

          // Instant scan-and-go pairing for QR code if PC allows it
          if (method === 'qr' && room.autoApproveQr) {
            room.phoneClientId = record.id;
            record.roomCode = room.code;
            const approvedPayload: ServerMessage = {
              type: 'pair:approved',
              code: room.code,
              serverName: room.name,
              deviceName,
              method,
            };
            send(ws, approvedPayload);
            sendToClient(room.pcClientId, approvedPayload);
            broadcastServers();
            return;
          }

          // Otherwise request explicit Ha/Yo'q approval from the PC
          const requestId = crypto.randomUUID();
          const reqRecord: PendingRequestRecord = {
            requestId,
            phoneClientId: record.id,
            deviceName,
            method,
            bluetoothName: bluetoothName || undefined,
            requestedAt: Date.now(),
          };
          room.pendingRequests.set(requestId, reqRecord);
          record.pendingRequestId = requestId;
          record.pendingRoomCode = room.code;

          send(ws, {
            type: 'phone:waiting-approval',
            code: room.code,
            serverName: room.name,
            requestId,
          });
          sendToClient(room.pcClientId, {
            type: 'pc:join-request',
            request: {
              requestId,
              deviceName,
              method,
              bluetoothName: bluetoothName || undefined,
              requestedAt: reqRecord.requestedAt,
            },
          });
          break;
        }

        case 'phone:cancel-join': {
          clearPendingForPhone(record);
          break;
        }

        case 'pc:join-response': {
          if (record.role !== 'pc' || !record.roomCode) return;
          const room = rooms.get(record.roomCode);
          if (!room || room.pcClientId !== record.id) return;

          const reqRecord = room.pendingRequests.get(parsed.requestId);
          if (!reqRecord) return;
          room.pendingRequests.delete(parsed.requestId);

          const phone = clients.get(reqRecord.phoneClientId);
          if (!phone) return;
          phone.pendingRequestId = null;
          phone.pendingRoomCode = null;

          if (!parsed.approved) {
            send(phone.ws, {
              type: 'pair:rejected',
              code: room.code,
              serverName: room.name,
              reason: 'denied',
            });
            return;
          }

          // Disconnect previous phone if any
          if (room.phoneClientId && room.phoneClientId !== phone.id) {
            const oldPhone = clients.get(room.phoneClientId);
            if (oldPhone) {
              oldPhone.roomCode = null;
              send(oldPhone.ws, { type: 'pair:disconnected', by: 'pc' });
            }
          }

          room.phoneClientId = phone.id;
          phone.roomCode = room.code;

          const approvedPayload: ServerMessage = {
            type: 'pair:approved',
            code: room.code,
            serverName: room.name,
            deviceName: reqRecord.deviceName,
            method: reqRecord.method,
          };
          send(phone.ws, approvedPayload);
          send(ws, approvedPayload);
          broadcastServers();
          break;
        }

        case 'webrtc:offer':
        case 'webrtc:answer':
        case 'webrtc:ice': {
          if (!record.roomCode) return;
          const room = rooms.get(record.roomCode);
          if (!room) return;

          const peerId =
            record.id === room.pcClientId
              ? room.phoneClientId
              : record.id === room.phoneClientId
                ? room.pcClientId
                : null;
          if (!peerId) return;

          sendToClient(peerId, parsed);
          break;
        }

        case 'stream:state': {
          // Strict phone-only control enforcement: only paired phone can update stream state
          if (!record.roomCode) return;
          const room = rooms.get(record.roomCode);
          if (!room || room.phoneClientId !== record.id) return;

          const meta = parsed.meta;
          if (
            !meta ||
            !ALLOWED_STREAM_STATES.has(meta.state) ||
            !ALLOWED_CAPTURE_MODES.has(meta.mode) ||
            !ALLOWED_FILTERS.has(meta.filter)
          ) {
            return;
          }

          sendToClient(room.pcClientId, { type: 'stream:state', meta });
          break;
        }

        case 'stream:frame': {
          // Strict phone-only relay frame
          if (!record.roomCode) return;
          const room = rooms.get(record.roomCode);
          if (!room || room.phoneClientId !== record.id) return;
          if (!isSafeDataImageUrl(parsed.dataUrl, 600_000)) return;

          sendToClient(room.pcClientId, {
            type: 'stream:frame',
            dataUrl: parsed.dataUrl,
            width: Math.min(Math.max(Number(parsed.width) || 640, 64), 1920),
            height: Math.min(Math.max(Number(parsed.height) || 360, 64), 1920),
            meta: parsed.meta,
          });
          break;
        }

        case 'photo:captured': {
          if (!record.roomCode) return;
          const room = rooms.get(record.roomCode);
          if (!room || room.phoneClientId !== record.id) return;
          const photo = parsed.photo;
          if (!photo || !isSafeDataImageUrl(photo.dataUrl, 4_000_000)) return;

          sendToClient(room.pcClientId, {
            type: 'photo:captured',
            photo: {
              id: sanitizeText(photo.id, 64, crypto.randomUUID()),
              dataUrl: photo.dataUrl,
              filter: ALLOWED_FILTERS.has(photo.filter) ? photo.filter : 'none',
              timestamp: Number(photo.timestamp) || Date.now(),
              width: Math.min(Math.max(Number(photo.width) || 1280, 64), 4096),
              height: Math.min(Math.max(Number(photo.height) || 720, 64), 4096),
            },
          });
          break;
        }

        case 'pair:disconnect': {
          clearPendingForPhone(record);
          disconnectActivePair(record);
          break;
        }
      }
    });

    ws.on('close', () => {
      clearPendingForPhone(record);
      if (record.role === 'pc') {
        closePcRoom(record);
      } else {
        disconnectActivePair(record);
      }
      clients.delete(clientId);
    });
  });

  // Mount Vite middleware in dev, or serve static dist in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(503).send('Application build not found.');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`LenzLink server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LenzLink server:', err);
  process.exit(1);
});
