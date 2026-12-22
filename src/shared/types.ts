export type Language = 'uz' | 'en' | 'ru';

export type AppView = 'home' | 'pc' | 'phone';

export type ConnectionMethod = 'qr' | 'code' | 'server' | 'bluetooth' | 'email';

export type StreamState = 'idle' | 'live' | 'paused' | 'stopped';

export type CaptureMode = 'video' | 'photo';

export type FilterId =
  | 'none'
  | 'warm'
  | 'cool'
  | 'bw'
  | 'vivid'
  | 'vintage'
  | 'contrast'
  | 'soft';

export interface FilterDefinition {
  id: FilterId;
  css: (brightness: number, contrast: number) => string;
}

export interface ServerListing {
  code: string;
  name: string;
  busy: boolean;
  bluetoothDiscoverable: boolean;
  autoApproveQr: boolean;
  createdAt: number;
}

export interface PendingJoinRequest {
  requestId: string;
  deviceName: string;
  method: ConnectionMethod;
  bluetoothName?: string;
  requestedAt: number;
}

export interface StreamMeta {
  state: StreamState;
  mode: CaptureMode;
  filter: FilterId;
  brightness: number;
  contrast: number;
  cameraFacing: 'user' | 'environment';
  resolution?: string;
  startedAt: number | null;
  transport: 'webrtc' | 'relay';
  usingVirtualFeed?: boolean;
}

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  filter: FilterId;
  timestamp: number;
  width: number;
  height: number;
}

export interface EmailInviteResponse {
  sent: boolean;
  mode: 'smtp' | 'mailto';
  inviteUrl: string;
  subject: string;
  body: string;
  mailtoUrl: string;
  gmailUrl?: string;
  outlookUrl?: string;
  error?: string;
}

// Client -> Server WebSocket messages
export type ClientMessage =
  | {
      type: 'register:pc';
      name: string;
      preferredCode?: string;
      bluetoothDiscoverable: boolean;
      autoApproveQr: boolean;
    }
  | {
      type: 'pc:update';
      name?: string;
      bluetoothDiscoverable?: boolean;
      autoApproveQr?: boolean;
    }
  | {
      type: 'servers:list:get';
    }
  | {
      type: 'phone:request-join';
      code: string;
      deviceName: string;
      method: ConnectionMethod;
      bluetoothName?: string;
    }
  | {
      type: 'phone:cancel-join';
    }
  | {
      type: 'pc:join-response';
      requestId: string;
      approved: boolean;
    }
  | {
      type: 'webrtc:offer';
      sdp: RTCSessionDescriptionInit;
    }
  | {
      type: 'webrtc:answer';
      sdp: RTCSessionDescriptionInit;
    }
  | {
      type: 'webrtc:ice';
      candidate: RTCIceCandidateInit;
    }
  | {
      type: 'stream:state';
      meta: StreamMeta;
    }
  | {
      type: 'stream:frame';
      dataUrl: string;
      width: number;
      height: number;
      meta: StreamMeta;
    }
  | {
      type: 'photo:captured';
      photo: CapturedPhoto;
    }
  | {
      type: 'pair:disconnect';
    }
  | {
      type: 'pc:close-server';
    }
  | {
      type: 'ping';
    };

// Server -> Client WebSocket messages
export type ServerMessage =
  | {
      type: 'welcome';
      clientId: string;
      servers: ServerListing[];
    }
  | {
      type: 'servers:list';
      servers: ServerListing[];
    }
  | {
      type: 'pc:registered';
      server: ServerListing;
    }
  | {
      type: 'pc:join-request';
      request: PendingJoinRequest;
    }
  | {
      type: 'pc:join-request-cancelled';
      requestId: string;
    }
  | {
      type: 'phone:waiting-approval';
      code: string;
      serverName: string;
      requestId: string;
    }
  | {
      type: 'pair:approved';
      code: string;
      serverName: string;
      deviceName: string;
      method: ConnectionMethod;
    }
  | {
      type: 'pair:rejected';
      code: string;
      serverName: string;
      reason: 'denied' | 'busy' | 'not_found' | 'closed';
    }
  | {
      type: 'pair:disconnected';
      by: 'pc' | 'phone' | 'system';
    }
  | {
      type: 'webrtc:offer';
      sdp: RTCSessionDescriptionInit;
    }
  | {
      type: 'webrtc:answer';
      sdp: RTCSessionDescriptionInit;
    }
  | {
      type: 'webrtc:ice';
      candidate: RTCIceCandidateInit;
    }
  | {
      type: 'stream:state';
      meta: StreamMeta;
    }
  | {
      type: 'stream:frame';
      dataUrl: string;
      width: number;
      height: number;
      meta: StreamMeta;
    }
  | {
      type: 'photo:captured';
      photo: CapturedPhoto;
    }
  | {
      type: 'error';
      code: string;
      message: string;
    }
  | {
      type: 'pong';
    };
