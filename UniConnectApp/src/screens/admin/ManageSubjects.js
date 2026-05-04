import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, Modal, Alert, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Loader from '../../components/common/Loader';

export default function ManageSubjects() {
  const [subjects, setSubjects]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefresh]  = useState(false);
  const [modal, setModal]         = useState(false);
  const [editItem, setEditItem]   = useState(null);
  const [form, setForm]           = useState({ name:'', code:'', year:'1' });
  const [yearFilter, setYear]     = useState('All');

  const fetchSubjects = async () => {
    try {
      const res = await api.get('/admin/subjects');
      setSubjects(res.data || []);
    } catch { Alert.alert('Error','Failed to load subjects'); }
    finally { setLoading(false); setRefresh(false); }
  };

  useEffect(() => { fetchSubjects(); }, []);
  const onRefresh = useCallback(() => { setRefresh(true); fetchSubjects(); }, []);

  const filtered = yearFilter === 'All'
    ? subjects
    : subjects.filter(s => String(s.year) === yearFilter);

  const openAdd  = () => { setEditItem(null); setForm({ name:'', code:'', year:'1' }); setModal(true); };
  const openEdit = (s) => { setEditItem(s); setForm({ name:s.name, code:s.code, year:String(s.year) }); setModal(true); };

  const save = async () => {
    if (!form.name || !form.code) { Alert.alert('Error','Fill all fields'); return; }
    try {
      if (editItem) {
        await api.put(`/admin/subjects/${editItem._id}`, { ...form, year: parseInt(form.year) });
      } else {
        await api.post('/admin/subjects', { ...form, year: parseInt(form.year) });
      }
      Alert.alert('Success', editItem ? 'Subject updated' : 'Subject added');
      setModal(false);
      fetchSubjects();
    } catch (e) { Alert.alert('Error', e?.response?.data?.message || 'Save failed'); }
  };

  const deleteSubject = (id) => {
    Alert.alert('Delete Subject','Are you sure?',[
      { text:'Cancel' },
      { text:'Delete', style:'destructive', onPress: async () => {
        try { await api.delete(`/admin/subjects/${id}`); fetchSubjects(); }
        catch { Alert.alert('Error','Delete failed'); }
      }},
    ]);
  };

  const YEAR_COLORS = { 1: colors.cyan, 2: colors.purple, 3: colors.green, 4: colors.yellow };

  const renderSubject = ({ item }) => (
    <View style={styles.card}>
      <View style={[styles.yearBadge, { backgroundColor: (YEAR_COLORS[item.year] || colors.cyan)+'22' }]}>
        <Text style={[styles.yearText, { color: YEAR_COLORS[item.year] || colors.cyan }]}>Y{item.year}</Text>
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.subjectName}>{item.name}</Text>
        <Text style={styles.subjectCode}>{item.code}</Text>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity onPress={() => openEdit(item)} style={styles.iconBtn}>
          <Ionicons name="pencil-outline" size={18} color={colors.cyan} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => deleteSubject(item._id)} style={styles.iconBtn}>
          <Ionicons name="trash-outline" size={18} color={colors.red} />
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) return <Loader />;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.yearTabs}>
          {['All','1','2','3','4'].map(y => (
            <TouchableOpacity
              key={y}
              style={[styles.yearTab, yearFilter === y && styles.yearTabActive]}
              onPress={() => setYear(y)}
            >
              <Text style={[styles.yearTabText, yearFilter === y && styles.yearTabTextActive]}>
                {y === 'All' ? 'All Years' : `Year ${y}`}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <Text style={styles.countText}>{filtered.length} Subjects</Text>

      <FlatList
        data={filtered}
        keyExtractor={i => i._id}
        renderItem={renderSubject}
        contentContainerStyle={{ padding: 14, paddingTop: 0 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.purple} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="book-outline" size={48} color={colors.text3} />
            <Text style={styles.emptyText}>No subjects found</Text>
          </View>
        }
      />

      <Modal visible={modal} animationType="slide" transparent onRequestClose={() => setModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editItem ? 'Edit Subject' : 'Add Subject'}</Text>
              <TouchableOpacity onPress={() => setModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            {[
              { key:'name', label:'Subject Name *', placeholder:'Data Structures' },
              { key:'code', label:'Subject Code *', placeholder:'CS301' },
            ].map(f => (
              <View key={f.key} style={styles.formGroup}>
                <Text style={styles.formLabel}>{f.label}</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder={f.placeholder}
                  placeholderTextColor={colors.text3}
                  value={form[f.key]}
                  onChangeText={v => setForm(p => ({...p,[f.key]:v}))}
                  autoCapitalize="none"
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
                    <Text style={[styles.segText, form.year === y && styles.segTextActive]}>Year {y}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <TouchableOpacity onPress={save}>
              <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.submitBtn}>
                <Text style={styles.submitText}>{editItem ? 'Update' : 'Add Subject'}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Reuse same StyleSheet pattern
const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: colors.bg },
  topBar:          { flexDirection: 'row', padding: 14, gap: 10, alignItems: 'center' },
  yearTabs:        { flex: 1 },
  yearTab:         {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8,
    backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border,
  },
  yearTabActive:    { backgroundColor: colors.purple, borderColor: colors.purple },
  yearTabText:      { color: colors.text3, fontSize: 12 },
  yearTabTextActive:{ color: '#fff', fontWeight: '600' },
  addBtn:          {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center',
  },
  countText:       { fontSize: 12, color: colors.text3, paddingHorizontal: 16, marginBottom: 4 },
  card:            {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.glass, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: colors.border, marginBottom: 10,
  },
  yearBadge:       { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  yearText:        { fontSize: 13, fontWeight: '700' },
  cardContent:     { flex: 1 },
  subjectName:     { fontSize: 14, fontWeight: '600', color: colors.text },
  subjectCode:     { fontSize: 12, color: colors.text3, marginTop: 2 },
  cardActions:     { flexDirection: 'row', gap: 8 },
  iconBtn:         { padding: 4 },
  emptyState:      { alignItems: 'center', paddingTop: 60 },
  emptyText:       { color: colors.text3, marginTop: 12, fontSize: 15 },
  modalOverlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal:           {
    backgroundColor: '#12123a', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24,
  },
  modalHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:      { fontSize: 18, fontWeight: '700', color: colors.text },
  formGroup:       { marginBottom: 14 },
  formLabel:       { fontSize: 12, color: colors.text3, marginBottom: 6 },
  formInput:       {
    backgroundColor: colors.glass, borderRadius: 10, borderWidth: 1,
    borderColor: colors.border, color: colors.text, padding: 12, fontSize: 14,
  },
  segmented:       { flexDirection: 'row', gap: 6 },
  seg:             {
    flex: 1, padding: 8, borderRadius: 8, alignItems: 'center',
    backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border,
  },
  segActive:       { backgroundColor: colors.purple, borderColor: colors.purple },
  segText:         { color: colors.text3, fontSize: 12 },
  segTextActive:   { color: '#fff', fontWeight: '700' },
  submitBtn:       { borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 10 },
  submitText:      { color: '#fff', fontSize: 16, fontWeight: '700' },
});

// Need to import ScrollView
import { ScrollView } from 'react-native';