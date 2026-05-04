import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from '../context/AuthContext';
import AuthNavigator from './AuthNavigator';
import StudentNavigator from './StudentNavigator';
import TeacherNavigator from './TeacherNavigator';
import AdminNavigator from './AdminNavigator';
import WardenNavigator from './WardenNavigator';
import SuperAdminNavigator from './SuperAdminNavigator';
import { colors } from '../theme/colors';

const Stack = createStackNavigator();

export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.purple} />
      </View>
    );
  }

  const getNavigator = () => {
    if (!user) return <AuthNavigator />;
    switch (user.role) {
      case 'student': return <StudentNavigator />;
      case 'teacher': return <TeacherNavigator />;
      case 'admin': return <AdminNavigator />;
      case 'warden': return <WardenNavigator />;
      case 'superadmin': return <SuperAdminNavigator />;
      default: return <AuthNavigator />;
    }
  };

  return (
    <NavigationContainer>
      {getNavigator()}
    </NavigationContainer>
  );
}