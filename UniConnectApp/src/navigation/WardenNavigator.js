import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import WardenDashboard from '../screens/warden/WardenDashboard';
import WardenStudents from '../screens/warden/WardenStudents';
import WardenGatePasses from '../screens/warden/WardenGatePasses';
import WardenPayments from '../screens/warden/WardenPayments';

const Tab = createBottomTabNavigator();

export default function WardenNavigator() {
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      headerShown: false,
      tabBarStyle: { backgroundColor: colors.bg2, borderTopColor: colors.border, height: 65, paddingBottom: 8, paddingTop: 8 },
      tabBarActiveTintColor: colors.cyan,
      tabBarInactiveTintColor: colors.text3,
      tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      tabBarIcon: ({ color, focused }) => {
        const icons = { Dashboard: focused ? 'home' : 'home-outline', Students: focused ? 'people' : 'people-outline', 'Gate Passes': focused ? 'exit' : 'exit-outline', Payments: focused ? 'card' : 'card-outline' };
        return <Ionicons name={icons[route.name]} size={22} color={color} />;
      },
    })}>
      <Tab.Screen name="Dashboard" component={WardenDashboard} />
      <Tab.Screen name="Students" component={WardenStudents} />
      <Tab.Screen name="Gate Passes" component={WardenGatePasses} />
      <Tab.Screen name="Payments" component={WardenPayments} />
    </Tab.Navigator>
  );
}