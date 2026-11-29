import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Icon } from '../components/common/Icon';
import { colors } from '../constants/colors';
import { strings } from '../constants/strings';
import { BusinessListScreen } from '../screens/Business/BusinessListScreen';
import { DashboardScreen } from '../screens/Dashboard/DashboardScreen';
import { ProfileNavigator } from './ProfileNavigator';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

type TabIconProps = { color: string; size: number };
const DashboardIcon = ({ color, size }: TabIconProps) => <Icon name="home" color={color} size={size} />;
const BusinessesIcon = ({ color, size }: TabIconProps) => <Icon name="building" color={color} size={size} />;
const ProfileIcon = ({ color, size }: TabIconProps) => <Icon name="user" color={color} size={size} />;

export function MainNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}>
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: strings.dashboard.title, tabBarIcon: DashboardIcon }}
      />
      <Tab.Screen
        name="Businesses"
        component={BusinessListScreen}
        options={{ title: strings.business.title, tabBarIcon: BusinessesIcon }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileNavigator}
        options={{ title: strings.profile.title, tabBarIcon: ProfileIcon }}
      />
    </Tab.Navigator>
  );
}
