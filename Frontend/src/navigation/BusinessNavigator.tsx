import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../constants/colors';
import { BusinessDetailScreen } from '../screens/Business/BusinessDetailScreen';
import { BusinessListScreen } from '../screens/Business/BusinessListScreen';
import { ExpenseFormScreen } from '../screens/Expenses/ExpenseFormScreen';
import { ExpenseListScreen } from '../screens/Expenses/ExpenseListScreen';
import { strings } from '../constants/strings';
import type { BusinessStackParamList } from './types';

const Stack = createNativeStackNavigator<BusinessStackParamList>();

export function BusinessNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.background }, headerShadowVisible: false, headerTintColor: colors.primary, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="BusinessList" component={BusinessListScreen} options={{ headerShown: false }} />
      <Stack.Screen name="BusinessDetail" component={BusinessDetailScreen} options={({ route }) => ({ title: route.params.name ?? 'Business' })} />
      <Stack.Screen name="ExpenseList" component={ExpenseListScreen} options={{ title: strings.expenses.title }} />
      <Stack.Screen name="ExpenseForm" component={ExpenseFormScreen} options={({ route }) => ({ title: route.params.expenseId ? strings.expenses.edit : strings.expenses.add })} />
    </Stack.Navigator>
  );
}
