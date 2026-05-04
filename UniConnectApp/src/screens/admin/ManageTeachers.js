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

const TABS = ['All', 'Pending', 'Approved'];

export default function ManageTeachers() {
  const [teachers, setTeachers]   = useState([]);
  const [tab, setTab]             = useState('All');
  const [search, setSearch]       = useState('');
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefresh]  = useState(false);
  const [addModal, setAddModal]   = useState(false);
  const [form, setForm] = useState({ name:'', email:'', department:'' });

  const fetchTeachers = async () => {
    try {
      const res = await api.get('/admin/teachers');
      setTeachers(res.data || []);
    } catch { Alert.alert('Error','Failed to load teachers'); }
    finally { setLoading(false); setRefresh(false); }
  };

  useEffect(() => { fetchTeachers(); }, []);
  const onRefresh = useCallback(() => { setRefresh(true); fetchTeachers(); }, []);

  const filtered = teachers.filter(t => {
    const q = search.toLowerCase();
    const matchSearch = t.name?.toLowerCase().includes(q) || t.email?.toLowerCase().includes(q);
    if (!matchSearch) return false;
    if (tab === 'Pending')  return !t.isApproved;
    if (tab === 'Approved') return t.isApproved;
    return true;
  });

  const approve = async (id) => {
    try { await api.post(`/admin/teachers/${id}/approve`); fetchTeachers(); }
    catch { Alert.alert('Error','Approval failed'); }
  };

  const reject = (id) => {
    Alert.alert('Reject Teacher','Are you sure?',[
      { text:'Cancel' },
      { text:'Reject', style:'destructive', onPress: async () => {
        try { await api.delete(`/admin/teachers/${id}/reject`); fetchTeachers(); }
        catch { Alert.alert('Error','Rejection failed'); }
      }},
    ]);
  };

  const deleteTeacher = (id) => {
    Alert.alert('Delete Teacher','Permanently delete this teacher?',[
      { text:'Cancel' },
      { text:'Delete', style:'destructive', onPress: async () => {
        try { await api.delete(`/admin/teachers/${id}`); fetchTeachers(); }
        catch { Alert.alert('Error','Delete failed'); }
      }},
    ]);
  };

  const addTeacher = async () => {
    if (!form.name || !form.email || !form.department) {
      Alert.alert('Error','Fill all fields'); return;
    }
    try {
      await api.post('/admin/teachers', form);
      Alert.alert('Success','Teacher added');
      setAddModal(false);
      setForm({ name:'', email:'', department:'' });
      fetchTeachers();
    } catch (e) {
      Alert.alert('Error', e?.response?.data?.message || 'Add failed');
    }
  };

  const renderTeacher = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <View style={[styles.avatar, { backgroundColor: item.isApproved ? colors.purple+'33' : colors.yellow+'33' }]}>
          <Text style={[styles.avatarText, { color: item.isApproved ? colors.purple : colors.yellow }]}>
            {item.name?.[0]?.toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardName}>{item.name}</Text>
          <Text style={styles.cardSub}>{item.email}</Text>
          <Text style={styles.cardDept}>{item.department}</Text>
        </View>
      </View>
      <View style={styles.cardActions}>
        <Badge
          label={item.isApproved ? 'Approved' : 'Pending'}
          color={item.isApproved ? colors.green : colors.yellow}
        />
        {!item.isApproved && (
          <View style={styles.approvalBtns}>
            <TouchableOpacity onPress={() => approve(item._id)} style={styles.iconBtn}>
              <Ionicons name="checkmark-circle" size={26} color={colors.green} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => reject(item._id)} style={styles.iconBtn}>
              <Ionicons name="close-circle" size={26} color={colors.red} />
            </TouchableOpacity>
          </View>
        )}
        <TouchableOpacity onPress={() => deleteTeacher(item._id)} style={styles.iconBtn}>
          <Ionicons name="trash-outline" size={18} color={colors.red} />
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) return <Loader />;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={colors.text3} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search teachers..."
            placeholderTextColor={colors.text3}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {TABS.map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.countText}>{filtered.length} Teachers</Text>

      <FlatList
        data={filtered}
        keyExtractor={i => i._id}
        renderItem={renderTeacher}
        contentContainerStyle={{ padding: 14, paddingTop: 0 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.purple} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="person-outline" size={48} color={colors.text3} />
            <Text style={styles.emptyText}>No teachers found</Text>
          </View>
        }
      />

      {/* Add Modal */}
      <Modal visible={addModal} animationType="slide" transparent onRequestClose={() => setAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Teacher</Text>
              <TouchableOpacity onPress={() => setAddModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            {[
              { key:'name',       label:'Full Name *',  placeholder:'Dr. Jane Smith' },
              { key:'email',      label:'Email *',      placeholder:'jane@uni.edu', kb:'email-address' },
              { key:'department', label:'Department *', placeholder:'Computer Science' },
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
            <TouchableOpacity onPress={addTeacher}>
              <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.submitBtn}>
                <Text style={styles.submitText}>Add Teacher</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: colors.bg },
  topBar:       { flexDirection: 'row', padding: 14, gap: 10 },
  searchBox:    {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.glass, borderRadius: 12, paddingHorizontal: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  searchInput:  { flex: 1, color: colors.text, height: 44, fontSize: 14 },
  addBtn:       {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center',
  },
  tabs:         { flexDirection: 'row', paddingHorizontal: 14, gap: 8, marginBottom: 8 },
  tab:          {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border,
  },
  tabActive:    { backgroundColor: colors.purple, borderColor: colors.purple },
  tabText:      { color: colors.text3, fontSize: 13 },
  tabTextActive:{ color: '#fff', fontWeight: '600' },
  countText:    { fontSize: 12, color: colors.text3, paddingHorizontal: 16, marginBottom: 4 },
  card:         {
    backgroundColor: colors.glass, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: colors.border, marginBottom: 10,
  },
  cardLeft:     { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  avatar:       {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText:   { fontSize: 18, fontWeight: '700' },
  cardName:     { fontSize: 14, fontWeight: '600', color: colors.text },
  cardSub:      { fontSize: 12, color: colors.text3, marginTop: 2 },
  cardDept:     { fontSize: 11, color: colors.cyan, marginTop: 1 },
  cardActions:  { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  approvalBtns: { flexDirection: 'row', gap: 4 },
  iconBtn:      { padding: 2 },
  emptyState:   { alignItems: 'center', paddingTop: 60 },
  emptyText:    { color: colors.text3, marginTop: 12, fontSize: 15 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal:        {
    backgroundColor: '#12123a', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, maxHeight: '80%',
  },
  modalHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:   { fontSize: 18, fontWeight: '700', color: colors.text },
  formGroup:    { marginBottom: 14 },
  formLabel:    { fontSize: 12, color: colors.text3, marginBottom: 6 },
  formInput:    {
    backgroundColor: colors.glass, borderRadius: 10, borderWidth: 1,
    borderColor: colors.border, color: colors.text, padding: 12, fontSize: 14,
  },
  submitBtn:    { borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 10 },
  submitText:   { color: '#fff', fontSize: 16, fontWeight: '700' },
});
