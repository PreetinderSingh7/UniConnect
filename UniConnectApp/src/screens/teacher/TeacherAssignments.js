import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Modal, TextInput, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import GradientButton from '../../components/common/GradientButton';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';

export default function TeacherAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', dueDate: '', classroomId: '' });
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const [a, c] = await Promise.all([api.get('/teacher/assignments'), api.get('/teacher/classrooms')]);
      setAssignments(a.data.assignments || []);
      setClassrooms(c.data.classrooms || []);
      if (!form.classroomId && c.data.classrooms?.[0]) setForm(p => ({ ...p, classroomId: c.data.classrooms[0]._id }));
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!form.title || !form.classroomId) { Toast.show({ type: 'error', text1: 'Fill required fields' }); return; }
    setCreating(true);
    try {
      await api.post('/teacher/assignments', form);
      Toast.show({ type: 'success', text1: 'Assignment created!' });
      setModal(false);
      setForm(p => ({ ...p, title: '', description: '', dueDate: '' }));
      load();
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Failed to create' });
    } finally { setCreating(false); }
  };

  const deleteAssignment = async (id) => {
    try {
      await api.delete(`/teacher/assignments/${id}`);
      Toast.show({ type: 'success', text1: 'Deleted!' });
      load();
    } catch (e) {}
  };

  if (loading) return <Loader message="Loading assignments..." />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Assignments" subtitle={`${assignments.length} total`} right={
        <TouchableOpacity onPress={() => setModal(true)} style={styles.addBtn}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      } />
      <FlatList
        data={assignments}
        keyExtractor={i => i._id}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<EmptyState icon="document-text-outline" title="No assignments" subtitle="Create your first assignment" />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.classroom}>{item.classroom?.name}</Text>
              </View>
              <TouchableOpacity onPress={() => deleteAssignment(item._id)} style={styles.deleteBtn}>
                <Ionicons name="trash-outline" size={18} color={colors.red} />
              </TouchableOpacity>
            </View>
            {item.description && <Text style={styles.desc}>{item.description}</Text>}
            {item.dueDate && (
              <View style={styles.dueBadge}>
                <Ionicons name="time-outline" size={14} color={colors.yellow} />
                <Text style={{ color: colors.yellow, fontSize: 12, fontWeight: '600', marginLeft: 4 }}>Due: {new Date(item.dueDate).toLocaleDateString()}</Text>
              </View>
            )}
          </View>
        )}
      />

      <Modal visible={modal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Assignment</Text>
              <TouchableOpacity onPress={() => setModal(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
            </View>
            <Text style={styles.label}>Classroom *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }} contentContainerStyle={{ gap: 8 }}>
              {classrooms.map(c => (
                <TouchableOpacity key={c._id} onPress={() => setForm(p => ({ ...p, classroomId: c._id }))} style={[styles.chip, form.classroomId === c._id && styles.chipActive]}>
                  <Text style={[styles.chipText, form.classroomId === c._id && { color: colors.purple }]}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {[{ key: 'title', label: 'Title *', ph: 'Assignment title' }, { key: 'description', label: 'Description', ph: 'Details...', multi: true }, { key: 'dueDate', label: 'Due Date (YYYY-MM-DD)', ph: '2024-01-20' }].map(f => (
              <View key={f.key} style={{ marginBottom: 14 }}>
                <Text style={styles.label}>{f.label}</Text>
                <TextInput style={[styles.field, f.multi && { minHeight: 80, textAlignVertical: 'top' }]} value={form[f.key]} onChangeText={v => setForm(p => ({ ...p, [f.key]: v }))} placeholder={f.ph} placeholderTextColor={colors.text3} multiline={f.multi} />
              </View>
            ))}
            <GradientButton title="Create Assignment" onPress={create} loading={creating} />
            <View style={{ height: 20 }} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  addBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.purple, justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  title: { color: colors.text, fontWeight: '700', fontSize: 16, marginBottom: 4 },
  classroom: { color: colors.purple, fontSize: 13, fontWeight: '600' },
  desc: { color: colors.text3, fontSize: 13, lineHeight: 20, marginBottom: 10 },
  dueBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.yellowLight, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, alignSelf: 'flex-start' },
  deleteBtn: { padding: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.bg2, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  label: { color: colors.text2, fontSize: 13, fontWeight: '600', marginBottom: 8 },
  field: { backgroundColor: colors.glass, borderRadius: 12, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 14, fontSize: 15 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.purpleLight, borderColor: colors.purple },
  chipText: { color: colors.text2, fontWeight: '600', fontSize: 13 },
});