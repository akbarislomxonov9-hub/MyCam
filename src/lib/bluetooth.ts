interface BluetoothDeviceLike {
  id: string;
  name?: string;
}

interface NavigatorWithBluetooth extends Navigator {
  bluetooth?: {
    requestDevice: (options: {
      acceptAllDevices?: boolean;
      optionalServices?: string[];
    }) => Promise<BluetoothDeviceLike>;
  };
}

export function isWebBluetoothSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return typeof (navigator as NavigatorWithBluetooth).bluetooth?.requestDevice === 'function';
}

export async function requestNearbyBluetoothDevice(): Promise<{
  ok: boolean;
  device?: { id: string; name: string };
  reason?: 'unsupported' | 'cancelled' | 'error';
  message?: string;
}> {
  const nav = navigator as NavigatorWithBluetooth;
  if (!nav.bluetooth?.requestDevice) {
    return { ok: false, reason: 'unsupported' };
  }

  try {
    const device = await nav.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: ['battery_service', 'device_information'],
    });
    return {
      ok: true,
      device: {
        id: device.id,
        name: device.name || 'Bluetooth Device',
      },
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'NotFoundError') {
      return { ok: false, reason: 'cancelled' };
    }
    return {
      ok: false,
      reason: 'error',
      message: err instanceof Error ? err.message : String(err),
    };
  }
}
