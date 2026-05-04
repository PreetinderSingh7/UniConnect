import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, FlatList, TouchableOpacity,
  TextInput, Modal, Alert, RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Loader from '../../components/common/Loader';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';

export default function SuperAdminDashboard() {
  const [stats, setStats]           = useState(null);
  const [universities, setUnis]     = useState([]);
  const [activity, setActivity]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefresh]    = useState(false);
  const [modal, setModal]           = useState(false);
  const [detailModal, setDetail]    = useState(false);
  const [selectedUni, setSelected]  = useState(null);
  const [form, setForm] = useState({ name:'', code:'', address:'', email:'', phone:'' });

  const fetchData = async () => {
    try {
      const [sRes, uRes, aRes] = await Promise.all([
        api.get('/superadmin/stats'),
        api.get('/superadmin/universities'),
        api.get('/superadmin/activity'),
      ]);
      setStats(sRes.data);
      setUnis(uRes.data || []);
      setActivity(aRes.data || []);
    } catch { Alert.alert('Error','Failed to load dashboard'); }
    finally { setLoading(false); setRefresh(false); }
  };

  useEffect(() => { fetchData(); }, []);
  const onRefresh = useCallback(() => { setRefresh(true); fetchData(); }, []);

  const openDetail = async (code) => {
    try {
      const res = await api.get(`/superadmin/universities/${code}`);
      setSelected(res.data);
      setDetail(true);
    } catch { Alert.alert('Error','Failed to load details'); }
  };

  const createUniversity = async () => {
    if (!form.name || !form.code) { Alert.alert('Error','Name and code are required'); return; }
    try {
      await api.post('/superadmin/universities', form);
      Alert.alert('Success','University created');
      setModal(false);
      setForm({ name:'', code:'', address:'', email:'', phone:'' });
      fetchData();
    } catch (e) { Alert.alert('Error', e?.response?.data?.message || 'Create failed'); }
  };

  const toggleStatus = async (code, current) => {
    try {
      await api.put(`/superadmin/universities/${code}`, { isActive: !current });
      fetchData();
      if (detailModal) {
        const res = await api.get(`/superadmin/universities/${code}`);
        setSelected(res.data);
      }
    } catch { Alert.alert('Error','Update failed'); }
  };

  const renderUniversity = ({ item }) => (
    <TouchableOpacity style={styles.uniCard} onPress={() => openDetail(item.code)} activeOpacity={0.8}>
      <LinearGradient colors={[colors.purple+'22', colors.cyan+'11']} style={styles.uniGrad}>
        <View style={styles.uniTop}>
          <View style={styles.uniIcon}>
            <Ionicons name="business" size={22} color={colors.purple} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.uniName}>{item.name}</Text>
            <Text style={styles.uniCode}>{item.code}</Text>
          </View>
          <Badge label={item.isActive ? 'Active' : 'Inactive'} color={item.isActive ? colors.green : colors.red} />
        </View>
        <View style={styles.uniMeta}>
          {item.email && (
            <View style={styles.metaRow}>
              <Ionicons name="mail-outline" size={12} color={colors.text3} />
              <Text style={styles.metaText}>{item.email}</Text>
            </View>
          )}
          {item.address && (
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={12} color={colors.text3} />
              <Text style={styles.metaText}>{item.address}</Text>
            </View>
          )}
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  if (loading) return <Loader />;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.purple} />}
    >
      <LinearGradient colors={['#1a0533', colors.bg]} style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>🌐 Super Admin</Text>
            <Text style={styles.headerSub}>Platform Control Center</Text>
          </View>
          <TouchableOpacity style={styles.addUniBtn} onPress={() => setModal(true)}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addUniBtnText}>New Uni</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Stats */}
      <View style={styles.statsRow}>
        <StatCard icon="business"  label="Universities" value={stats?.universities  || 0} color={colors.purple} />
        <StatCard icon="people"    label="Students"     value={stats?.totalStudents || 0} color={colors.cyan}   />
        <StatCard icon="person"    label="Teachers"     value={stats?.totalTeachers || 0} color={colors.green}  />
        <StatCard icon="school"    label="Classrooms"   value={stats?.totalClassrooms||0} color={colors.yellow} />
      </View>

      {/* Universities */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="business" size={18} color={colors.purple} />
          <Text style={styles.sectionTitle}>Universities ({universities.length})</Text>
        </View>
        <FlatList
          data={universities}
          keyExtractor={i => i._id || i.code}
          renderItem={renderUniversity}
          scrollEnabled={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="business-outline" size={40} color={colors.text3} />
              <Text style={styles.emptyText}>No universities yet</Text>
            </View>
          }
        />
      </View>

      {/* Recent Activity */}
      {activity.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="pulse" size={18} color={colors.cyan} />
            <Text style={styles.sectionTitle}>Recent Activity</Text>
          </View>
          {activity.slice(0, 10).map((a, i) => (
            <View key={i} style={styles.activityRow}>
              <View style={[styles.actDot, { backgroundColor: colors.purple }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.actText}>{a.action || a.description || JSON.stringify(a)}</Text>
                <Text style={styles.actTime}>{a.universityCode} · {a.createdAt ? new Date(a.createdAt).toLocaleDateString() : ''}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Create University Modal */}
      <Modal visible={modal} animationType="slide" transparent onRequestClose={() => setModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create University</Text>
              <TouchableOpacity onPress={() => setModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {[
                { key:'name',    label:'University Name *', placeholder:'MIT Institute of Technology' },
                { key:'code',    label:'University Code *', placeholder:'MIT2024' },
                { key:'address', label:'Address',           placeholder:'Cambridge, MA' },
                { key:'email',   label:'Official Email',    placeholder:'admin@mit.edu', kb:'email-address' },
                { key:'phone',   label:'Phone',             placeholder:'+1 617 253 0000', kb:'phone-pad' },
              ].map(f => (
                <View key={f.key} style={styles.formGroup}>
                  <Text style={styles.formLabel}>{f.label}</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder={f.placeholder}
                    placeholderTextColor={colors.text3}
                    value={form[f.key]}
                    onChangeText={v => setForm(p => ({...p,[f.key]:v}))}
                    keyboardType={f.kb || 'default'}
                    autoCapitalize={f.key === 'code' ? 'characters' : 'none'}
                  />
                </View>
              ))}
              <TouchableOpacity onPress={createUniversity}>
                <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.submitBtn}>
                  <Text style={styles.submitText}>Create University</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* University Detail Modal */}
      <Modal visible={detailModal} animationType="slide" transparent onRequestClose={() => setDetail(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>University Details</Text>
              <TouchableOpacity onPress={() => setDetail(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            {selectedUni && (
              <ScrollView>
                <View style={styles.detailHeader}>
                  <View style={styles.uniIconLarge}>
                    <Ionicons name="business" size={32} color={colors.purple} />
                  </View>
                  <Text style={styles.detailUniName}>{selectedUni.name}</Text>
                  <Text style={styles.detailUniCode}>{selectedUni.code}</Text>
                </View>
                <View style={styles.detailStatsRow}>
                  <View style={styles.detailStat}>
                    <Text style={styles.detailStatVal}>{selectedUni.stats?.students || 0}</Text>
                    <Text style={styles.detailStatLabel}>Students</Text>
                  </View>
                  <View style={styles.detailStat}>
                    <Text style={styles.detailStatVal}>{selectedUni.stats?.teachers || 0}</Text>
                    <Text style={styles.detailStatLabel}>Teachers</Text>
                  </View>
                  <View style={styles.detailStat}>
                    <Text style={styles.detailStatVal}>{selectedUni.stats?.classrooms || 0}</Text>
                    <Text style={styles.detailStatLabel}>Classrooms</Text>
                  </View>
                </View>
                {[
                  ['Address', selectedUni.address || '—'],
                  ['Email',   selectedUni.email   || '—'],
                  ['Phone',   selectedUni.phone   || '—'],
                  ['Session', selectedUni.activeSession || '—'],
                  ['Status',  selectedUni.isActive ? 'Active' : 'Inactive'],
                ].map(([label, val]) => (
                  <View key={label} style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{label}</Text>
                    <Text style={styles.detailVal}>{val}</Text>
                  </View>
                ))}
                <TouchableOpacity
                  style={[styles.toggleBtn, { backgroundColor: selectedUni.isActive ? colors.red+'22' : colors.green+'22' }]}
                  onPress={() => toggleStatus(selectedUni.code, selectedUni.isActive)}
                >
                  <Ionicons name={selectedUni.isActive ? 'pause-circle' : 'play-circle'} size={20} color={selectedUni.isActive ? colors.red : colors.green} />
                  <Text style={[styles.toggleBtnText, { color: selectedUni.isActive ? colors.red : colors.green }]}>
                    {selectedUni.isActive ? 'Deactivate University' : 'Activate University'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: colors.bg },
  header:           { padding: 24, paddingTop: 50 },
  headerRow:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle:      { fontSize: 26, fontWeight: '800', color: colors.text },
  headerSub:        { fontSize: 13, color: colors.text3, marginTop: 4 },
  addUniBtn:        { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.purple, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  addUniBtnText:    { color: '#fff', fontWeight: '600', fontSize: 13 },
  statsRow:         { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 },
  section:          { marginHorizontal: 14, marginBottom: 20 },
  sectionHeader:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle:     { fontSize: 15, fontWeight: '700', color: colors.text },
  uniCard:          { marginBottom: 12 },
  uniGrad:          { borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  uniTop:           { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  uniIcon:          { width: 46, height: 46, borderRadius: 14, backgroundColor: colors.purple+'33', alignItems: 'center', justifyContent: 'center' },
  uniName:          { fontSize: 15, fontWeight: '700', color: colors.text },
  uniCode:          { fontSize: 12, color: colors.cyan, marginTop: 2 },
  uniMeta:          { gap: 4 },
  metaRow:          { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText:         { fontSize: 12, color: colors.text3 },
  activityRow:      { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  actDot:           { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  actText:          { fontSize: 13, color: colors.text2 },
  actTime:          { fontSize: 11, color: colors.text3, marginTop: 2 },
  emptyState:       { alignItems: 'center', paddingVertical: 30 },
  emptyText:        { color: colors.text3, marginTop: 8, fontSize: 14 },
  modalOverlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal:            { backgroundColor: '#12123a', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:       { fontSize: 18, fontWeight: '700', color: colors.text },
  formGroup:        { marginBottom: 14 },
  formLabel:        { fontSize: 12, color: colors.text3, marginBottom: 6 },
  formInput:        { backgroundColor: colors.glass, borderRadius: 10, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 12, fontSize: 14 },
  submitBtn:        { borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 20 },
  submitText:       { color: '#fff', fontSize: 16, fontWeight: '700' },
  detailHeader:     { alignItems: 'center', paddingVertical: 16 },
  uniIconLarge:     { width: 72, height: 72, borderRadius: 20, backgroundColor: colors.purple+'44', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  detailUniName:    { fontSize: 20, fontWeight: '700', color: colors.text },
  detailUniCode:    { fontSize: 14, color: colors.cyan, marginTop: 4 },
  detailStatsRow:   { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 16, marginBottom: 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border },
  detailStat:       { alignItems: 'center' },
  detailStatVal:    { fontSize: 22, fontWeight: '800', color: colors.text },
  detailStatLabel:  { fontSize: 11, color: colors.text3, marginTop: 2 },
  detailRow:        { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  detailLabel:      { fontSize: 13, color: colors.text3 },
  detailVal:        { fontSize: 13, color: colors.text, fontWeight: '500' },
  toggleBtn:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, padding: 14, marginTop: 16, marginBottom: 8 },
  toggleBtnText:    { fontSize: 14, fontWeight: '700' },
});