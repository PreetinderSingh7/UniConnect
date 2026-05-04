import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function StudentTimetable() {
  const { user } = useAuth();
  const [timetables, setTimetables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(DAYS[new Date().getDay() - 1] || 'Monday');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/timetable');
        setTimetables(Array.isArray(res.data) ? res.data : res.data?.timetables || []);
      } catch (e) {} finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) return <Loader message="Loading timetable..." />;

  const allSlots = timetables.flatMap(tt =>
    (tt.slots || []).map(slot => ({
      ...slot,
      timetableLabel: `Year ${tt.year}${tt.department ? ` • ${tt.department}` : ''}${tt.session ? ` • ${tt.session}` : ''}`,
    }))
  );
  const todaySlots = allSlots.filter(s => s.day === selectedDay);
  const today = DAYS[new Date().getDay() - 1];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Timetable" subtitle={`Year ${user?.year || '-'} • ${user?.department || 'Department'}`} />
      
      {/* Day tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dayScroll} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}>
        {DAYS.map(day => (
          <TouchableOpacity key={day} onPress={() => setSelectedDay(day)} style={[styles.dayTab, selectedDay === day && styles.dayTabActive, day === today && styles.dayTabToday]}>
            <Text style={[styles.dayTabText, selectedDay === day && { color: colors.purple }]}>{day.slice(0, 3)}</Text>
            {day === today && <View style={styles.todayDot} />}
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {timetables.length === 0 ? <EmptyState icon="time-outline" title="No timetable found" subtitle="Ask your admin to create a timetable for your year and department" /> :
          todaySlots.length === 0 ? <EmptyState icon="time-outline" title="No classes" subtitle={`No classes on ${selectedDay}`} /> :
          todaySlots.sort((a, b) => a.startTime.localeCompare(b.startTime)).map((slot, i) => (
            <View key={i} style={styles.slotCard}>
              <View style={styles.timeLine}>
                <Text style={styles.timeText}>{slot.startTime}</Text>
                <View style={styles.timeDot} />
                <Text style={styles.timeText}>{slot.endTime}</Text>
              </View>
              <LinearGradient colors={[colors.purple + '15', colors.cyan + '08']} style={styles.slotContent}>
                <Text style={styles.slotSubject}>{slot.subject}</Text>
                {!!slot.teacherName && <Text style={styles.slotTeacher}>{slot.teacherName}</Text>}
                {!!slot.room && <Text style={styles.slotRoom}>Room {slot.room}</Text>}
                <Text style={styles.slotMeta}>{slot.timetableLabel}</Text>
              </LinearGradient>
            </View>
          ))}
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  dayScroll: { backgroundColor: colors.bg2, borderBottomWidth: 1, borderColor: colors.border },
  dayTab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, marginRight: 8, alignItems: 'center', minWidth: 52, backgroundColor: colors.glass },
  dayTabActive: { backgroundColor: colors.purpleLight, borderWidth: 1, borderColor: colors.purple },
  dayTabToday: { borderWidth: 1, borderColor: colors.cyan },
  dayTabText: { color: colors.text3, fontWeight: '700', fontSize: 13 },
  todayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.cyan, marginTop: 4 },
  container: { flex: 1, padding: 16 },
  slotCard: { flexDirection: 'row', marginBottom: 14, alignItems: 'stretch' },
  timeLine: { width: 60, alignItems: 'center', paddingTop: 4 },
  timeText: { color: colors.text3, fontSize: 12, fontWeight: '600' },
  timeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.purple, marginVertical: 4 },
  slotContent: { flex: 1, borderRadius: 14, padding: 16, marginLeft: 12, borderWidth: 1, borderColor: colors.border },
  slotSubject: { color: colors.text, fontWeight: '800', fontSize: 16, marginBottom: 6 },
  slotTeacher: { color: colors.text3, fontSize: 13, marginBottom: 4 },
  slotRoom: { color: colors.cyan, fontSize: 13, fontWeight: '600' },
  slotMeta: { color: colors.text3, fontSize: 11, marginTop: 6 },
});
