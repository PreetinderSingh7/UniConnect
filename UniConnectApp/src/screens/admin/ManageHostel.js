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

const TABS = ['Hostels', 'Wardens', 'Applications'];

export default function ManageHostel() {
  const [tab, setTab]             = useState('Hostels');
  const [hostels, setHostels]     = useState([]);
  const [wardens, setWardens]     = useState([]);
  const [applications, setApps]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefresh]  = useState(false);
  const [modal, setModal]         = useState(false);
  const [modalType, setModalType] = useState('hostel');
  const [hostelForm, setHostelForm] = useState({ name:'', address:'', type:'boys', totalRooms:'', totalCapacity:'', monthlyFee:'' });
  const [wardenForm, setWardenForm] = useState({ name:'', email:'', password:'', phone:'', department:'' });

  const fetchData = async () => {
    try {
      const [hRes, wRes, aRes] = await Promise.all([
        api.get('/hostel/admin/hostels'),
        api.get('/hostel/admin/wardens').catch(() => ({ data: [] })),
        api.get('/hostel/admin/applications'),
      ]);
      setHostels(hRes.data || []);
      setWardens(wRes.data || []);
      setApps(aRes.data || []);
    } catch { /* partial load okay */ }
    finally { setLoading(false); setRefresh(false); }
  };

  useEffect(() => { fetchData(); }, []);
  const onRefresh = useCallback(() => { setRefresh(true); fetchData(); }, []);

  const openAddHostel  = () => { setModalType('hostel');  setHostelForm({ name:'', address:'', type:'boys', totalRooms:'', totalCapacity:'', monthlyFee:'' }); setModal(true); };
  const openAddWarden  = () => { setModalType('warden');  setWardenForm({ name:'', email:'', password:'', phone:'', department:'' }); setModal(true); };

  const createHostel = async () => {
    if (!hostelForm.name || !hostelForm.totalRooms) { Alert.alert('Error','Fill required fields'); return; }
    try {
      await api.post('/hostel/admin/hostels', {
        ...hostelForm,
        totalRooms: parseInt(hostelForm.totalRooms),
        totalCapacity:  parseInt(hostelForm.totalCapacity),
        monthlyFee: parseInt(hostelForm.monthlyFee),
      });
      Alert.alert('Success','Hostel created');
      setModal(false);
      fetchData();
    } catch (e) { Alert.alert('Error', e?.response?.data?.message || 'Failed'); }
  };

  const createWarden = async () => {
    if (!wardenForm.name || !wardenForm.email || !wardenForm.password) { Alert.alert('Error','Fill required fields'); return; }
    try {
      const res = await api.post('/hostel/admin/wardens', wardenForm);
      const wardenId = res.data?.warden?._id;
      if (wardenId && wardenForm.hostelId) {
        await api.put(`/hostel/admin/hostels/${wardenForm.hostelId}/assign-warden`, { wardenId });
      }
      Alert.alert('Success','Warden added');
      setModal(false);
      fetchData();
    } catch (e) { Alert.alert('Error', e?.response?.data?.message || 'Failed'); }
  };

  const renderHostel = ({ item }) => (
    <View style={styles.card}>
      <LinearGradient colors={[colors.purple+'22', colors.bg2]} style={styles.cardInner}>
        <View style={styles.cardTop}>
          <View style={styles.hostelIcon}>
            <Ionicons name="home" size={24} color={colors.purple} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.hostelName}>{item.name}</Text>
            <Text style={styles.hostelAddr}>{item.address}</Text>
          </View>
          <Badge label={item.isActive ? 'Active' : 'Inactive'} color={item.isActive ? colors.green : colors.red} />
        </View>
        <View style={styles.hostelStats}>
          <View style={styles.statChip}>
            <Ionicons name="bed-outline" size={14} color={colors.cyan} />
            <Text style={styles.statChipText}>{item.totalCapacity || 0} Capacity</Text>
          </View>
          <View style={styles.statChip}>
            <Ionicons name="grid-outline" size={14} color={colors.green} />
            <Text style={styles.statChipText}>{item.totalRooms} Rooms</Text>
          </View>
          <View style={styles.statChip}>
            <Ionicons name="cash-outline" size={14} color={colors.yellow} />
            <Text style={styles.statChipText}>₹{item.monthlyFee || 0}/mo</Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );

  const renderWarden = ({ item }) => (
    <View style={styles.wardenCard}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.name?.[0]?.toUpperCase()}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.wardenName}>{item.name}</Text>
        <Text style={styles.wardenEmail}>{item.email}</Text>
        {item.assignedHostel && <Text style={styles.wardenHostel}>Hostel: {item.assignedHostel?.name || 'Assigned'}</Text>}
      </View>
      <Badge label="Warden" color={colors.purple} />
    </View>
  );

  const renderApplication = ({ item }) => (
    <View style={styles.appCard}>
      <View style={{ flex: 1 }}>
        <Text style={styles.appStudentName}>{item.student?.name || 'Unknown'}</Text>
        <Text style={styles.appStudentInfo}>{item.student?.rollNumber} · Year {item.student?.year}</Text>
        <Text style={styles.appHostelName}>{item.hostel?.name || 'Unknown Hostel'}</Text>
        <Text style={styles.appReason} numberOfLines={2}>{item.reason}</Text>
      </View>
      <Badge label={item.status} color={item.status === 'approved' ? colors.green : item.status === 'pending' ? colors.yellow : colors.red} />
    </View>
  );

  if (loading) return <Loader />;

  const tabData     = { Hostels: hostels, Wardens: wardens, Applications: applications };
  const tabRenderer = { Hostels: renderHostel, Wardens: renderWarden, Applications: renderApplication };

  return (
    <View style={styles.container}>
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

      {/* FAB */}
      {tab !== 'Applications' && (
        <TouchableOpacity
          style={styles.fab}
          onPress={tab === 'Hostels' ? openAddHostel : openAddWarden}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>
      )}

      <FlatList
        data={tabData[tab]}
        keyExtractor={i => i._id}
        renderItem={tabRenderer[tab]}
        contentContainerStyle={{ padding: 14, paddingBottom: 80 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.purple} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="home-outline" size={48} color={colors.text3} />
            <Text style={styles.emptyText}>No {tab.toLowerCase()} yet</Text>
          </View>
        }
      />

      {/* Add Hostel / Warden Modal */}
      <Modal visible={modal} animationType="slide" transparent onRequestClose={() => setModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{modalType === 'hostel' ? 'Add Hostel' : 'Add Warden'}</Text>
              <TouchableOpacity onPress={() => setModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {modalType === 'hostel' ? (
                <>
                  {[
                    { key:'name',           label:'Hostel Name *',      placeholder:'Boys Hostel A' },
                    { key:'address',        label:'Address',            placeholder:'Block 4, Campus' },
                    { key:'totalRooms',     label:'Total Rooms *',      placeholder:'50', kb:'numeric' },
                    { key:'type',           label:'Type',               placeholder:'boys / girls / co-ed' },
                    { key:'totalCapacity',  label:'Total Capacity *',   placeholder:'100', kb:'numeric' },
                    { key:'monthlyFee',     label:'Monthly Fee ₹',      placeholder:'5000', kb:'numeric' },
                  ].map(f => (
                    <View key={f.key} style={styles.formGroup}>
                      <Text style={styles.formLabel}>{f.label}</Text>
                      <TextInput
                        style={styles.formInput}
                        placeholder={f.placeholder}
                        placeholderTextColor={colors.text3}
                        value={hostelForm[f.key]}
                        onChangeText={v => setHostelForm(p => ({...p,[f.key]:v}))}
                        keyboardType={f.kb || 'default'}
                      />
                    </View>
                  ))}
                  <TouchableOpacity onPress={createHostel}>
                    <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.submitBtn}>
                      <Text style={styles.submitText}>Create Hostel</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  {[
                    { key:'name',  label:'Full Name *', placeholder:'John Warden' },
                    { key:'email', label:'Email *',     placeholder:'warden@uni.edu', kb:'email-address' },
                    { key:'password', label:'Password *', placeholder:'Temporary password' },
                    { key:'phone', label:'Phone',       placeholder:'+91 9999999999', kb:'phone-pad' },
                    { key:'department', label:'Department', placeholder:'Hostel Administration' },
                  ].map(f => (
                    <View key={f.key} style={styles.formGroup}>
                      <Text style={styles.formLabel}>{f.label}</Text>
                      <TextInput
                        style={styles.formInput}
                        placeholder={f.placeholder}
                        placeholderTextColor={colors.text3}
                        value={wardenForm[f.key]}
                        onChangeText={v => setWardenForm(p => ({...p,[f.key]:v}))}
                        keyboardType={f.kb || 'default'}
                        autoCapitalize="none"
                      />
                    </View>
                  ))}
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Assign to Hostel</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {hostels.map(h => (
                        <TouchableOpacity
                          key={h._id}
                          style={[styles.hostelChip, wardenForm.hostelId === h._id && styles.hostelChipActive]}
                          onPress={() => setWardenForm(p => ({...p, hostelId: h._id}))}
                        >
                          <Text style={[styles.hostelChipText, wardenForm.hostelId === h._id && { color:'#fff' }]}>{h.name}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                  <TouchableOpacity onPress={createWarden}>
                    <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.submitBtn}>
                      <Text style={styles.submitText}>Add Warden</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: colors.bg },
  tabs:            { flexDirection: 'row', padding: 14, gap: 8 },
  tab:             { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border },
  tabActive:       { backgroundColor: colors.purple, borderColor: colors.purple },
  tabText:         { color: colors.text3, fontSize: 13 },
  tabTextActive:   { color: '#fff', fontWeight: '600' },
  fab:             { position: 'absolute', right: 20, bottom: 24, zIndex: 99, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center', elevation: 8, shadowColor: colors.purple, shadowOffset: { width:0, height:4 }, shadowOpacity: 0.5, shadowRadius: 8 },
  card:            { marginBottom: 12, borderRadius: 16, overflow: 'hidden' },
  cardInner:       { padding: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 16 },
  cardTop:         { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  hostelIcon:      { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.purple+'33', alignItems: 'center', justifyContent: 'center' },
  hostelName:      { fontSize: 16, fontWeight: '700', color: colors.text },
  hostelAddr:      { fontSize: 12, color: colors.text3, marginTop: 2 },
  hostelStats:     { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  statChip:        { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.bg2, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  statChipText:    { fontSize: 12, color: colors.text2 },
  wardenCard:      { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.glass, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 10, gap: 12 },
  avatar:          { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.purple+'33', alignItems: 'center', justifyContent: 'center' },
  avatarText:      { color: colors.purple, fontSize: 18, fontWeight: '700' },
  wardenName:      { fontSize: 14, fontWeight: '600', color: colors.text },
  wardenEmail:     { fontSize: 12, color: colors.text3, marginTop: 2 },
  wardenHostel:    { fontSize: 11, color: colors.cyan, marginTop: 2 },
  appCard:         { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.glass, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 10, gap: 12 },
  appStudentName:  { fontSize: 14, fontWeight: '600', color: colors.text },
  appStudentInfo:  { fontSize: 12, color: colors.text3, marginTop: 2 },
  appHostelName:   { fontSize: 12, color: colors.cyan, marginTop: 2 },
  appReason:       { fontSize: 12, color: colors.text2, marginTop: 4 },
  appActions:      { flexDirection: 'row', gap: 6 },
  approveBtn:      { padding: 2 },
  rejectBtn:       { padding: 2 },
  emptyState:      { alignItems: 'center', paddingTop: 60 },
  emptyText:       { color: colors.text3, marginTop: 12, fontSize: 15 },
  modalOverlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal:           { backgroundColor: '#12123a', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:      { fontSize: 18, fontWeight: '700', color: colors.text },
  formGroup:       { marginBottom: 14 },
  formLabel:       { fontSize: 12, color: colors.text3, marginBottom: 6 },
  formInput:       { backgroundColor: colors.glass, borderRadius: 10, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 12, fontSize: 14 },
  hostelChip:      { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border },
  hostelChipActive:{ backgroundColor: colors.purple, borderColor: colors.purple },
  hostelChipText:  { color: colors.text3, fontSize: 12 },
  submitBtn:       { borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 20 },
  submitText:      { color: '#fff', fontSize: 16, fontWeight: '700' },
});
