import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import api from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigation = useNavigation();
  const [data, setData] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [dashRes, clsRes] = await Promise.all([
        api.get('/student/dashboard'),
        api.get('/student/classrooms'),
      ]);
      setData(dashRes.data);
      setClassrooms(clsRes.data || []);
    } catch (e) {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Loader message="Loading dashboard..." />;

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.purple} />}>
      {/* Header */}
      <LinearGradient colors={['#0d0d2b', '#13133d']} style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>{greeting()} 👋</Text>
            <Text style={styles.userName}>{user?.name}</Text>
            <View style={styles.badgeRow}>
              <View style={styles.badge}><Text style={styles.badgeText}>Year {user?.year}</Text></View>
              <View style={[styles.badge, { backgroundColor: colors.cyanLight, borderColor: colors.cyan }]}><Text style={[styles.badgeText, { color: colors.cyan }]}>Sec {user?.section}</Text></View>
            </View>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('StudentSummary')} style={styles.aiBtn}>
            <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.aiBtnGrad}>
              <Ionicons name="sparkles" size={20} color="#fff" />
            </LinearGradient>
            <Text style={styles.aiBtnText}>Summary</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <View style={styles.body}>
        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard label="Classrooms" value={data?.classrooms || classrooms.length || 0} icon="school-outline" color={colors.purple} />
          <StatCard label="Attendance" value={`${data?.attendancePercent || 0}%`} icon="calendar-outline" color={colors.green} />
        </View>
        <View style={styles.statsRow}>
          <StatCard label="Notices" value={data?.notifications?.length || 0} icon="notifications-outline" color={colors.cyan} />
          <StatCard label="Assignments" value={data?.assignments?.length || 0} icon="document-text-outline" color={colors.yellow} />
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Access</Text>
        <View style={styles.quickGrid}>
          {[
            { label: 'Attendance', icon: 'calendar', color: colors.green, tab: 'Attendance' },
            { label: 'Marks', icon: 'bar-chart', color: colors.cyan, tab: 'Marks' },
            { label: 'Timetable', icon: 'time', color: colors.yellow, tab: 'Timetable' },
            { label: 'Groups', icon: 'chatbubbles', color: colors.purple, tab: 'Groups' },
            { label: 'AI Assistant', icon: 'chatbubble-ellipses', color: colors.pink, stack: 'More', screen: 'AIAssistant' },
            { label: 'Profile', icon: 'person', color: colors.cyan, stack: 'Home', screen: 'StudentProfile' },
          ].map(item => (
            <TouchableOpacity
              key={item.label}
              onPress={() => item.stack ? navigation.getParent()?.navigate(item.stack, { screen: item.screen }) : navigation.getParent()?.navigate(item.tab)}
              style={styles.quickCard}
            >
              <View style={[styles.quickIcon, { backgroundColor: item.color + '20' }]}>
                <Ionicons name={item.icon} size={26} color={item.color} />
              </View>
              <Text style={styles.quickLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Classrooms */}
        {classrooms.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>My Classrooms</Text>
            {classrooms.slice(0, 4).map(cls => (
              <TouchableOpacity key={cls._id} onPress={() => navigation.navigate('Groups', { screen: 'StudentClassroom', params: { classroomId: cls._id } })} style={styles.classCard}>
                <LinearGradient colors={[colors.purple + '20', colors.cyan + '10']} style={styles.classGrad}>
                  <Ionicons name="school" size={22} color={colors.purple} />
                  <View style={{ marginLeft: 14, flex: 1 }}>
                    <Text style={styles.className}>{cls.name}</Text>
                    <Text style={styles.classSub}>{cls.subject?.name} • {cls.teacher?.name}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.text3} />
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { paddingTop: 60, paddingBottom: 24, paddingHorizontal: 20 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  greeting: { color: colors.text3, fontSize: 14, marginBottom: 4 },
  userName: { color: colors.text, fontSize: 24, fontWeight: '900', marginBottom: 10 },
  badgeRow: { flexDirection: 'row', gap: 8 },
  badge: { backgroundColor: colors.purpleLight, borderWidth: 1, borderColor: colors.purple, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: colors.purple, fontSize: 12, fontWeight: '700' },
  aiBtn: { alignItems: 'center' },
  aiBtnGrad: { width: 50, height: 50, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  aiBtnText: { color: colors.text3, fontSize: 11, fontWeight: '600' },
  body: { padding: 16 },
  statsRow: { flexDirection: 'row', marginBottom: 4 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 20, marginBottom: 14 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  quickCard: { width: '46%', backgroundColor: colors.card, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  quickIcon: { width: 52, height: 52, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  quickLabel: { color: colors.text2, fontSize: 13, fontWeight: '700' },
  classCard: { borderRadius: 14, marginBottom: 10, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  classGrad: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  className: { color: colors.text, fontWeight: '700', fontSize: 15 },
  classSub: { color: colors.text3, fontSize: 12, marginTop: 2 },
});
