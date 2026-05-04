import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import SuperAdminDashboard from '../screens/superadmin/SuperAdminDashboard';

const Stack = createStackNavigator();

export default function SuperAdminNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SuperAdminDashboard" component={SuperAdminDashboard} />
    </Stack.Navigator>
  );
}