import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../constants/colors';
import { strings } from '../constants/strings';
import { AdminForgotPasswordScreen } from '../screens/Authentication/AdminForgotPasswordScreen';
import { AdminResetPasswordScreen } from '../screens/Authentication/AdminResetPasswordScreen';
import { LoginScreen } from '../screens/Authentication/LoginScreen';
import type { AuthStackParamList } from './types';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Login"
      screenOptions={{ headerStyle: { backgroundColor: colors.background }, headerShadowVisible: false, headerTintColor: colors.primary, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ForgotPassword" component={AdminForgotPasswordScreen} options={{ title: strings.auth.forgotTitle }} />
      <Stack.Screen name="ResetPassword" component={AdminResetPasswordScreen} options={{ title: strings.auth.resetTitle }} />
    </Stack.Navigator>
  );
}
