import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import HomeScreen from './screens/HomeScreen';
import PreparednessScreen from './screens/PreparednessScreen';
import AlertsScreen from './screens/AlertsScreen';
import ResourceScreen from './screens/ResourceScreen';

const Tab = createBottomTabNavigator();

const ICONS = {
  Home: 'home',
  Preparedness: 'checkmark-done-circle',
  Alerts: 'warning',
  Resources: 'medkit',
};

// Wraps the tab navigator so I can read the device's safe area insets
// (e.g. Android's on-screen navigation bar) and pad the tab bar accordingly.
// Without this, the tab bar's fixed height can overlap with the system
// navigation bar on Android devices, making the tabs unreachable/mispressed.
function AppTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#cc0000',
        tabBarInactiveTintColor: '#888888',
        tabBarStyle: {
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom + 4,
          paddingTop: 4,
        },
        tabBarLabelStyle: { fontSize: 11 },
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={ICONS[route.name]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Preparedness" component={PreparednessScreen} />
      <Tab.Screen name="Alerts" component={AlertsScreen} />
      <Tab.Screen name="Resources" component={ResourceScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <AppTabs />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}