import { apiEndpoints } from '../constants/apiEndpoints';
import { apiClient } from '../utils/apiClient';
import { bytesToBase64 } from '../utils/base64';
import type { BusinessImageKind } from '../types/api';

export const businessImageService = {
  /** Admin: uploads or replaces the business logo / signature (base64 PNG or JPEG, at most 500 KB). */
  async upload(businessId: number, kind: BusinessImageKind, contentType: string, base64: string): Promise<void> {
    await apiClient.put(apiEndpoints.businessImage(businessId, kind), { contentType, base64 });
  },
  async remove(businessId: number, kind: BusinessImageKind): Promise<void> {
    await apiClient.delete(apiEndpoints.businessImage(businessId, kind));
  },
  /** Loads a stored image as a data URI for display (the API needs the bearer token, so a plain <Image uri> cannot be used). */
  async load(businessId: number, kind: BusinessImageKind): Promise<string | null> {
    try {
      const response = await apiClient.get<ArrayBuffer>(apiEndpoints.businessImage(businessId, kind), { responseType: 'arraybuffer', headers: { Accept: 'image/*' } });
      const type = String((response.headers as Record<string, unknown>)?.['content-type'] ?? 'image/png');
      return `data:${type};base64,${bytesToBase64(new Uint8Array(response.data))}`;
    } catch {
      return null;
    }
  },
};
