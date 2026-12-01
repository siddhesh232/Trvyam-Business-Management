import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../constants/colors';
import { BusinessDetailScreen } from '../screens/Business/BusinessDetailScreen';
import { BusinessListScreen } from '../screens/Business/BusinessListScreen';
import type { BusinessStackParamList } from './types';

const Stack = createNativeStackNavigator<BusinessStackParamList>();

export function BusinessNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.background }, headerShadowVisible: false, headerTintColor: colors.primary, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="BusinessList" component={BusinessListScreen} options={{ headerShown: false }} />
      <Stack.Screen name="BusinessDetail" component={BusinessDetailScreen} options={({ route }) => ({ title: route.params.name ?? 'Business' })} />
    </Stack.Navigator>
  );
}
