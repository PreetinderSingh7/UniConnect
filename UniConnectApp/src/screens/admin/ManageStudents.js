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
import Badge from '../../components/common/Badge';

export default function ManageStudents() {
  const [students, setStudents]   = useState([]);
  const [filtered, setFiltered]   = useState([]);
  const [search, setSearch]       = useState('');
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefresh]  = useState(false);
  const [selected, setSelected]   = useState(null);
  const [detailModal, setDetail]  = useState(false);
  const [addModal, setAddModal]   = useState(false);
  const [form, setForm]           = useState({
    name: '', email: '', rollNumber: '', year: '1',
    section: 'A', department: '', phone: '', parentEmail: '',
  });

  const fetchStudents = async () => {
    try {
      const res = await api.get('/admin/students');
      setStudents(res.data);
      setFiltered(res.data);
    } catch { Alert.alert('Error', 'Failed to load students'); }
    finally { setLoading(false); setRefresh(false); }
  };

  useEffect(() => { fetchStudents(); }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      students.filter(s =>
        s.name?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q) ||
        s.rollNumber?.toLowerCase().includes(q)
      )
    );
  }, [search, students]);

  const onRefresh = useCallback(() => { setRefresh(true); fetchStudents(); }, []);

  const openDetail = async (id) => {
    try {
      const res = await api.get(`/admin/students/${id}/detail`);
      setSelected(res.data);
      setDetail(true);
    } catch { Alert.alert('Error', 'Failed to load student detail'); }
  };

  const deleteStudent = (id) => {
    Alert.alert('Delete Student', 'This action cannot be undone.', [
      { text: 'Cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try { await api.delete(`/admin/students/${id}`); fetchStudents(); }
          catch { Alert.alert('Error', 'Delete failed'); }
        },
      },
    ]);
  };

  const promoteStudent = async (id) => {
    try {
      await api.put(`/admin/students/${id}/promote`);
      Alert.alert('Success', 'Student promoted to next year');
      fetchStudents();
      setDetail(false);
    } catch (e) {
      Alert.alert('Error', e?.response?.data?.message || 'Promote failed');
    }
  };

  const addStudent = async () => {
    if (!form.name || !form.email || !form.rollNumber || !form.department) {
      Alert.alert('Error', 'Fill all required fields'); return;
    }
    try {
      await api.post('/admin/students', { ...form, year: parseInt(form.year) });
      Alert.alert('Success', 'Student added');
      setAddModal(false);
      setForm({ name:'', email:'', rollNumber:'', year:'1', section:'A', department:'', phone:'', parentEmail:'' });
      fetchStudents();
    } catch (e) {
      Alert.alert('Error', e?.response?.data?.message || 'Add failed');
    }
  };

  const renderStudent = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => openDetail(item._id)} activeOpacity={0.8}>
      <View style={styles.cardLeft}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.name?.[0]?.toUpperCase()}</Text>
        </View>
        <View>
          <Text style={styles.cardName}>{item.name}</Text>
          <Text style={styles.cardSub}>{item.rollNumber} · {item.department}</Text>
          <Text style={styles.cardSub2}>Year {item.year} · Section {item.section}</Text>
        </View>
      </View>
      <View style={styles.cardRight}>
        <Badge label={item.isActive ? 'Active' : 'Inactive'} color={item.isActive ? colors.green : colors.red} />
        <TouchableOpacity onPress={() => deleteStudent(item._id)} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={18} color={colors.red} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading) return <Loader />;

  return (
    <View style={styles.container}>
      {/* Search + Add */}
      <View style={styles.topBar}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={colors.text3} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search students..."
            placeholderTextColor={colors.text3}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <Text style={styles.countText}>{filtered.length} Students</Text>

      <FlatList
        data={filtered}
        keyExtractor={i => i._id}
        renderItem={renderStudent}
        contentContainerStyle={{ padding: 14, paddingTop: 0 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.purple} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={48} color={colors.text3} />
            <Text style={styles.emptyText}>No students found</Text>
          </View>
        }
      />

      {/* Detail Modal */}
      <Modal visible={detailModal} animationType="slide" transparent onRequestClose={() => setDetail(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Student Detail</Text>
              <TouchableOpacity onPress={() => setDetail(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            {selected && (
              <ScrollView>
                <View style={styles.detailAvatarWrap}>
                  <View style={styles.detailAvatar}>
                    <Text style={styles.detailAvatarText}>{selected.name?.[0]?.toUpperCase()}</Text>
                  </View>
                  <Text style={styles.detailName}>{selected.name}</Text>
                  <Text style={styles.detailEmail}>{selected.email}</Text>
                </View>
                {[
                  ['Roll Number', selected.rollNumber],
                  ['Year', `Year ${selected.year}`],
                  ['Section', selected.section],
                  ['Department', selected.department],
                  ['Phone', selected.phone || '—'],
                  ['Parent Email', selected.parentEmail || '—'],
                  ['Status', selected.isActive ? 'Active' : 'Inactive'],
                ].map(([label, val]) => (
                  <View key={label} style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{label}</Text>
                    <Text style={styles.detailVal}>{val}</Text>
                  </View>
                ))}
                {selected.year < 4 && (
                  <TouchableOpacity style={styles.promoteBtn} onPress={() => promoteStudent(selected._id)}>
                    <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.promoteBtnInner}>
                      <Ionicons name="arrow-up-circle" size={18} color="#fff" />
                      <Text style={styles.promoteBtnText}>Promote to Year {selected.year + 1}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Add Student Modal */}
      <Modal visible={addModal} animationType="slide" transparent onRequestClose={() => setAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Student</Text>
              <TouchableOpacity onPress={() => setAddModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {[
                { key: 'name',        label: 'Full Name *',     placeholder: 'John Doe' },
                { key: 'email',       label: 'Email *',         placeholder: 'john@example.com', kb: 'email-address' },
                { key: 'rollNumber',  label: 'Roll Number *',   placeholder: 'CS2024001' },
                { key: 'department',  label: 'Department *',    placeholder: 'Computer Science' },
                { key: 'phone',       label: 'Phone',           placeholder: '+91 9999999999', kb: 'phone-pad' },
                { key: 'parentEmail', label: 'Parent Email',    placeholder: 'parent@example.com', kb: 'email-address' },
              ].map(f => (
                <View key={f.key} style={styles.formGroup}>
                  <Text style={styles.formLabel}>{f.label}</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder={f.placeholder}
                    placeholderTextColor={colors.text3}
                    value={form[f.key]}
                    onChangeText={v => setForm(p => ({ ...p, [f.key]: v }))}
                    keyboardType={f.kb || 'default'}
                    autoCapitalize="none"
                  />
                </View>
              ))}
              <View style={styles.formRow}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.formLabel}>Year *</Text>
                  <View style={styles.segmented}>
                    {['1','2','3','4'].map(y => (
                      <TouchableOpacity
                        key={y}
                        style={[styles.seg, form.year === y && styles.segActive]}
                        onPress={() => setForm(p => ({ ...p, year: y }))}
                      >
                        <Text style={[styles.segText, form.year === y && styles.segTextActive]}>{y}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.formLabel}>Section *</Text>
                  <View style={styles.segmented}>
                    {['A','B','C','D'].map(s => (
                      <TouchableOpacity
                        key={s}
                        style={[styles.seg, form.section === s && styles.segActive]}
                        onPress={() => setForm(p => ({ ...p, section: s }))}
                      >
                        <Text style={[styles.segText, form.section === s && styles.segTextActive]}>{s}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
              <TouchableOpacity onPress={addStudent}>
                <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.submitBtn}>
                  <Text style={styles.submitText}>Add Student</Text>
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
  container:       { flex: 1, backgroundColor: colors.bg },
  topBar:          { flexDirection: 'row', padding: 14, gap: 10 },
  searchBox:       {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.glass, borderRadius: 12, paddingHorizontal: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  searchInput:     { flex: 1, color: colors.text, height: 44, fontSize: 14 },
  addBtn:          {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center',
  },
  countText:       { fontSize: 12, color: colors.text3, paddingHorizontal: 16, marginBottom: 4 },
  card:            {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.glass, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: colors.border, marginBottom: 10,
  },
  cardLeft:        { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  avatar:          {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.purple + '33', alignItems: 'center', justifyContent: 'center',
  },
  avatarText:      { color: colors.purple, fontSize: 18, fontWeight: '700' },
  cardName:        { fontSize: 14, fontWeight: '600', color: colors.text },
  cardSub:         { fontSize: 12, color: colors.text3, marginTop: 2 },
  cardSub2:        { fontSize: 11, color: colors.cyan, marginTop: 1 },
  cardRight:       { alignItems: 'flex-end', gap: 8 },
  deleteBtn:       { padding: 4 },
  emptyState:      { alignItems: 'center', paddingTop: 60 },
  emptyText:       { color: colors.text3, marginTop: 12, fontSize: 15 },
  modalOverlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal:           {
    backgroundColor: '#12123a', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, maxHeight: '90%',
  },
  modalHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:      { fontSize: 18, fontWeight: '700', color: colors.text },
  detailAvatarWrap:{ alignItems: 'center', marginBottom: 20 },
  detailAvatar:    {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: colors.purple + '44', alignItems: 'center', justifyContent: 'center',
  },
  detailAvatarText:{ fontSize: 28, fontWeight: '700', color: colors.purple },
  detailName:      { fontSize: 20, fontWeight: '700', color: colors.text, marginTop: 8 },
  detailEmail:     { fontSize: 13, color: colors.text3, marginTop: 4 },
  detailRow:       {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  detailLabel:     { fontSize: 13, color: colors.text3 },
  detailVal:       { fontSize: 13, color: colors.text, fontWeight: '500' },
  promoteBtn:      { marginTop: 20, marginBottom: 10, borderRadius: 14, overflow: 'hidden' },
  promoteBtnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14 },
  promoteBtnText:  { color: '#fff', fontSize: 15, fontWeight: '700' },
  formGroup:       { marginBottom: 14 },
  formLabel:       { fontSize: 12, color: colors.text3, marginBottom: 6 },
  formInput:       {
    backgroundColor: colors.glass, borderRadius: 10, borderWidth: 1,
    borderColor: colors.border, color: colors.text, padding: 12, fontSize: 14,
  },
  formRow:         { flexDirection: 'row' },
  segmented:       { flexDirection: 'row', gap: 6 },
  seg:             {
    flex: 1, padding: 8, borderRadius: 8, alignItems: 'center',
    backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border,
  },
  segActive:       { backgroundColor: colors.purple, borderColor: colors.purple },
  segText:         { color: colors.text3, fontSize: 13 },
  segTextActive:   { color: '#fff', fontWeight: '700' },
  submitBtn:       { borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 20 },
  submitText:      { color: '#fff', fontSize: 16, fontWeight: '700' },
});