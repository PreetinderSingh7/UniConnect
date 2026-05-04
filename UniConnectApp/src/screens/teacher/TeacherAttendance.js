import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, FlatList, Switch, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import GradientButton from '../../components/common/GradientButton';

export default function TeacherAttendance() {
  const [classrooms, setClassrooms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('mark');

  useEffect(() => {
    api.get('/teacher/classrooms').then(r => {
      setClassrooms(r.data.classrooms || []);
      if (r.data.classrooms?.[0]) setSelected(r.data.classrooms[0]);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected) return;
    loadAttendance();
  }, [selected, date]);

  const loadAttendance = async () => {
    try {
      const res = await api.get(`/attendance/${selected._id}?date=${date}`);
      const records = res.data.records || [];
      const map = {};
      // init all students as present
      (selected.students || []).forEach(s => map[s._id || s] = 'present');
      // apply existing records
      records.forEach(r => map[r.student?._id || r.student] = r.status);
      setAttendance(map);
      setStudents(selected.students || []);
    } catch (e) { setStudents(selected.students || []); }
  };

  const setAll = (status) => {
    const updated = {};
    students.forEach(s => updated[s._id] = status);
    setAttendance(updated);
  };

  const toggleStatus = (id) => {
    const cycle = { present: 'absent', absent: 'late', late: 'present' };
    setAttendance(p => ({ ...p, [id]: cycle[p[id] || 'present'] }));
  };

  const save = async () => {
    setSaving(true);
    try {
      const records = students.map(s => ({ studentId: s._id, status: attendance[s._id] || 'present' }));
      await api.post(`/attendance/${selected._id}`, { date, records });
      Toast.show({ type: 'success', text1: 'Attendance saved!' });
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || 'Failed to save' });
    } finally { setSaving(false); }
  };

  if (loading) return <Loader message="Loading attendance..." />;

  const statusColors = { present: colors.green, absent: colors.red, late: colors.yellow };
  const statusIcons = { present: 'checkmark-circle', absent: 'close-circle', late: 'time' };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Mark Attendance" subtitle={date} />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Classroom selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }} contentContainerStyle={{ paddingVertical: 4, gap: 10 }}>
          {classrooms.map(cls => (
            <TouchableOpacity key={cls._id} onPress={() => setSelected(cls)} style={[styles.clsChip, selected?._id === cls._id && styles.clsChipActive]}>
              <Text style={[styles.clsChipText, selected?._id === cls._id && { color: colors.purple }]}>{cls.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Date */}
        <View style={styles.dateRow}>
          <Ionicons name="calendar-outline" size={18} color={colors.text3} />
          <Text style={styles.dateText}>{date}</Text>
        </View>

        {/* Tabs */}
        <View style={styles.tabRow}>
          {['mark', 'summary'].map(t => (
            <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
              <Text style={[styles.tabText, tab === t && { color: colors.purple }]}>{t === 'mark' ? 'Mark' : 'Summary'}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'mark' ? (
          <>
            {/* Quick actions */}
            <View style={styles.quickRow}>
              <TouchableOpacity onPress={() => setAll('present')} style={[styles.quickBtn, { backgroundColor: colors.greenLight, borderColor: colors.green }]}>
                <Text style={{ color: colors.green, fontWeight: '700' }}>All Present</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setAll('absent')} style={[styles.quickBtn, { backgroundColor: colors.redLight, borderColor: colors.red }]}>
                <Text style={{ color: colors.red, fontWeight: '700' }}>All Absent</Text>
              </TouchableOpacity>
            </View>

            {students.map(s => {
              const status = attendance[s._id] || 'present';
              return (
                <TouchableOpacity key={s._id} onPress={() => toggleStatus(s._id)} style={styles.studentRow}>
                  <View style={[styles.sAvatar, { backgroundColor: statusColors[status] + '20' }]}>
                    <Text style={{ color: statusColors[status], fontWeight: '800' }}>{s.name?.[0]}</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.sName}>{s.name}</Text>
                    <Text style={styles.sRoll}>{s.rollNumber}</Text>
                  </View>
                  <Ionicons name={statusIcons[status]} size={28} color={statusColors[status]} />
                </TouchableOpacity>
              );
            })}

            <GradientButton title="Save Attendance" onPress={save} loading={saving} style={{ marginTop: 16, marginBottom: 24 }} />
          </>
        ) : (
          <SummaryTab classroomId={selected?._id} />
        )}
      </ScrollView>
    </View>
  );
}

function SummaryTab({ classroomId }) {
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!classroomId) return;
    api.get(`/attendance/${classroomId}/summary`).then(r => setSummary(r.data.students || [])).finally(() => setLoading(false));
  }, [classroomId]);

  if (loading) return <Loader message="Loading summary..." />;

  return (
    <>
      {summary.map((s, i) => {
        const pct = s.total > 0 ? Math.round((s.present / s.total) * 100) : 0;
        return (
          <View key={i} style={styles.summaryRow}>
            <Text style={styles.sName}>{s.name}</Text>
            <View style={styles.barBg}>
              <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: pct >= 75 ? colors.green : pct >= 60 ? colors.yellow : colors.red }]} />
            </View>
            <Text style={{ color: pct >= 75 ? colors.green : colors.red, fontWeight: '700', width: 40, textAlign: 'right' }}>{pct}%</Text>
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  clsChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border },
  clsChipActive: { backgroundColor: colors.purpleLight, borderColor: colors.purple },
  clsChipText: { color: colors.text2, fontWeight: '600', fontSize: 13 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.card, padding: 12, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
  dateText: { color: colors.text, fontWeight: '600' },
  tabRow: { flexDirection: 'row', backgroundColor: colors.glass, borderRadius: 12, padding: 4, marginBottom: 16 },
  tab: { flex: 1, padding: 10, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: colors.purpleLight },
  tabText: { color: colors.text3, fontWeight: '700' },
  quickRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  quickBtn: { flex: 1, padding: 12, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  studentRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  sAvatar: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  sName: { color: colors.text, fontWeight: '700', fontSize: 15 },
  sRoll: { color: colors.text3, fontSize: 12 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, padding: 14, marginBottom: 8, gap: 12 },
  barBg: { flex: 1, height: 8, backgroundColor: colors.border, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
});