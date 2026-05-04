import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, TextInput, RefreshControl, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';

export default function WardenStudents() {
  const [students, setStudents] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('students');
  const [refreshing, setRefreshing] = useState(false);
  const [appModal, setAppModal] = useState(null);
  const [roomNumber, setRoomNumber] = useState('');
  const [floor, setFloor] = useState('');
  const [processing, setProcessing] = useState(false);

  const load = async () => {
    try {
      const [sRes, aRes] = await Promise.all([
        api.get('/hostel/warden/students'),
        api.get('/hostel/warden/applications'),
      ]);
      setStudents(sRes.data || []);
      setApplications(aRes.data || []);
    } catch (e) {} finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  const approveApp = async (appId) => {
    if (!roomNumber || !floor) { Toast.show({ type: 'error', text1: 'Enter room number and floor' }); return; }
    setProcessing(true);
    try {
      await api.put(`/hostel/warden/applications/${appId}/approve`, { roomNumber, remarks: floor ? `Floor ${floor}` : '' });
      Toast.show({ type: 'success', text1: 'Student approved! Email sent.' });
      setAppModal(null);
      load();
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || 'Failed' });
    } finally { setProcessing(false); }
  };

  const rejectApp = async (appId) => {
    setProcessing(true);
    try {
      await api.put(`/hostel/warden/applications/${appId}/reject`, { rejectionReason: 'Rejected by warden' });
      Toast.show({ type: 'success', text1: 'Application rejected.' });
      setAppModal(null);
      load();
    } catch (e) {} finally { setProcessing(false); }
  };

  if (loading) return <Loader message="Loading students..." />;

  const filtered = students.filter(a => {
    const s = a.student || a;
    return s.name?.toLowerCase().includes(search.toLowerCase()) || s.rollNumber?.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Hostel Students" subtitle={`${students.length} residents`} />
      
      <View style={styles.tabRow}>
        {['students', 'applications'].map(t => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
            <Text style={[styles.tabText, tab === t && { color: colors.cyan }]}>
              {t === 'students' ? `Residents (${students.length})` : `Applications (${applications.filter(a => a.status === 'pending').length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'students' ? (
        <FlatList
          data={filtered}
          keyExtractor={i => i._id}
          contentContainerStyle={{ padding: 16 }}
          ListHeaderComponent={
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={colors.text3} />
              <TextInput style={styles.searchInput} value={search} onChangeText={setSearch} placeholder="Search students..." placeholderTextColor={colors.text3} />
            </View>
          }
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.cyan} />}
          ListEmptyComponent={<EmptyState icon="people-outline" title="No students" subtitle="No students in hostel yet" />}
          renderItem={({ item }) => (
            <View style={styles.studentCard}>
              <View style={styles.sAvatar}><Text style={{ color: colors.cyan, fontWeight: '800', fontSize: 16 }}>{(item.student || item).name?.[0]}</Text></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.sName}>{(item.student || item).name}</Text>
                <Text style={styles.sRoll}>{(item.student || item).rollNumber} • Year {(item.student || item).year}</Text>
                <Text style={styles.sRoom}>Room {item.roomNumber || 'TBD'}</Text>
              </View>
              <View style={[styles.activeBadge]}><Text style={styles.activeBadgeText}>Active</Text></View>
            </View>
          )}
        />
      ) : (
        <FlatList
          data={applications}
          keyExtractor={i => i._id}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.cyan} />}
          ListEmptyComponent={<EmptyState icon="document-outline" title="No applications" subtitle="No pending applications" />}
          renderItem={({ item }) => (
            <View style={styles.appCard}>
              <View style={styles.appHeader}>
                <View style={styles.sAvatar}><Text style={{ color: colors.purple, fontWeight: '800' }}>{item.student?.name?.[0]}</Text></View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.sName}>{item.student?.name}</Text>
                  <Text style={styles.sRoll}>Year {item.student?.year} • {item.student?.department}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: item.status === 'pending' ? colors.yellowLight : item.status === 'approved' ? colors.greenLight : colors.redLight, borderColor: item.status === 'pending' ? colors.yellow : item.status === 'approved' ? colors.green : colors.red }]}>
                  <Text style={{ color: item.status === 'pending' ? colors.yellow : item.status === 'approved' ? colors.green : colors.red, fontSize: 11, fontWeight: '800' }}>{item.status.toUpperCase()}</Text>
                </View>
              </View>
              <Text style={styles.appReason}>{item.reason}</Text>
              {item.status === 'pending' && (
                <TouchableOpacity onPress={() => { setAppModal(item); setRoomNumber(''); setFloor(''); }} style={styles.reviewBtn}>
                  <Text style={{ color: colors.cyan, fontWeight: '700' }}>Review Application</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        />
      )}

      <Modal visible={!!appModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Approve Application</Text>
            <Text style={styles.modalSub}>{appModal?.student?.name} — {appModal?.student?.department}</Text>
            <Text style={styles.inputLabel}>Room Number</Text>
            <TextInput style={styles.inputField} value={roomNumber} onChangeText={setRoomNumber} placeholder="e.g. 204" placeholderTextColor={colors.text3} keyboardType="number-pad" />
            <Text style={styles.inputLabel}>Floor</Text>
            <TextInput style={styles.inputField} value={floor} onChangeText={setFloor} placeholder="e.g. 2" placeholderTextColor={colors.text3} keyboardType="number-pad" />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => rejectApp(appModal._id)} disabled={processing} style={styles.rejectBtn}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => approveApp(appModal._id)} disabled={processing} style={styles.approveBtn}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>{processing ? '...' : 'Approve'}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => setAppModal(null)} style={{ marginTop: 10, alignItems: 'center' }}>
              <Text style={{ color: colors.text3 }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  tabRow: { flexDirection: 'row', padding: 12, gap: 8, backgroundColor: colors.bg2, borderBottomWidth: 1, borderColor: colors.border },
  tab: { flex: 1, padding: 10, borderRadius: 10, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  tabActive: { backgroundColor: colors.cyanLight, borderColor: colors.cyan },
  tabText: { color: colors.text3, fontWeight: '700', fontSize: 13 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 14 },
  searchInput: { flex: 1, color: colors.text, paddingVertical: 12, paddingHorizontal: 10 },
  studentCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  sAvatar: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.cyanLight, justifyContent: 'center', alignItems: 'center' },
  sName: { color: colors.text, fontWeight: '700', fontSize: 15 },
  sRoll: { color: colors.text3, fontSize: 12, marginTop: 2 },
  sRoom: { color: colors.cyan, fontSize: 12, fontWeight: '600', marginTop: 2 },
  activeBadge: { backgroundColor: colors.greenLight, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: colors.green },
  activeBadgeText: { color: colors.green, fontSize: 11, fontWeight: '700' },
  appCard: { backgroundColor: colors.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  appHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  statusBadge: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  appReason: { color: colors.text2, fontSize: 13, marginBottom: 10, lineHeight: 20 },
  reviewBtn: { backgroundColor: colors.cyanLight, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: colors.cyan, alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.bg2, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginBottom: 4 },
  modalSub: { color: colors.text3, fontSize: 14, marginBottom: 20 },
  inputLabel: { color: colors.text2, fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 12 },
  inputField: { backgroundColor: colors.glass, borderRadius: 12, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 14, fontSize: 15 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  approveBtn: { flex: 1, backgroundColor: colors.green, borderRadius: 12, padding: 14, alignItems: 'center' },
  rejectBtn: { flex: 1, backgroundColor: colors.red, borderRadius: 12, padding: 14, alignItems: 'center' },
});
