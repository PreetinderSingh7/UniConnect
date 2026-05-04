import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

import StudentDashboard from '../screens/student/StudentDashboard';
import StudentAttendance from '../screens/student/StudentAttendance';
import StudentMarks from '../screens/student/StudentMarks';
import StudentTimetable from '../screens/student/StudentTimetable';
import StudentGroups from '../screens/student/StudentGroups';
import StudentClassroom from '../screens/student/StudentClassroom';
import StudentPlacement from '../screens/student/StudentPlacement';
import StudentHostel from '../screens/student/StudentHostel';
import StudentGatePass from '../screens/student/StudentGatePass';
import StudentSummary from '../screens/student/StudentSummary';
import StudentProfile from '../screens/student/StudentProfile';
import AIAssistant from '../screens/student/AIAssistant';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="StudentDashboard" component={StudentDashboard} />
      <Stack.Screen name="StudentSummary" component={StudentSummary} />
      <Stack.Screen name="StudentProfile" component={StudentProfile} />
    </Stack.Navigator>
  );
}

function GroupsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="StudentGroups" component={StudentGroups} />
      <Stack.Screen name="StudentClassroom" component={StudentClassroom} />
    </Stack.Navigator>
  );
}

function HostelStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="StudentHostel" component={StudentHostel} />
      <Stack.Screen name="StudentGatePass" component={StudentGatePass} />
    </Stack.Navigator>
  );
}

export default function StudentNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bg2,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 65,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.purple,
        tabBarInactiveTintColor: colors.text3,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        tabBarIcon: ({ color, size, focused }) => {
          const icons = {
            Home: focused ? 'home' : 'home-outline',
            Attendance: focused ? 'calendar' : 'calendar-outline',
            Marks: focused ? 'bar-chart' : 'bar-chart-outline',
            Timetable: focused ? 'time' : 'time-outline',
            Groups: focused ? 'chatbubbles' : 'chatbubbles-outline',
            More: focused ? 'grid' : 'grid-outline',
          };
          return <Ionicons name={icons[route.name]} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeStack} />
      <Tab.Screen name="Attendance" component={StudentAttendance} />
      <Tab.Screen name="Marks" component={StudentMarks} />
      <Tab.Screen name="Timetable" component={StudentTimetable} />
      <Tab.Screen name="Groups" component={GroupsStack} />
      <Tab.Screen name="More" component={MoreStack} />
    </Tab.Navigator>
  );
}

function MoreStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MoreHome" component={MoreHome} />
      <Stack.Screen name="StudentPlacement" component={StudentPlacement} />
      <Stack.Screen name="StudentHostelStack" component={HostelStack} />
      <Stack.Screen name="StudentSummaryFull" component={StudentSummary} />
      <Stack.Screen name="AIAssistant" component={AIAssistant} />
      <Stack.Screen name="StudentProfileFull" component={StudentProfile} />
    </Stack.Navigator>
  );
}

import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';

function MoreHome({ navigation }) {
  const { user, logout } = useAuth();
  const items = [
    { label: 'Placements', icon: 'briefcase-outline', screen: 'StudentPlacement' },
    { label: 'Hostel', icon: 'bed-outline', screen: 'StudentHostelStack' },
    { label: 'AI Summary', icon: 'sparkles-outline', screen: 'StudentSummaryFull' },
    { label: 'AI Assistant', icon: 'chatbubble-ellipses-outline', screen: 'AIAssistant' },
    { label: 'Profile', icon: 'person-outline', screen: 'StudentProfileFull' },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 20, paddingTop: 60 }}>
      <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800', marginBottom: 24 }}>More</Text>
      {items.map((item) => (
        <TouchableOpacity
          key={item.label}
          onPress={() => navigation.navigate(item.screen)}
          style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border }}
        >
          <Ionicons name={item.icon} size={22} color={colors.purple} />
          <Text style={{ color: colors.text, marginLeft: 14, fontSize: 16, fontWeight: '600' }}>{item.label}</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.text3} style={{ marginLeft: 'auto' }} />
        </TouchableOpacity>
      ))}
      <TouchableOpacity
        onPress={logout}
        style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.redLight, borderRadius: 14, padding: 16, marginTop: 12, borderWidth: 1, borderColor: colors.red }}
      >
        <Ionicons name="log-out-outline" size={22} color={colors.red} />
        <Text style={{ color: colors.red, marginLeft: 14, fontSize: 16, fontWeight: '600' }}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}
