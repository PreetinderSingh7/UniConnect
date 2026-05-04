import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Alert, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';
import Header from '../../components/common/Header';

const { width } = Dimensions.get('window');

const QUICK_ACTIONS = [
  { label: 'Students',   icon: 'people',    screen: 'ManageStudents',   color: colors.cyan },
  { label: 'Teachers',   icon: 'person',    screen: 'ManageTeachers',   color: colors.purple },
  { label: 'Subjects',   icon: 'book',      screen: 'ManageSubjects',   color: colors.green },
  { label: 'Classrooms', icon: 'school',    screen: 'ManageClassrooms', color: colors.yellow },
  { label: 'Placements', icon: 'briefcase', screen: 'ManagePlacements', color: colors.pink },
  { label: 'Timetable',  icon: 'calendar',  screen: 'ManageTimetable',  color: colors.cyan },
  { label: 'Hostel',     icon: 'home',      screen: 'ManageHostel',     color: colors.purple },
];

export default function AdminDashboard({ navigation }) {
  const [stats, setStats]               = useState(null);
  const [pendingTeachers, setPending]   = useState([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);

  const fetchData = async () => {
    try {
      const [statsRes, teachRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/teachers'),
      ]);
      setStats(statsRes.data);
      setPending((teachRes.data || []).filter(t => !t.isApproved));
    } catch (e) {
      Alert.alert('Error', 'Failed to load dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const onRefresh = useCallback(() => { setRefreshing(true); fetchData(); }, []);

  const handleApprove = async (id) => {
    try {
      await api.post(`/admin/teachers/${id}/approve`);
      fetchData();
    } catch {
      Alert.alert('Error', 'Approval failed');
    }
  };

  const handleReject = async (id) => {
    Alert.alert('Reject Teacher', 'Are you sure?', [
      { text: 'Cancel' },
      {
        text: 'Reject', style: 'destructive',
        onPress: async () => {
          try { await api.delete(`/admin/teachers/${id}/reject`); fetchData(); }
          catch { Alert.alert('Error', 'Rejection failed'); }
        },
      },
    ]);
  };

  if (loading) return <Loader />;

  return (
    <View style={styles.container}>
      <Header title="Admin Panel" subtitle="University Management System" showMenu showLogout />
      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.purple} />}
      >
      <LinearGradient colors={['#1a0533', colors.bg]} style={styles.header}>
        <Text style={styles.headerTitle}>⚙️ Admin Panel</Text>
        <Text style={styles.headerSub}>University Management System</Text>
      </LinearGradient>

      {/* Stats */}
      <View style={styles.statsRow}>
        <StatCard icon="people"    label="Students"   value={stats?.students   || 0} color={colors.cyan}   />
        <StatCard icon="person"    label="Teachers"   value={stats?.teachers   || 0} color={colors.purple} />
        <StatCard icon="school"    label="Classrooms" value={stats?.classrooms || 0} color={colors.green}  />
        <StatCard icon="book"      label="Subjects"   value={stats?.subjects   || 0} color={colors.yellow} />
      </View>

      {/* Pending Approvals */}
      {pendingTeachers.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="time" size={18} color={colors.yellow} />
            <Text style={styles.sectionTitle}>Pending Approvals ({pendingTeachers.length})</Text>
          </View>
          {pendingTeachers.map(t => (
            <View key={t._id} style={styles.pendingCard}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{t.name?.[0]?.toUpperCase()}</Text>
              </View>
              <View style={styles.pendingInfo}>
                <Text style={styles.pendingName}>{t.name}</Text>
                <Text style={styles.pendingEmail}>{t.email}</Text>
                <Text style={styles.pendingDept}>{t.department}</Text>
              </View>
              <View style={styles.pendingActions}>
                <TouchableOpacity onPress={() => handleApprove(t._id)} style={styles.approveBtn}>
                  <Ionicons name="checkmark-circle" size={30} color={colors.green} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleReject(t._id)} style={styles.rejectBtn}>
                  <Ionicons name="close-circle" size={30} color={colors.red} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="flash" size={18} color={colors.cyan} />
          <Text style={styles.sectionTitle}>Quick Actions</Text>
        </View>
        <View style={styles.actionsGrid}>
          {QUICK_ACTIONS.map(a => (
            <TouchableOpacity
              key={a.screen}
              style={styles.actionCard}
              onPress={() => navigation.navigate(a.screen)}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={[a.color + '33', a.color + '11']}
                style={styles.actionIconWrap}
              >
                <Ionicons name={a.icon} size={26} color={a.color} />
              </LinearGradient>
              <Text style={styles.actionLabel}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: colors.bg },
  header:         { padding: 24, paddingTop: 50, paddingBottom: 32 },
  headerTitle:    { fontSize: 26, fontWeight: '800', color: colors.text },
  headerSub:      { fontSize: 13, color: colors.text3, marginTop: 4 },
  statsRow:       { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 },
  section:        { marginHorizontal: 16, marginBottom: 20 },
  sectionHeader:  { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle:   { fontSize: 15, fontWeight: '700', color: colors.text },
  pendingCard:    {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.glass,
    borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border,
    marginBottom: 10,
  },
  avatarCircle:   {
    width: 42, height: 42, borderRadius: 21, backgroundColor: colors.purple + '44',
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  avatarText:     { color: colors.purple, fontSize: 18, fontWeight: '700' },
  pendingInfo:    { flex: 1 },
  pendingName:    { fontSize: 14, fontWeight: '600', color: colors.text },
  pendingEmail:   { fontSize: 12, color: colors.text3, marginTop: 2 },
  pendingDept:    { fontSize: 11, color: colors.cyan, marginTop: 2 },
  pendingActions: { flexDirection: 'row', gap: 6 },
  approveBtn:     { padding: 2 },
  rejectBtn:      { padding: 2 },
  actionsGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  actionCard:     {
    width: (width - 64) / 3,
    backgroundColor: colors.glass, borderRadius: 16,
    padding: 16, alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  actionIconWrap: {
    width: 52, height: 52, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', marginBottom: 10,
  },
  actionLabel:    { fontSize: 11, color: colors.text2, fontWeight: '600', textAlign: 'center' },
});
