import { Linking } from 'react-native';
import { formatCurrency } from './formatters';

/**
 * Digits only, with the country code WhatsApp needs. A 10-digit Indian mobile gets 91 in front;
 * numbers already carrying a country code (11+ digits) are kept as they are.
 */
export function whatsAppNumber(mobile: string): string {
  const digits = mobile.replace(/\D/g, '').replace(/^0+/, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

export interface ReminderDetails {
  customerName: string;
  businessName: string;
  amountDue: number;
  /** e.g. "12 Dec 2026" */
  saleDate?: string;
  invoiceNumber?: string | null;
}

/** The ready-to-send payment reminder (the person can still edit it in WhatsApp before sending). */
export function buildReminderMessage(d: ReminderDetails): string {
  const about = d.invoiceNumber ? `invoice ${d.invoiceNumber}` : d.saleDate ? `your purchase dated ${d.saleDate}` : 'your purchase';
  return `Dear ${d.customerName}, this is a gentle reminder that ${formatCurrency(d.amountDue)} is pending for ${about}${d.businessName ? ` with ${d.businessName}` : ''}. Kindly pay at your earliest convenience. Thank you.`;
}

/**
 * Opens the WhatsApp chat with the customer and the message already typed; the person taps Send. This is free and needs
 * no WhatsApp Business API. If the number is not on WhatsApp, WhatsApp itself says so. Returns false if WhatsApp could not
 * be opened at all.
 */
export async function openWhatsAppChat(mobile: string, message: string): Promise<boolean> {
  const phone = whatsAppNumber(mobile);
  const text = encodeURIComponent(message);
  try {
    await Linking.openURL(`whatsapp://send?phone=${phone}&text=${text}`);
    return true;
  } catch {
    try {
      await Linking.openURL(`https://wa.me/${phone}?text=${text}`);
      return true;
    } catch {
      return false;
    }
  }
}
