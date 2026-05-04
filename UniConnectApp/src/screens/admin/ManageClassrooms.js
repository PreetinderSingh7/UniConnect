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

export default function ManageClassrooms() {
  const [classrooms, setClassrooms] = useState([]);
  const [subjects, setSubjects]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefresh]    = useState(false);
  const [modal, setModal]           = useState(false);
  const [form, setForm] = useState({ name:'', year:'1', section:'General', subjectId:'', session:'' });

  const fetchData = async () => {
    try {
      const [crRes, subRes] = await Promise.all([
        api.get('/admin/classrooms'),
        api.get('/admin/subjects'),
      ]);
      setClassrooms(crRes.data || []);
      setSubjects(subRes.data || []);
      if (subRes.data?.[0]) setForm(p => ({ ...p, subjectId: subRes.data[0]._id, session: new Date().getFullYear() + '-' + (new Date().getFullYear()+1) }));
    } catch { Alert.alert('Error','Failed to load data'); }
    finally { setLoading(false); setRefresh(false); }
  };

  useEffect(() => { fetchData(); }, []);
  const onRefresh = useCallback(() => { setRefresh(true); fetchData(); }, []);

  const createClassroom = async () => {
    if (!form.name || !form.subjectId || !form.session) {
      Alert.alert('Error','Fill all required fields'); return;
    }
    try {
      await api.post('/admin/classrooms', { ...form, year: parseInt(form.year) });
      Alert.alert('Success','Classroom created and students auto-enrolled');
      setModal(false);
      fetchData();
    } catch (e) { Alert.alert('Error', e?.response?.data?.message || 'Create failed'); }
  };

  const deleteClassroom = (id) => {
    Alert.alert('Delete Classroom','Are you sure?',[
      { text:'Cancel' },
      { text:'Delete', style:'destructive', onPress: async () => {
        try { await api.delete(`/admin/classrooms/${id}`); fetchData(); }
        catch { Alert.alert('Error','Delete failed'); }
      }},
    ]);
  };

  const renderClassroom = ({ item }) => (
    <View style={styles.card}>
      <LinearGradient colors={[colors.purple+'22', colors.cyan+'11']} style={styles.cardGrad}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardName}>{item.name}</Text>
            <Text style={styles.cardSub}>{item.subject?.name || 'No Subject'} · {item.subject?.code}</Text>
          </View>
          <Badge label={`Y${item.year}`} color={colors.purple} />
        </View>
        <View style={styles.cardBottom}>
          <View style={styles.infoChip}>
            <Ionicons name="people" size={13} color={colors.cyan} />
            <Text style={styles.chipText}>{item.students?.length || 0} Students</Text>
          </View>
          <View style={styles.infoChip}>
            <Ionicons name="grid" size={13} color={colors.green} />
            <Text style={styles.chipText}>Sec: {item.section}</Text>
          </View>
          <View style={styles.infoChip}>
            <Ionicons name="calendar" size={13} color={colors.yellow} />
            <Text style={styles.chipText}>{item.session}</Text>
          </View>
          <TouchableOpacity onPress={() => deleteClassroom(item._id)}>
            <Ionicons name="trash-outline" size={18} color={colors.red} />
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );

  if (loading) return <Loader />;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.countText}>{classrooms.length} Classrooms</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModal(true)}>
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.addText}>Create</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={classrooms}
        keyExtractor={i => i._id}
        renderItem={renderClassroom}
        contentContainerStyle={{ padding: 14 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.purple} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="school-outline" size={48} color={colors.text3} />
            <Text style={styles.emptyText}>No classrooms yet</Text>
          </View>
        }
      />

      <Modal visible={modal} animationType="slide" transparent onRequestClose={() => setModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Classroom</Text>
              <TouchableOpacity onPress={() => setModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Classroom Name *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g. CS Year 1 Section A - DS"
                  placeholderTextColor={colors.text3}
                  value={form.name}
                  onChangeText={v => setForm(p => ({...p, name:v}))}
                />
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Subject *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {subjects.map(s => (
                    <TouchableOpacity
                      key={s._id}
                      style={[styles.subjectChip, form.subjectId === s._id && styles.subjectChipActive]}
                      onPress={() => setForm(p => ({...p, subjectId: s._id}))}
                    >
                      <Text style={[styles.subjectChipText, form.subjectId === s._id && { color:'#fff' }]}>
                        {s.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Session *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="2024-2025"
                  placeholderTextColor={colors.text3}
                  value={form.session}
                  onChangeText={v => setForm(p => ({...p, session:v}))}
                />
              </View>
              <View style={styles.formRow}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.formLabel}>Year *</Text>
                  <View style={styles.segmented}>
                    {['1','2','3','4'].map(y => (
                      <TouchableOpacity
                        key={y}
                        style={[styles.seg, form.year === y && styles.segActive]}
                        onPress={() => setForm(p => ({...p, year:y}))}
                      >
                        <Text style={[styles.segText, form.year === y && styles.segTextActive]}>{y}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Section</Text>
                <View style={styles.segmented}>
                  {['General','A','B','C','D'].map(s => (
                    <TouchableOpacity
                      key={s}
                      style={[styles.seg, form.section === s && styles.segActive]}
                      onPress={() => setForm(p => ({...p, section:s}))}
                    >
                      <Text style={[styles.segText, form.section === s && styles.segTextActive]}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <TouchableOpacity onPress={createClassroom}>
                <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.submitBtn}>
                  <Text style={styles.submitText}>Create & Auto-Enroll</Text>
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
  container:        { flex: 1, backgroundColor: colors.bg },
  topRow:           { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  countText:        { fontSize: 13, color: colors.text3 },
  addBtn:           {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.purple, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10,
  },
  addText:          { color: '#fff', fontWeight: '600', fontSize: 13 },
  card:             { marginBottom: 12, borderRadius: 16, overflow: 'hidden' },
  cardGrad:         { padding: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 16 },
  cardTop:          { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  cardName:         { fontSize: 15, fontWeight: '700', color: colors.text },
  cardSub:          { fontSize: 12, color: colors.text3, marginTop: 3 },
  cardBottom:       { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  infoChip:         { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chipText:         { fontSize: 12, color: colors.text2 },
  emptyState:       { alignItems: 'center', paddingTop: 60 },
  emptyText:        { color: colors.text3, marginTop: 12, fontSize: 15 },
  modalOverlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal:            {
    backgroundColor: '#12123a', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, maxHeight: '90%',
  },
  modalHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:       { fontSize: 18, fontWeight: '700', color: colors.text },
  formGroup:        { marginBottom: 14 },
  formLabel:        { fontSize: 12, color: colors.text3, marginBottom: 6 },
  formInput:        {
    backgroundColor: colors.glass, borderRadius: 10, borderWidth: 1,
    borderColor: colors.border, color: colors.text, padding: 12, fontSize: 14,
  },
  formRow:          { flexDirection: 'row' },
  subjectChip:      {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8,
    backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border,
  },
  subjectChipActive:{ backgroundColor: colors.purple, borderColor: colors.purple },
  subjectChipText:  { color: colors.text3, fontSize: 12 },
  segmented:        { flexDirection: 'row', gap: 6 },
  seg:              {
    flex: 1, padding: 8, borderRadius: 8, alignItems: 'center',
    backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border,
  },
  segActive:        { backgroundColor: colors.purple, borderColor: colors.purple },
  segText:          { color: colors.text3, fontSize: 12 },
  segTextActive:    { color: '#fff', fontWeight: '700' },
  submitBtn:        { borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 20 },
  submitText:       { color: '#fff', fontSize: 16, fontWeight: '700' },
});