import { apiEndpoints } from '../constants/apiEndpoints';
import type { PaymentHistory, ReversePaymentRequest, SavePaymentRequest } from '../types/api';
import { apiClient } from '../utils/apiClient';

/** Every call returns the sale's full payment history, including the server's received / outstanding / status. */
export const paymentService = {
  async history(businessId: number, saleId: number): Promise<PaymentHistory> {
    return (await apiClient.get<PaymentHistory>(apiEndpoints.payments(businessId, saleId))).data;
  },
  async record(businessId: number, saleId: number, body: SavePaymentRequest): Promise<PaymentHistory> {
    return (await apiClient.post<PaymentHistory>(apiEndpoints.payments(businessId, saleId), body)).data;
  },
  async update(businessId: number, saleId: number, id: number, body: SavePaymentRequest): Promise<PaymentHistory> {
    return (await apiClient.put<PaymentHistory>(apiEndpoints.payment(businessId, saleId, id), body)).data;
  },
  async reverse(businessId: number, saleId: number, id: number, body: ReversePaymentRequest): Promise<PaymentHistory> {
    return (await apiClient.post<PaymentHistory>(apiEndpoints.paymentReverse(businessId, saleId, id), body)).data;
  },
};
