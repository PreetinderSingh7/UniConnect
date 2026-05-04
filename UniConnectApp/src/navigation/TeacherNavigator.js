import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import TeacherDashboard from '../screens/teacher/TeacherDashboard';
import TeacherAttendance from '../screens/teacher/TeacherAttendance';
import TeacherMarks from '../screens/teacher/TeacherMarks';
import TeacherClassroom from '../screens/teacher/TeacherClassroom';
import TeacherAssignments from '../screens/teacher/TeacherAssignments';
import { View, Text, TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function DashStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="TeacherDashboard" component={TeacherDashboard} />
      <Stack.Screen name="TeacherClassroom" component={TeacherClassroom} />
    </Stack.Navigator>
  );
}

function AttendStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="TeacherAttendance" component={TeacherAttendance} />
    </Stack.Navigator>
  );
}

function MoreTeacher({ navigation }) {
  const { logout } = useAuth();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 20, paddingTop: 60 }}>
      <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800', marginBottom: 24 }}>More</Text>
      <TouchableOpacity onPress={() => navigation.navigate('TeacherAssignments')} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border }}>
        <Ionicons name="document-text-outline" size={22} color={colors.purple} />
        <Text style={{ color: colors.text, marginLeft: 14, fontSize: 16, fontWeight: '600' }}>Assignments</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.text3} style={{ marginLeft: 'auto' }} />
      </TouchableOpacity>
      <TouchableOpacity onPress={logout} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.redLight, borderRadius: 14, padding: 16, marginTop: 12, borderWidth: 1, borderColor: colors.red }}>
        <Ionicons name="log-out-outline" size={22} color={colors.red} />
        <Text style={{ color: colors.red, marginLeft: 14, fontSize: 16, fontWeight: '600' }}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

function MoreStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MoreTeacher" component={MoreTeacher} />
      <Stack.Screen name="TeacherAssignments" component={TeacherAssignments} />
    </Stack.Navigator>
  );
}

export default function TeacherNavigator() {
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      headerShown: false,
      tabBarStyle: { backgroundColor: colors.bg2, borderTopColor: colors.border, height: 65, paddingBottom: 8, paddingTop: 8 },
      tabBarActiveTintColor: colors.purple,
      tabBarInactiveTintColor: colors.text3,
      tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      tabBarIcon: ({ color, focused }) => {
        const icons = { Dashboard: focused ? 'home' : 'home-outline', Attendance: focused ? 'calendar' : 'calendar-outline', Marks: focused ? 'bar-chart' : 'bar-chart-outline', More: focused ? 'grid' : 'grid-outline' };
        return <Ionicons name={icons[route.name]} size={22} color={color} />;
      },
    })}>
      <Tab.Screen name="Dashboard" component={DashStack} />
      <Tab.Screen name="Attendance" component={AttendStack} />
      <Tab.Screen name="Marks" component={TeacherMarks} />
      <Tab.Screen name="More" component={MoreStack} />
    </Tab.Navigator>
  );
}