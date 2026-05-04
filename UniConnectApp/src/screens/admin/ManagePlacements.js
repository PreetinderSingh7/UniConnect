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

const STATUS_COLORS = { active: colors.green, closed: colors.red, upcoming: colors.yellow };

export default function ManagePlacements() {
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefresh]    = useState(false);
  const [modal, setModal]           = useState(false);
  const [editItem, setEditItem]     = useState(null);
  const [form, setForm] = useState({
    title: '', company: '', description: '', type: 'Full-time',
    eligibleYears: ['3','4'], minAttendance: '75', minMarks: '60',
    package: '', location: '', deadline: '', applyLink: '',
  });

  const fetchPlacements = async () => {
    try {
      const res = await api.get('/admin/placements');
      setPlacements(res.data || []);
    } catch { Alert.alert('Error','Failed to load placements'); }
    finally { setLoading(false); setRefresh(false); }
  };

  useEffect(() => { fetchPlacements(); }, []);
  const onRefresh = useCallback(() => { setRefresh(true); fetchPlacements(); }, []);

  const openAdd  = () => { setEditItem(null); setForm({ title:'', company:'', description:'', type:'Full-time', eligibleYears:['3','4'], minAttendance:'75', minMarks:'60', package:'', location:'', deadline:'', applyLink:'' }); setModal(true); };
  const openEdit = (p) => {
    setEditItem(p);
    setForm({
      title: p.title, company: p.company, description: p.description,
      type: p.type, eligibleYears: p.eligibleYears?.map(String) || ['3','4'],
      minAttendance: String(p.minAttendance || 75), minMarks: String(p.minMarks || 60),
      package: p.package || '', location: p.location || '',
      deadline: p.deadline ? p.deadline.slice(0,10) : '',
      applyLink: p.applyLink || '',
    });
    setModal(true);
  };

  const toggleYear = (y) => {
    setForm(p => ({
      ...p,
      eligibleYears: p.eligibleYears.includes(y)
        ? p.eligibleYears.filter(x => x !== y)
        : [...p.eligibleYears, y],
    }));
  };

  const save = async () => {
    if (!form.title || !form.company) { Alert.alert('Error','Title and company are required'); return; }
    const payload = {
      ...form,
      eligibleYears: form.eligibleYears.map(Number),
      minAttendance: parseInt(form.minAttendance),
      minMarks: parseInt(form.minMarks),
    };
    try {
      if (editItem) await api.put(`/admin/placements/${editItem._id}`, payload);
      else          await api.post('/admin/placements', payload);
      Alert.alert('Success', editItem ? 'Updated' : 'Posted');
      setModal(false);
      fetchPlacements();
    } catch (e) { Alert.alert('Error', e?.response?.data?.message || 'Save failed'); }
  };

  const deletePlacement = (id) => {
    Alert.alert('Delete Placement','Are you sure?',[
      { text:'Cancel' },
      { text:'Delete', style:'destructive', onPress: async () => {
        try { await api.delete(`/admin/placements/${id}`); fetchPlacements(); }
        catch { Alert.alert('Error','Delete failed'); }
      }},
    ]);
  };

  const renderPlacement = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.companyIcon}>
          <Ionicons name="briefcase" size={22} color={colors.cyan} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.jobTitle}>{item.title}</Text>
          <Text style={styles.companyName}>{item.company}</Text>
        </View>
        <Badge label={item.status || 'active'} color={STATUS_COLORS[item.status] || colors.green} />
      </View>
      <View style={styles.cardMeta}>
        {item.package && (
          <View style={styles.metaChip}>
            <Ionicons name="cash-outline" size={12} color={colors.green} />
            <Text style={styles.metaText}>{item.package}</Text>
          </View>
        )}
        {item.location && (
          <View style={styles.metaChip}>
            <Ionicons name="location-outline" size={12} color={colors.pink} />
            <Text style={styles.metaText}>{item.location}</Text>
          </View>
        )}
        <View style={styles.metaChip}>
          <Ionicons name="people-outline" size={12} color={colors.purple} />
          <Text style={styles.metaText}>Year {item.eligibleYears?.join(', ')}</Text>
        </View>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(item)}>
          <Ionicons name="pencil-outline" size={15} color={colors.cyan} />
          <Text style={styles.editText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteChip} onPress={() => deletePlacement(item._id)}>
          <Ionicons name="trash-outline" size={15} color={colors.red} />
          <Text style={styles.deleteChipText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) return <Loader />;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.countText}>{placements.length} Placements</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.addText}>Post</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={placements}
        keyExtractor={i => i._id}
        renderItem={renderPlacement}
        contentContainerStyle={{ padding: 14 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.purple} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="briefcase-outline" size={48} color={colors.text3} />
            <Text style={styles.emptyText}>No placements posted</Text>
          </View>
        }
      />

      <Modal visible={modal} animationType="slide" transparent onRequestClose={() => setModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editItem ? 'Edit Placement' : 'Post Placement'}</Text>
              <TouchableOpacity onPress={() => setModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {[
                { key:'title',       label:'Job Title *',        placeholder:'Software Engineer Intern' },
                { key:'company',     label:'Company *',          placeholder:'Google' },
                { key:'description', label:'Description',        placeholder:'Role description...', multi:true },
                { key:'package',     label:'Package (CTC)',      placeholder:'12 LPA' },
                { key:'location',    label:'Location',           placeholder:'Bangalore, India' },
                { key:'deadline',    label:'Deadline (YYYY-MM-DD)', placeholder:'2025-03-31' },
                { key:'applyLink',   label:'Apply Link',         placeholder:'https://...', kb:'url' },
              ].map(f => (
                <View key={f.key} style={styles.formGroup}>
                  <Text style={styles.formLabel}>{f.label}</Text>
                  <TextInput
                    style={[styles.formInput, f.multi && { height: 80, textAlignVertical:'top' }]}
                    placeholder={f.placeholder}
                    placeholderTextColor={colors.text3}
                    value={form[f.key]}
                    onChangeText={v => setForm(p => ({...p,[f.key]:v}))}
                    multiline={f.multi}
                    keyboardType={f.kb || 'default'}
                    autoCapitalize="none"
                  />
                </View>
              ))}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Eligible Years</Text>
                <View style={styles.segmented}>
                  {['1','2','3','4'].map(y => (
                    <TouchableOpacity
                      key={y}
                      style={[styles.seg, form.eligibleYears.includes(y) && styles.segActive]}
                      onPress={() => toggleYear(y)}
                    >
                      <Text style={[styles.segText, form.eligibleYears.includes(y) && styles.segTextActive]}>Y{y}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={styles.formRow}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.formLabel}>Min Attendance %</Text>
                  <TextInput
                    style={styles.formInput}
                    value={form.minAttendance}
                    onChangeText={v => setForm(p => ({...p, minAttendance:v}))}
                    keyboardType="numeric"
                    placeholderTextColor={colors.text3}
                  />
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.formLabel}>Min Marks %</Text>
                  <TextInput
                    style={styles.formInput}
                    value={form.minMarks}
                    onChangeText={v => setForm(p => ({...p, minMarks:v}))}
                    keyboardType="numeric"
                    placeholderTextColor={colors.text3}
                  />
                </View>
              </View>
              <TouchableOpacity onPress={save}>
                <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.submitBtn}>
                  <Text style={styles.submitText}>{editItem ? 'Update' : 'Post Placement'}</Text>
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
  addBtn:           { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.purple, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  addText:          { color: '#fff', fontWeight: '600', fontSize: 13 },
  card:             { backgroundColor: colors.glass, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  cardTop:          { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  companyIcon:      { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.cyan+'22', alignItems: 'center', justifyContent: 'center' },
  jobTitle:         { fontSize: 15, fontWeight: '700', color: colors.text },
  companyName:      { fontSize: 12, color: colors.cyan, marginTop: 2 },
  cardMeta:         { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  metaChip:         { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.bg2, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  metaText:         { fontSize: 11, color: colors.text2 },
  cardActions:      { flexDirection: 'row', gap: 10 },
  editBtn:          { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.cyan+'22', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
  editText:         { color: colors.cyan, fontSize: 12, fontWeight: '600' },
  deleteChip:       { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.red+'22', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
  deleteChipText:   { color: colors.red, fontSize: 12, fontWeight: '600' },
  emptyState:       { alignItems: 'center', paddingTop: 60 },
  emptyText:        { color: colors.text3, marginTop: 12, fontSize: 15 },
  modalOverlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal:            { backgroundColor: '#12123a', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '92%' },
  modalHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:       { fontSize: 18, fontWeight: '700', color: colors.text },
  formGroup:        { marginBottom: 14 },
  formLabel:        { fontSize: 12, color: colors.text3, marginBottom: 6 },
  formInput:        { backgroundColor: colors.glass, borderRadius: 10, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 12, fontSize: 14 },
  formRow:          { flexDirection: 'row' },
  segmented:        { flexDirection: 'row', gap: 6 },
  seg:              { flex: 1, padding: 8, borderRadius: 8, alignItems: 'center', backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border },
  segActive:        { backgroundColor: colors.purple, borderColor: colors.purple },
  segText:          { color: colors.text3, fontSize: 12 },
  segTextActive:    { color: '#fff', fontWeight: '700' },
  submitBtn:        { borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 20 },
  submitText:       { color: '#fff', fontSize: 16, fontWeight: '700' },
});