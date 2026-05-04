import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, Modal, Alert, RefreshControl, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Loader from '../../components/common/Loader';

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

export default function ManageTimetable() {
  const [timetables, setTimetables] = useState([]);
  const [subjects, setSubjects]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefresh]    = useState(false);
  const [modal, setModal]           = useState(false);
  const [slotModal, setSlotModal]   = useState(false);
  const [selectedTT, setSelectedTT] = useState(null);
  const [form, setForm]   = useState({ year:'1', department:'', session:'' });
  const [slot, setSlot]   = useState({ day:'Monday', startTime:'09:00', endTime:'10:00', subject:'', teacherName:'', room:'' });

  const fetchData = async () => {
    try {
      const [ttRes, subRes] = await Promise.all([
        api.get('/admin/timetables'),
        api.get('/admin/subjects'),
      ]);
      setTimetables(ttRes.data || []);
      setSubjects(subRes.data || []);
    } catch { Alert.alert('Error','Failed to load'); }
    finally { setLoading(false); setRefresh(false); }
  };

  useEffect(() => { fetchData(); }, []);
  const onRefresh = useCallback(() => { setRefresh(true); fetchData(); }, []);

  const createTimetable = async () => {
    if (!form.department || !form.session) { Alert.alert('Error','Fill all fields'); return; }
    try {
      await api.post('/admin/timetables', { ...form, year: parseInt(form.year) });
      Alert.alert('Success','Timetable created');
      setModal(false);
      fetchData();
    } catch (e) { Alert.alert('Error', e?.response?.data?.message || 'Create failed'); }
  };

  const addSlot = async () => {
    if (!slot.subject || !slot.room) { Alert.alert('Error','Fill subject and room'); return; }
    try {
      const tt = timetables.find(t => t._id === selectedTT);
      const newSlots = [...(tt?.slots || []), slot];
      await api.put(`/admin/timetables/${selectedTT}`, { slots: newSlots });
      Alert.alert('Success','Slot added');
      setSlotModal(false);
      fetchData();
    } catch (e) { Alert.alert('Error','Failed to add slot'); }
  };

  const deleteTimetable = (id) => {
    Alert.alert('Delete Timetable','Are you sure?',[
      { text:'Cancel' },
      { text:'Delete', style:'destructive', onPress: async () => {
        try { await api.delete(`/admin/timetables/${id}`); fetchData(); }
        catch { Alert.alert('Error','Delete failed'); }
      }},
    ]);
  };

  const DAY_COLORS = {
    Monday: colors.purple, Tuesday: colors.cyan, Wednesday: colors.green,
    Thursday: colors.yellow, Friday: colors.pink, Saturday: colors.red,
  };

  const renderTimetable = ({ item }) => {
    const slotsByDay = DAYS.reduce((acc, d) => {
      acc[d] = (item.slots || []).filter(s => s.day === d);
      return acc;
    }, {});

    return (
      <View style={styles.ttCard}>
        <View style={styles.ttHeader}>
          <View>
            <Text style={styles.ttTitle}>Year {item.year} · {item.department}</Text>
            <Text style={styles.ttSession}>{item.session}</Text>
          </View>
          <View style={styles.ttActions}>
            <TouchableOpacity
              style={styles.addSlotBtn}
              onPress={() => { setSelectedTT(item._id); setSlotModal(true); }}
            >
              <Ionicons name="add" size={16} color={colors.cyan} />
              <Text style={styles.addSlotText}>Add Slot</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => deleteTimetable(item._id)}>
              <Ionicons name="trash-outline" size={18} color={colors.red} />
            </TouchableOpacity>
          </View>
        </View>
        {DAYS.map(day => (
          slotsByDay[day].length > 0 ? (
            <View key={day} style={styles.daySection}>
              <Text style={[styles.dayLabel, { color: DAY_COLORS[day] }]}>{day}</Text>
              {slotsByDay[day].map((s, i) => (
                <View key={i} style={styles.slotRow}>
                  <Text style={styles.slotTime}>{s.startTime}–{s.endTime}</Text>
                  <Text style={styles.slotSubject}>{s.subject}</Text>
                  <Text style={styles.slotRoom}>{s.room}</Text>
                </View>
              ))}
            </View>
          ) : null
        ))}
        {(item.slots?.length || 0) === 0 && (
          <Text style={styles.noSlots}>No slots added yet</Text>
        )}
      </View>
    );
  };

  if (loading) return <Loader />;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.countText}>{timetables.length} Timetables</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModal(true)}>
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.addText}>Create</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={timetables}
        keyExtractor={i => i._id}
        renderItem={renderTimetable}
        contentContainerStyle={{ padding: 14 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.purple} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={48} color={colors.text3} />
            <Text style={styles.emptyText}>No timetables yet</Text>
          </View>
        }
      />

      {/* Create Modal */}
      <Modal visible={modal} animationType="slide" transparent onRequestClose={() => setModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Timetable</Text>
              <TouchableOpacity onPress={() => setModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            {[
              { key:'department', label:'Department *', placeholder:'Computer Science' },
              { key:'session',    label:'Session *',    placeholder:'2024-2025' },
            ].map(f => (
              <View key={f.key} style={styles.formGroup}>
                <Text style={styles.formLabel}>{f.label}</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder={f.placeholder}
                  placeholderTextColor={colors.text3}
                  value={form[f.key]}
                  onChangeText={v => setForm(p => ({...p,[f.key]:v}))}
                />
              </View>
            ))}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Year *</Text>
              <View style={styles.segmented}>
                {['1','2','3','4'].map(y => (
                  <TouchableOpacity
                    key={y}
                    style={[styles.seg, form.year === y && styles.segActive]}
                    onPress={() => setForm(p => ({...p, year:y}))}
                  >
                    <Text style={[styles.segText, form.year === y && styles.segTextActive]}>Y{y}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <TouchableOpacity onPress={createTimetable}>
              <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.submitBtn}>
                <Text style={styles.submitText}>Create Timetable</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Add Slot Modal */}
      <Modal visible={slotModal} animationType="slide" transparent onRequestClose={() => setSlotModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Time Slot</Text>
              <TouchableOpacity onPress={() => setSlotModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Day *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {DAYS.map(d => (
                    <TouchableOpacity
                      key={d}
                      style={[styles.dayChip, slot.day === d && { backgroundColor: colors.purple, borderColor: colors.purple }]}
                      onPress={() => setSlot(p => ({...p, day:d}))}
                    >
                      <Text style={[styles.dayChipText, slot.day === d && { color:'#fff' }]}>{d.slice(0,3)}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              <View style={styles.formRow}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.formLabel}>Start Time *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="09:00"
                    placeholderTextColor={colors.text3}
                    value={slot.startTime}
                    onChangeText={v => setSlot(p => ({...p, startTime:v}))}
                  />
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.formLabel}>End Time *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="10:00"
                    placeholderTextColor={colors.text3}
                    value={slot.endTime}
                    onChangeText={v => setSlot(p => ({...p, endTime:v}))}
                  />
                </View>
              </View>
              {[
                { key:'subject',     label:'Subject *',      placeholder:'Data Structures' },
                { key:'teacherName', label:'Teacher Name',   placeholder:'Dr. Smith' },
                { key:'room',        label:'Room *',         placeholder:'CS-101' },
              ].map(f => (
                <View key={f.key} style={styles.formGroup}>
                  <Text style={styles.formLabel}>{f.label}</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder={f.placeholder}
                    placeholderTextColor={colors.text3}
                    value={slot[f.key]}
                    onChangeText={v => setSlot(p => ({...p,[f.key]:v}))}
                  />
                </View>
              ))}
              <TouchableOpacity onPress={addSlot}>
                <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.submitBtn}>
                  <Text style={styles.submitText}>Add Slot</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: colors.bg },
  topRow:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  countText:     { fontSize: 13, color: colors.text3 },
  addBtn:        { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.purple, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  addText:       { color: '#fff', fontWeight: '600', fontSize: 13 },
  ttCard:        { backgroundColor: colors.glass, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 14 },
  ttHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  ttTitle:       { fontSize: 15, fontWeight: '700', color: colors.text },
  ttSession:     { fontSize: 12, color: colors.text3, marginTop: 2 },
  ttActions:     { flexDirection: 'row', alignItems: 'center', gap: 12 },
  addSlotBtn:    { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.cyan+'22', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  addSlotText:   { color: colors.cyan, fontSize: 12, fontWeight: '600' },
  daySection:    { marginBottom: 8 },
  dayLabel:      { fontSize: 11, fontWeight: '700', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  slotRow:       { flexDirection: 'row', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  slotTime:      { fontSize: 12, color: colors.text3, width: 90 },
  slotSubject:   { fontSize: 12, color: colors.text, flex: 1, fontWeight: '500' },
  slotRoom:      { fontSize: 11, color: colors.cyan },
  noSlots:       { fontSize: 12, color: colors.text3, fontStyle: 'italic', textAlign: 'center', paddingVertical: 8 },
  emptyState:    { alignItems: 'center', paddingTop: 60 },
  emptyText:     { color: colors.text3, marginTop: 12, fontSize: 15 },
  modalOverlay:  { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal:         { backgroundColor: '#12123a', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:    { fontSize: 18, fontWeight: '700', color: colors.text },
  formGroup:     { marginBottom: 14 },
  formLabel:     { fontSize: 12, color: colors.text3, marginBottom: 6 },
  formInput:     { backgroundColor: colors.glass, borderRadius: 10, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 12, fontSize: 14 },
  formRow:       { flexDirection: 'row' },
  segmented:     { flexDirection: 'row', gap: 6 },
  seg:           { flex: 1, padding: 8, borderRadius: 8, alignItems: 'center', backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border },
  segActive:     { backgroundColor: colors.purple, borderColor: colors.purple },
  segText:       { color: colors.text3, fontSize: 12 },
  segTextActive: { color: '#fff', fontWeight: '700' },
  dayChip:       { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border },
  dayChipText:   { color: colors.text3, fontSize: 13 },
  submitBtn:     { borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 20 },
  submitText:    { color: '#fff', fontSize: 16, fontWeight: '700' },
});