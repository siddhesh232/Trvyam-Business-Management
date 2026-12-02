import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../constants/colors';
import { strings } from '../constants/strings';
import { MemberFormScreen } from '../screens/Members/MemberFormScreen';
import { MemberListScreen } from '../screens/Members/MemberListScreen';
import { MemberPasswordScreen } from '../screens/Members/MemberPasswordScreen';
import type { MemberStackParamList } from './types';

const Stack = createNativeStackNavigator<MemberStackParamList>();

export function MemberNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.background }, headerShadowVisible: false, headerTintColor: colors.primary, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="MemberList" component={MemberListScreen} options={{ headerShown: false }} />
      <Stack.Screen name="MemberForm" component={MemberFormScreen} options={({ route }) => ({ title: route.params.userId ? strings.members.edit : strings.members.add })} />
      <Stack.Screen name="MemberPassword" component={MemberPasswordScreen} options={{ title: strings.members.setPasswordTitle }} />
    </Stack.Navigator>
  );
}
