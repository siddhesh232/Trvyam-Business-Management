import { useCallback } from 'react';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import type { MainTabParamList } from '../navigation/types';

/** Opens a business from anywhere inside the main tabs (dashboard rows, business list). */
export function useOpenBusiness() {
  const navigation = useNavigation<NavigationProp<MainTabParamList>>();
  return useCallback(
    (businessId: number, name?: string) => navigation.navigate('Businesses', { screen: 'BusinessDetail', params: { businessId, name } }),
    [navigation],
  );
}
