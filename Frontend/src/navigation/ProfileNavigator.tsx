import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../constants/colors';
import { strings } from '../constants/strings';
import { AuditLogScreen } from '../screens/Audit/AuditLogScreen';
import { ChangePasswordScreen } from '../screens/Profile/ChangePasswordScreen';
import { EditProfileScreen } from '../screens/Profile/EditProfileScreen';
import { ProfileScreen } from '../screens/Profile/ProfileScreen';
import { SettingsScreen } from '../screens/Settings/SettingsScreen';
import type { ProfileStackParamList } from './types';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export function ProfileNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.background }, headerShadowVisible: false, headerTintColor: colors.primary, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="ProfileHome" component={ProfileScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ title: strings.profile.changePassword }} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: strings.profile.editTitle }} />
      <Stack.Screen name="AuditLog" component={AuditLogScreen} options={{ title: strings.audit.title }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: strings.settings.title }} />
    </Stack.Navigator>
  );
}
