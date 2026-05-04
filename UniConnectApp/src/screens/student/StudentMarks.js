import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';

export default function StudentMarks() {
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/student/marks');
      setMarks(res.data || []);
    } catch (e) {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Loader message="Loading marks..." />;

  const getGrade = (total) => {
    if (total >= 90) return { g: 'A+', c: colors.green };
    if (total >= 80) return { g: 'A', c: colors.green };
    if (total >= 70) return { g: 'B+', c: colors.cyan };
    if (total >= 60) return { g: 'B', c: colors.cyan };
    if (total >= 50) return { g: 'C', c: colors.yellow };
    return { g: 'F', c: colors.red };
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="My Marks" subtitle="Academic performance" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.purple} />}>
        {marks.length === 0 ? <EmptyState icon="bar-chart-outline" title="No marks yet" subtitle="Marks will appear when entered by your teacher" /> :
          marks.map((m, i) => {
            const markItems = [
              { label: 'ST-1', val: m.st1 },
              { label: 'ST-2', val: m.st2 },
              { label: 'ST-3', val: m.st3 },
              { label: 'End Term', val: m.endTerm },
            ];
            const entered = markItems.filter(item => item.val !== null && item.val !== undefined);
            const avg = entered.length ? Math.round(entered.reduce((sum, item) => sum + Number(item.val || 0), 0) / entered.length) : null;
            const { g, c } = avg === null ? { g: '-', c: colors.text3 } : getGrade(avg);
            return (
              <View key={i} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.subjectName}>{m.classroom?.subject?.name || m.classroom?.name || 'Subject'}</Text>
                    <Text style={styles.teacherName}>{m.classroom?.subject?.code || m.session || 'Marks uploaded by teacher'}</Text>
                  </View>
                  <View style={[styles.gradeBadge, { backgroundColor: c + '20', borderColor: c }]}>
                    <Text style={[styles.gradeText, { color: c }]}>{g}</Text>
                  </View>
                </View>
                <View style={styles.marksGrid}>
                  {markItems.map(item => (
                    <View key={item.label} style={styles.markBox}>
                      <Text style={styles.markLabel}>{item.label}</Text>
                      <Text style={[styles.markValue, { color: item.val >= 70 ? colors.green : item.val >= 50 ? colors.yellow : item.val !== null && item.val !== undefined ? colors.red : colors.text3 }]}>
                        {item.val !== null && item.val !== undefined ? item.val : '—'}
                      </Text>
                      <Text style={styles.markMax}>/100</Text>
                    </View>
                  ))}
                </View>
                <View style={styles.avgRow}>
                  <Text style={styles.avgLabel}>Average Score</Text>
                  <Text style={[styles.avgValue, { color: c }]}>{avg === null ? 'Not graded' : `${avg}/100`}</Text>
                </View>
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
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  subjectName: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: 4 },
  teacherName: { color: colors.text3, fontSize: 13 },
  gradeBadge: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6 },
  gradeText: { fontSize: 18, fontWeight: '900' },
  marksGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  markBox: { flex: 1, alignItems: 'center', backgroundColor: colors.glass, borderRadius: 10, padding: 10, marginHorizontal: 3 },
  markLabel: { color: colors.text3, fontSize: 11, fontWeight: '600', marginBottom: 6 },
  markValue: { fontSize: 20, fontWeight: '800' },
  markMax: { color: colors.text3, fontSize: 10 },
  avgRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderColor: colors.border },
  avgLabel: { color: colors.text2, fontWeight: '600' },
  avgValue: { fontSize: 18, fontWeight: '800' },
});
