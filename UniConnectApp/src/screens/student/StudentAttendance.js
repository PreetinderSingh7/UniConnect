import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';

export default function StudentAttendance() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/student/attendance');
      setData(res.data || []);
    } catch (e) {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Loader message="Loading attendance..." />;

  const getColor = (pct) => {
    if (pct >= 75) return colors.green;
    if (pct >= 60) return colors.yellow;
    return colors.red;
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="My Attendance" subtitle="Per subject breakdown" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.purple} />}>
        {data.length === 0 ? <EmptyState icon="calendar-outline" title="No attendance data" subtitle="Enroll in classrooms first" /> : data.map(item => {
          const pct = Math.round(Number(item.percentage || 0));
          const stats = { present: item.present || 0, absent: Math.max((item.total || 0) - (item.present || 0), 0), total: item.total || 0 };
          const clr = getColor(pct);
          return (
            <View key={item.classroom?.id || item.classroom?._id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.subjectName}>{item.classroom?.subject?.name || item.classroom?.name || 'Subject'}</Text>
                  <Text style={styles.teacherName}>{item.classroom?.name}</Text>
                </View>
                <View style={[styles.pctBadge, { backgroundColor: clr + '20', borderColor: clr }]}>
                  <Text style={[styles.pctText, { color: clr }]}>{pct}%</Text>
                </View>
              </View>
              {/* Progress bar */}
              <View style={styles.barBg}>
                <LinearGradient colors={pct >= 75 ? [colors.green, '#059669'] : pct >= 60 ? [colors.yellow, '#d97706'] : [colors.red, '#dc2626']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.barFill, { width: `${Math.min(pct, 100)}%` }]} />
              </View>
              <View style={styles.statsRow}>
                <Text style={styles.statItem}>✅ Present: {stats?.present || 0}</Text>
                <Text style={styles.statItem}>❌ Absent: {stats?.absent || 0}</Text>
                <Text style={styles.statItem}>📅 Total: {stats?.total || 0}</Text>
              </View>
              {pct < 75 && <View style={[styles.warningBanner, { backgroundColor: colors.redLight }]}>
                <Text style={{ color: colors.red, fontSize: 12, fontWeight: '600' }}>⚠️ Attendance below 75% threshold</Text>
              </View>}
            </View>
          );
        })}
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  subjectName: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: 4 },
  teacherName: { color: colors.text3, fontSize: 13 },
  pctBadge: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  pctText: { fontWeight: '800', fontSize: 16 },
  barBg: { height: 8, backgroundColor: colors.border, borderRadius: 4, marginBottom: 14, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statItem: { color: colors.text3, fontSize: 12 },
  warningBanner: { marginTop: 12, padding: 10, borderRadius: 8 },
});
