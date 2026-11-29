import React, { useEffect, useState } from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import RNBootSplash from 'react-native-bootsplash';
import { colors } from '../constants/colors';
import { appConstants } from '../constants/appConstants';
import { SplashErrorScreen } from '../screens/Splash/SplashErrorScreen';
import { SplashScreen } from '../screens/Splash/SplashScreen';
import { bootstrapSession } from '../store/actions/authActions';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAuthStatus } from '../store/selectors/authSelectors';
import { AuthNavigator } from './AuthNavigator';
import { MainNavigator } from './MainNavigator';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

const navigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.background, card: colors.surface, text: colors.text, border: colors.border },
};

/**
 * Root navigation. Which tree is mounted is derived purely from the session state, so a restricted screen can never
 * be reached by deep-linking or "back" while signed out, and signing out immediately tears the Main tree down.
 */
export function AppNavigator() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectAuthStatus);
  const [minimumElapsed, setMinimumElapsed] = useState(appConstants.splashMinMs <= 0);

  useEffect(() => {
    dispatch(bootstrapSession());
    if (appConstants.splashMinMs <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => setMinimumElapsed(true), appConstants.splashMinMs);
    return () => clearTimeout(timer);
  }, [dispatch]);

  const booting = !minimumElapsed || status === 'idle' || status === 'bootstrapping';

  return (
    <NavigationContainer theme={navigationTheme} onReady={() => RNBootSplash.hide({ fade: true })}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {booting ? (
          <Stack.Screen name="Splash" component={SplashScreen} />
        ) : status === 'error' ? (
          <Stack.Screen name="SplashError" component={SplashErrorScreen} />
        ) : status === 'authenticated' ? (
          <Stack.Screen name="Main" component={MainNavigator} />
        ) : (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
