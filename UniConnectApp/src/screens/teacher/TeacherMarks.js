import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import GradientButton from '../../components/common/GradientButton';

export default function TeacherMarks() {
  const [classrooms, setClassrooms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [editMarks, setEditMarks] = useState({ st1: '', st2: '', st3: '', endTerm: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/teacher/classrooms').then(r => {
      const cls = r.data.classrooms || [];
      setClassrooms(cls);
      if (cls[0]) { setSelected(cls[0]); }
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selected) loadMarks();
  }, [selected]);

  const loadMarks = async () => {
    try {
      const res = await api.get(`/marks/${selected._id}`);
      setMarks(res.data.marks || []);
    } catch (e) {
      setMarks([]);
    }
  };

  const openEdit = (studentMark) => {
    setEditStudent(studentMark);
    setEditMarks({
      st1: String(studentMark.st1 ?? ''),
      st2: String(studentMark.st2 ?? ''),
      st3: String(studentMark.st3 ?? ''),
      endTerm: String(studentMark.endTerm ?? ''),
    });
    setEditModal(true);
  };

  const saveMarks = async () => {
    setSaving(true);
    try {
      await api.put(`/marks/${selected._id}/student/${editStudent.student._id || editStudent.student}`, {
        st1: Number(editMarks.st1) || 0,
        st2: Number(editMarks.st2) || 0,
        st3: Number(editMarks.st3) || 0,
        endTerm: Number(editMarks.endTerm) || 0,
      });
      Toast.show({ type: 'success', text1: 'Marks saved!' });
      setEditModal(false);
      loadMarks();
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || 'Failed to save marks' });
    } finally { setSaving(false); }
  };

  if (loading) return <Loader message="Loading marks..." />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Student Marks" subtitle="Enter & manage marks" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Classroom selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }} contentContainerStyle={{ paddingVertical: 4, gap: 10 }}>
          {classrooms.map(cls => (
            <TouchableOpacity key={cls._id} onPress={() => setSelected(cls)} style={[styles.chip, selected?._id === cls._id && styles.chipActive]}>
              <Text style={[styles.chipText, selected?._id === cls._id && { color: colors.purple }]}>{cls.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {selected && (
          <View style={styles.clsInfo}>
            <Text style={styles.clsName}>{selected.name}</Text>
            <Text style={styles.clsSub}>{selected.subject?.name} • Year {selected.year} • Sec {selected.section}</Text>
          </View>
        )}

        {marks.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="bar-chart-outline" size={50} color={colors.text3} />
            <Text style={styles.emptyText}>No students found</Text>
            <Text style={styles.emptySub}>Students will appear once they are enrolled in this classroom.</Text>
          </View>
        ) : (
          marks.map((m, i) => {
            const avg = Math.round(((m.st1 || 0) + (m.st2 || 0) + (m.st3 || 0) + (m.endTerm || 0)) / 4);
            const color = avg >= 70 ? colors.green : avg >= 50 ? colors.yellow : colors.red;
            return (
              <TouchableOpacity key={i} onPress={() => openEdit(m)} style={styles.studentCard}>
                <View style={styles.sTop}>
                  <View style={[styles.sAvatar, { backgroundColor: color + '20' }]}>
                    <Text style={{ color, fontWeight: '800' }}>{m.student?.name?.[0]}</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.sName}>{m.student?.name || 'Student'}</Text>
                    <Text style={styles.sRoll}>{m.student?.rollNumber}</Text>
                  </View>
                  <View style={[styles.avgBadge, { backgroundColor: color + '20', borderColor: color }]}>
                    <Text style={[styles.avgText, { color }]}>{avg}/100</Text>
                  </View>
                </View>
                <View style={styles.marksRow}>
                  {[{ l: 'ST1', v: m.st1 }, { l: 'ST2', v: m.st2 }, { l: 'ST3', v: m.st3 }, { l: 'End', v: m.endTerm }].map(item => (
                    <View key={item.l} style={styles.markCell}>
                      <Text style={styles.markCellLabel}>{item.l}</Text>
                      <Text style={styles.markCellVal}>{item.v ?? '—'}</Text>
                    </View>
                  ))}
                  <Ionicons name="pencil-outline" size={18} color={colors.purple} style={{ marginLeft: 8 }} />
                </View>
              </TouchableOpacity>
            );
          })
        )}
        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={editModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Marks</Text>
              <TouchableOpacity onPress={() => setEditModal(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
            </View>
            {editStudent && (
              <>
                <Text style={styles.modalStudentName}>{editStudent.student?.name}</Text>
                <View style={styles.marksGrid}>
                  {[{ key: 'st1', label: 'ST-1' }, { key: 'st2', label: 'ST-2' }, { key: 'st3', label: 'ST-3' }, { key: 'endTerm', label: 'End Term' }].map(f => (
                    <View key={f.key} style={styles.markInput}>
                      <Text style={styles.markInputLabel}>{f.label}</Text>
                      <TextInput
                        style={styles.markInputField}
                        value={editMarks[f.key]}
                        onChangeText={v => setEditMarks(p => ({ ...p, [f.key]: v }))}
                        placeholder="0"
                        placeholderTextColor={colors.text3}
                        keyboardType="number-pad"
                        maxLength={3}
                      />
                      <Text style={styles.markMax}>/100</Text>
                    </View>
                  ))}
                </View>
                <GradientButton title="Save Marks" onPress={saveMarks} loading={saving} style={{ marginTop: 16 }} />
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.purpleLight, borderColor: colors.purple },
  chipText: { color: colors.text2, fontWeight: '600', fontSize: 13 },
  clsInfo: { backgroundColor: colors.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 16 },
  clsName: { color: colors.text, fontWeight: '800', fontSize: 16 },
  clsSub: { color: colors.text3, fontSize: 13, marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 16 },
  emptySub: { color: colors.text3, fontSize: 13, textAlign: 'center', marginTop: 8, paddingHorizontal: 20 },
  studentCard: { backgroundColor: colors.card, borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  sTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  sAvatar: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  sName: { color: colors.text, fontWeight: '700', fontSize: 15 },
  sRoll: { color: colors.text3, fontSize: 12 },
  avgBadge: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  avgText: { fontWeight: '800', fontSize: 14 },
  marksRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.glass, borderRadius: 10, padding: 10 },
  markCell: { flex: 1, alignItems: 'center' },
  markCellLabel: { color: colors.text3, fontSize: 10, fontWeight: '600', marginBottom: 3 },
  markCellVal: { color: colors.text, fontWeight: '700', fontSize: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.bg2, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  modalTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  modalStudentName: { color: colors.purple, fontSize: 16, fontWeight: '700', marginBottom: 20 },
  marksGrid: { flexDirection: 'row', gap: 10 },
  markInput: { flex: 1, alignItems: 'center' },
  markInputLabel: { color: colors.text3, fontSize: 12, marginBottom: 8, fontWeight: '600' },
  markInputField: { backgroundColor: colors.glass, borderRadius: 10, borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 22, fontWeight: '800', padding: 12, width: '100%', textAlign: 'center' },
  markMax: { color: colors.text3, fontSize: 11, marginTop: 4 },
});