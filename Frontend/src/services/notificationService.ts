import { apiEndpoints } from '../constants/apiEndpoints';
import { apiClient } from '../utils/apiClient';
import type { Notifications } from '../types/api';

export const notificationService = {
  async get(): Promise<Notifications> {
    return (await apiClient.get<Notifications>(apiEndpoints.notifications)).data;
  },
};
