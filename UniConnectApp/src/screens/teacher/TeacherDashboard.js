import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import api from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const navigation = useNavigation();
  const [data, setData] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [dashRes, classRes] = await Promise.all([
        api.get('/teacher/dashboard'),
        api.get('/teacher/classrooms'),
      ]);
      setData(dashRes.data);
      setClassrooms(classRes.data.classrooms || []);
    } catch (e) {} finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Loader message="Loading dashboard..." />;

  const filtered = classrooms.filter(c => c.name?.toLowerCase().includes(search.toLowerCase()) || c.subject?.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={`Hey, ${user?.name?.split(' ')[0]}!`} subtitle="Teacher Dashboard" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.purple} />}>
        <View style={styles.statsRow}>
          <StatCard label="Classrooms" value={data?.stats?.classrooms || 0} icon="school-outline" color={colors.purple} />
          <StatCard label="Students" value={data?.stats?.students || 0} icon="people-outline" color={colors.cyan} />
        </View>
        <View style={styles.statsRow}>
          <StatCard label="Assignments" value={data?.stats?.assignments || 0} icon="document-text-outline" color={colors.yellow} />
          <StatCard label="Avg Attendance" value={`${data?.stats?.avgAttendance || 0}%`} icon="calendar-outline" color={colors.green} />
        </View>

        <Text style={styles.sectionTitle}>My Classrooms</Text>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={colors.text3} />
          <TextInput style={styles.searchInput} value={search} onChangeText={setSearch} placeholder="Search classrooms..." placeholderTextColor={colors.text3} />
        </View>

        {filtered.map(cls => (
          <TouchableOpacity key={cls._id} onPress={() => navigation.navigate('TeacherClassroom', { classroomId: cls._id, classroomName: cls.name })} style={styles.clsCard}>
            <View style={[styles.clsIcon, { backgroundColor: colors.purple + '20' }]}>
              <Text style={{ color: colors.purple, fontWeight: '800', fontSize: 16 }}>{cls.subject?.name?.[0] || cls.name?.[0]}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.clsName}>{cls.name}</Text>
              <Text style={styles.clsSub}>{cls.subject?.name} • Year {cls.year} Sec {cls.section}</Text>
              <Text style={styles.clsMeta}>{cls.students?.length || 0} students</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.text3} />
          </TouchableOpacity>
        ))}
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  statsRow: { flexDirection: 'row', marginBottom: 4 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 16, marginBottom: 14 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 14 },
  searchInput: { flex: 1, color: colors.text, paddingVertical: 12, paddingHorizontal: 10, fontSize: 15 },
  clsCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  clsIcon: { width: 46, height: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  clsName: { color: colors.text, fontWeight: '700', fontSize: 15, marginBottom: 3 },
  clsSub: { color: colors.text3, fontSize: 13 },
  clsMeta: { color: colors.purple, fontSize: 12, fontWeight: '600', marginTop: 2 },
});