import ReactNativeBlobUtil from 'react-native-blob-util';
import Share, { ShareSingleOptions, Social } from 'react-native-share';
import { apiEndpoints } from '../constants/apiEndpoints';
import { apiClient } from '../utils/apiClient';
import { bytesToBase64 } from '../utils/base64';
import { whatsAppNumber } from '../utils/whatsapp';

/** Letters, digits, dot, dash and underscore only: an invoice number such as INV/26-27/0003 is not a safe file name. */
export function invoiceFileName(invoiceNumber: string): string {
  const safe = invoiceNumber.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '');
  return `${safe || 'invoice'}.pdf`;
}

export class PdfShareError extends Error {
  /** 'download' = the server request failed, 'share' = the file was saved but the share sheet failed. */
  readonly stage: 'download' | 'share';
  constructor(stage: 'download' | 'share', message: string) {
    super(message);
    this.name = 'PdfShareError';
    this.stage = stage;
  }
}

export const invoiceFileService = {
  /**
   * Downloads the invoice PDF through the shared API client (so the bearer token and the single token refresh are
   * reused, and the token is never handed to another library), keeps it in the app cache and opens the share sheet.
   * The share sheet also offers "Save to Files / Drive". Cancelling the sheet is not an error.
   */
  async download(businessId: number, invoiceId: number, invoiceNumber: string): Promise<string> {
    let base64: string;
    try {
      const response = await apiClient.get<ArrayBuffer>(apiEndpoints.invoicePdf(businessId, invoiceId), {
        responseType: 'arraybuffer',
        headers: { Accept: 'application/pdf' },
      });
      base64 = bytesToBase64(new Uint8Array(response.data));
    } catch (error) {
      throw new PdfShareError('download', error instanceof Error ? error.message : '');
    }
    const path = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${invoiceFileName(invoiceNumber)}`;
    try {
      await ReactNativeBlobUtil.fs.writeFile(path, base64, 'base64');
    } catch (error) {
      throw new PdfShareError('download', error instanceof Error ? error.message : '');
    }
    return path;
  },

  /**
   * Sends the PDF straight to the customer's WhatsApp chat (the person taps Send there). Tries WhatsApp, then WhatsApp
   * Business; when neither is installed, falls back to the normal share sheet. Cancelling is not an error.
   */
  async shareToWhatsApp(path: string, invoiceNumber: string, mobile: string, message: string): Promise<void> {
    const options = { url: `file://${path}`, type: 'application/pdf', filename: invoiceNumber, whatsAppNumber: whatsAppNumber(mobile), message, failOnCancel: false };
    for (const social of [Social.Whatsapp, Social.Whatsappbusiness]) {
      try {
        await Share.shareSingle({ ...options, social } as ShareSingleOptions);
        return;
      } catch {
        // not installed (or cancelled): try the next one
      }
    }
    await this.share(path, invoiceNumber);
  },

  async share(path: string, invoiceNumber: string): Promise<void> {
    try {
      await Share.open({ url: `file://${path}`, type: 'application/pdf', title: invoiceNumber, failOnCancel: false });
    } catch (error) {
      throw new PdfShareError('share', error instanceof Error ? error.message : '');
    }
  },
};
