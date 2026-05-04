import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import AdminDashboard from '../screens/admin/AdminDashboard';
import ManageStudents from '../screens/admin/ManageStudents';
import ManageTeachers from '../screens/admin/ManageTeachers';
import ManageSubjects from '../screens/admin/ManageSubjects';
import ManageClassrooms from '../screens/admin/ManageClassrooms';
import ManagePlacements from '../screens/admin/ManagePlacements';
import ManageTimetable from '../screens/admin/ManageTimetable';
import ManageHostel from '../screens/admin/ManageHostel';

const Drawer = createDrawerNavigator();

function CustomDrawer({ navigation }) {
  const { user, logout } = useAuth();
  const items = [
    { label: 'Dashboard', icon: 'home-outline', screen: 'AdminDashboard' },
    { label: 'Students', icon: 'people-outline', screen: 'ManageStudents' },
    { label: 'Teachers', icon: 'person-outline', screen: 'ManageTeachers' },
    { label: 'Subjects', icon: 'book-outline', screen: 'ManageSubjects' },
    { label: 'Classrooms', icon: 'school-outline', screen: 'ManageClassrooms' },
    { label: 'Placements', icon: 'briefcase-outline', screen: 'ManagePlacements' },
    { label: 'Timetable', icon: 'time-outline', screen: 'ManageTimetable' },
    { label: 'Hostel', icon: 'bed-outline', screen: 'ManageHostel' },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg2, paddingTop: 60 }}>
      <View style={{ padding: 20, borderBottomWidth: 1, borderColor: colors.border, marginBottom: 10 }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.purpleLight, justifyContent: 'center', alignItems: 'center', marginBottom: 10 }}>
          <Text style={{ color: colors.purple, fontSize: 22, fontWeight: '800' }}>{user?.name?.[0]?.toUpperCase()}</Text>
        </View>
        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{user?.name}</Text>
        <Text style={{ color: colors.text3, fontSize: 12 }}>Admin • {user?.universityCode}</Text>
      </View>
      {items.map((item) => (
        <TouchableOpacity key={item.label} onPress={() => navigation.navigate(item.screen)} style={{ flexDirection: 'row', alignItems: 'center', padding: 16, paddingHorizontal: 20 }}>
          <Ionicons name={item.icon} size={20} color={colors.text2} />
          <Text style={{ color: colors.text2, marginLeft: 14, fontSize: 15 }}>{item.label}</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity onPress={logout} style={{ flexDirection: 'row', alignItems: 'center', padding: 16, paddingHorizontal: 20, marginTop: 'auto', marginBottom: 30 }}>
        <Ionicons name="log-out-outline" size={20} color={colors.red} />
        <Text style={{ color: colors.red, marginLeft: 14, fontSize: 15 }}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function AdminNavigator() {
  return (
    <Drawer.Navigator drawerContent={(props) => <CustomDrawer {...props} />} screenOptions={{ headerShown: false, drawerStyle: { width: 280 } }}>
      <Drawer.Screen name="AdminDashboard" component={AdminDashboard} />
      <Drawer.Screen name="ManageStudents" component={ManageStudents} />
      <Drawer.Screen name="ManageTeachers" component={ManageTeachers} />
      <Drawer.Screen name="ManageSubjects" component={ManageSubjects} />
      <Drawer.Screen name="ManageClassrooms" component={ManageClassrooms} />
      <Drawer.Screen name="ManagePlacements" component={ManagePlacements} />
      <Drawer.Screen name="ManageTimetable" component={ManageTimetable} />
      <Drawer.Screen name="ManageHostel" component={ManageHostel} />
    </Drawer.Navigator>
  );
}