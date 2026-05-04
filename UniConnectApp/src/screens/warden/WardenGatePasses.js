import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Modal, TextInput, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import GradientButton from '../../components/common/GradientButton';

export default function WardenGatePasses() {
  const [gatePasses, setGatePasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('pending');
  const [actionModal, setActionModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const load = async () => {
    try {
      const q = filter === 'all' ? '' : `?status=${filter}`;
      const res = await api.get(`/gatepass${q}`);
      setGatePasses(res.data || []);
    } catch (e) {} finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, [filter]);

  const approve = async (id) => {
    setProcessing(true);
    try {
      await api.put(`/gatepass/${id}/approve`);
      Toast.show({ type: 'success', text1: 'Gate pass approved! Student notified.' });
      setActionModal(null);
      load();
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Failed to approve' });
    } finally { setProcessing(false); }
  };

  const reject = async (id) => {
    if (!rejectReason) { Toast.show({ type: 'error', text1: 'Enter rejection reason' }); return; }
    setProcessing(true);
    try {
      await api.put(`/gatepass/${id}/reject`, { rejectionReason: rejectReason });
      Toast.show({ type: 'success', text1: 'Gate pass rejected. Student notified.' });
      setActionModal(null);
      setRejectReason('');
      load();
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Failed to reject' });
    } finally { setProcessing(false); }
  };

  if (loading) return <Loader message="Loading gate passes..." />;

  const statusColors = { pending: colors.yellow, approved: colors.green, rejected: colors.red };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Gate Passes" subtitle="Approve or reject requests" />
      
      <View style={styles.filterRow}>
        {['pending', 'approved', 'rejected', 'all'].map(f => (
          <TouchableOpacity key={f} onPress={() => setFilter(f)} style={[styles.filterBtn, filter === f && styles.filterBtnActive]}>
            <Text style={[styles.filterText, filter === f && { color: colors.cyan }]}>{f.charAt(0).toUpperCase() + f.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={gatePasses}
        keyExtractor={i => i._id}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.cyan} />}
        ListEmptyComponent={<EmptyState icon="exit-outline" title="No gate passes" subtitle={`No ${filter} gate passes`} />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.studentName}>{item.student?.name}</Text>
                <Text style={styles.room}>Room {item.student?.roomNumber || 'N/A'} • {item.student?.rollNumber}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: statusColors[item.status] + '20', borderColor: statusColors[item.status] }]}>
                <Text style={[styles.statusText, { color: statusColors[item.status] }]}>{item.status.toUpperCase()}</Text>
              </View>
            </View>
            <View style={styles.details}>
              <Text style={styles.detailText}>📍 {item.destination}</Text>
              <Text style={styles.detailText}>📝 {item.reason}</Text>
              <Text style={styles.detailText}>📅 Out: {new Date(item.outDate).toLocaleDateString()} {item.outTime}</Text>
              <Text style={styles.detailText}>🔙 Return: {new Date(item.returnDate).toLocaleDateString()} {item.returnTime}</Text>
            </View>
            {item.status === 'pending' && (
              <View style={styles.actionRow}>
                <TouchableOpacity onPress={() => approve(item._id)} style={styles.approveBtn} disabled={processing}>
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text style={styles.actionText}>Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setActionModal(item)} style={styles.rejectBtn}>
                  <Ionicons name="close" size={18} color="#fff" />
                  <Text style={styles.actionText}>Reject</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      />

      <Modal visible={!!actionModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Reject Gate Pass</Text>
            <Text style={styles.modalSub}>Rejecting pass for <Text style={{ color: colors.purple }}>{actionModal?.student?.name}</Text></Text>
            <TextInput style={styles.reasonInput} value={rejectReason} onChangeText={setRejectReason} placeholder="Reason for rejection..." placeholderTextColor={colors.text3} multiline numberOfLines={3} />
            <GradientButton title="Confirm Reject" onPress={() => reject(actionModal._id)} loading={processing} colors={[colors.red, '#dc2626']} style={{ marginTop: 14 }} />
            <TouchableOpacity onPress={() => { setActionModal(null); setRejectReason(''); }} style={{ marginTop: 12, alignItems: 'center' }}>
              <Text style={{ color: colors.text3, fontWeight: '600' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 8, backgroundColor: colors.bg2, borderBottomWidth: 1, borderColor: colors.border },
  filterBtn: { flex: 1, padding: 8, borderRadius: 10, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  filterBtnActive: { backgroundColor: colors.cyanLight, borderColor: colors.cyan },
  filterText: { color: colors.text3, fontWeight: '700', fontSize: 12 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  studentName: { color: colors.text, fontWeight: '700', fontSize: 16 },
  room: { color: colors.text3, fontSize: 12, marginTop: 2 },
  statusBadge: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '800' },
  details: { backgroundColor: colors.glass, borderRadius: 10, padding: 12, marginBottom: 12, gap: 6 },
  detailText: { color: colors.text2, fontSize: 13 },
  actionRow: { flexDirection: 'row', gap: 10 },
  approveBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green, borderRadius: 12, padding: 12, gap: 6 },
  rejectBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.red, borderRadius: 12, padding: 12, gap: 6 },
  actionText: { color: '#fff', fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.bg2, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginBottom: 8 },
  modalSub: { color: colors.text3, fontSize: 14, marginBottom: 16 },
  reasonInput: { backgroundColor: colors.glass, borderRadius: 12, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 14, minHeight: 80, textAlignVertical: 'top' },
});
