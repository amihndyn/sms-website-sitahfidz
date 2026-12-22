import { isSafeExternalHttpsUrl, isWhatsAppConfigured } from './env.ts';

export interface NotificationDispatchResult {
  channel: 'WHATSAPP' | 'INTERNAL';
  sent: boolean;
  reason: string;
}

/**
 * Dispatches an optional WhatsApp notification when enabled by Admin AND both
 * WHATSAPP_API_URL and WHATSAPP_API_TOKEN are securely configured.
 * Never throws and never blocks core app workflows — always falls back to internal notifications.
 */
export async function sendOptionalWhatsAppNotification(params: {
  recipientPhone?: string;
  title: string;
  message: string;
  settingsEnabled: boolean;
}): Promise<NotificationDispatchResult> {
  if (!params.settingsEnabled) {
    return {
      channel: 'INTERNAL',
      sent: false,
      reason: 'Integrasi WhatsApp dinonaktifkan di pengaturan sistem. Menggunakan notifikasi internal aplikasi.',
    };
  }

  const rawUrl = process.env.WHATSAPP_API_URL?.trim();
  const apiToken = process.env.WHATSAPP_API_TOKEN?.trim();

  if (!rawUrl || !apiToken) {
    return {
      channel: 'INTERNAL',
      sent: false,
      reason: 'Variabel WHATSAPP_API_URL / WHATSAPP_API_TOKEN belum diisi. Menggunakan notifikasi internal aplikasi.',
    };
  }

  if (!isSafeExternalHttpsUrl(rawUrl) || !isWhatsAppConfigured()) {
    return {
      channel: 'INTERNAL',
      sent: false,
      reason: 'WHATSAPP_API_URL harus berupa URL HTTPS eksternal yang valid. Menggunakan notifikasi internal aplikasi.',
    };
  }

  const cleanPhone = (params.recipientPhone ?? '').replace(/[^\d+]/g, '');
  if (!cleanPhone) {
    return {
      channel: 'INTERNAL',
      sent: false,
      reason: 'Nomor WhatsApp penerima tidak tersedia. Notifikasi dicatat secara internal.',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const response = await fetch(rawUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify({
        to: cleanPhone,
        title: params.title,
        message: params.message,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      return {
        channel: 'INTERNAL',
        sent: false,
        reason: `Layanan WhatsApp merespons HTTP ${response.status}. Notifikasi internal tetap tersimpan.`,
      };
    }

    return {
      channel: 'WHATSAPP',
      sent: true,
      reason: 'Notifikasi berhasil diteruskan ke gateway WhatsApp.',
    };
  } catch {
    return {
      channel: 'INTERNAL',
      sent: false,
      reason: 'Koneksi gateway WhatsApp gagal atau timeout. Menggunakan notifikasi internal aplikasi.',
    };
  }
}
