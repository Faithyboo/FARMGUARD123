/**
 * WhatsApp Helper to format Cameroonian and international phone numbers & pre-filled messages
 */

export function cleanCameroonPhone(phone: string): string {
  let cleaned = phone.replace(/\D/g, '');
  // If local 9-digit format starting with 6 or 2 (e.g. 677894512)
  if (cleaned.length === 9 && (cleaned.startsWith('6') || cleaned.startsWith('2'))) {
    cleaned = '237' + cleaned;
  }
  // If already starts with 237
  if (!cleaned.startsWith('237') && cleaned.length === 9) {
    cleaned = '237' + cleaned;
  }
  return cleaned || '237677894512';
}

export function createWhatsAppUrl(phone: string, message: string): string {
  const cleanNum = cleanCameroonPhone(phone);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${cleanNum}?text=${encoded}`;
}
