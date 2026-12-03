import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../constants/colors';
import { strings } from '../constants/strings';
import { ProductFormScreen } from '../screens/Products/ProductFormScreen';
import { ProductListScreen } from '../screens/Products/ProductListScreen';
import type { ProductStackParamList } from './types';

const Stack = createNativeStackNavigator<ProductStackParamList>();

export function ProductNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.background }, headerShadowVisible: false, headerTintColor: colors.primary, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="ProductList" component={ProductListScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ProductForm" component={ProductFormScreen} options={({ route }) => ({ title: route.params.productId ? strings.products.edit : strings.products.add })} />
    </Stack.Navigator>
  );
}
