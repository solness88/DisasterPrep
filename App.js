import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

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

export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: '#cc0000',
          tabBarInactiveTintColor: '#888888',
          tabBarStyle: { paddingBottom: 4, paddingTop: 4, height: 60 },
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
    </NavigationContainer>
  );
}