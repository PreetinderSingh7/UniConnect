import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Modal, TextInput, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import GradientButton from '../../components/common/GradientButton';

export default function StudentGatePass() {
  const [gatePasses, setGatePasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ reason: '', destination: '', outDate: '', returnDate: '', outTime: '', returnTime: '' });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/gatepass/my');
      setGatePasses(res.data || []);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const submit = async () => {
    if (!form.reason || !form.destination || !form.outDate || !form.returnDate) {
      Toast.show({ type: 'error', text1: 'Fill all required fields' });
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/gatepass', form);
      Toast.show({ type: 'success', text1: 'Gate pass requested!' });
      setModal(false);
      setForm({ reason: '', destination: '', outDate: '', returnDate: '', outTime: '', returnTime: '' });
      load();
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || 'Failed' });
    } finally { setSubmitting(false); }
  };

  if (loading) return <Loader message="Loading gate passes..." />;

  const statusConfig = {
    pending: { color: colors.yellow, icon: 'time-outline', bg: colors.yellowLight },
    approved: { color: colors.green, icon: 'checkmark-circle', bg: colors.greenLight },
    rejected: { color: colors.red, icon: 'close-circle', bg: colors.redLight },
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Gate Passes" subtitle="Exit & Entry permissions" showBack right={
        <TouchableOpacity onPress={() => setModal(true)} style={styles.addBtn}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      } />

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {gatePasses.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="exit-outline" size={60} color={colors.text3} />
            <Text style={styles.emptyTitle}>No Gate Passes</Text>
            <Text style={styles.emptySub}>Request a gate pass to exit the hostel</Text>
            <GradientButton title="Request Gate Pass" onPress={() => setModal(true)} style={{ marginTop: 20 }} />
          </View>
        ) : (
          gatePasses.map(gp => {
            const cfg = statusConfig[gp.status] || statusConfig.pending;
            return (
              <View key={gp._id} style={styles.passCard}>
                <View style={styles.passTop}>
                  <Ionicons name={cfg.icon} size={22} color={cfg.color} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.passDestination}>{gp.destination}</Text>
                    <Text style={styles.passReason}>{gp.reason}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: cfg.bg, borderColor: cfg.color }]}>
                    <Text style={[styles.statusText, { color: cfg.color }]}>{gp.status.toUpperCase()}</Text>
                  </View>
                </View>
                <View style={styles.passDates}>
                  <View style={styles.dateItem}>
                    <Text style={styles.dateLabel}>Out</Text>
                    <Text style={styles.dateVal}>{new Date(gp.outDate).toLocaleDateString()} {gp.outTime && `• ${gp.outTime}`}</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={16} color={colors.text3} />
                  <View style={styles.dateItem}>
                    <Text style={styles.dateLabel}>Return</Text>
                    <Text style={styles.dateVal}>{new Date(gp.returnDate).toLocaleDateString()} {gp.returnTime && `• ${gp.returnTime}`}</Text>
                  </View>
                </View>
                {gp.status === 'approved' && gp.approvedBy && (
                  <View style={[styles.approvedBanner, { backgroundColor: colors.greenLight }]}>
                    <Text style={{ color: colors.green, fontSize: 12 }}>✅ Approved by {gp.approvedBy?.name}</Text>
                  </View>
                )}
                {gp.status === 'rejected' && gp.rejectionReason && (
                  <View style={[styles.approvedBanner, { backgroundColor: colors.redLight }]}>
                    <Text style={{ color: colors.red, fontSize: 12 }}>❌ {gp.rejectionReason}</Text>
                  </View>
                )}
              </View>
            );
          })
        )}
        <View style={{ height: 24 }} />
      </ScrollView>

      <Modal visible={modal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request Gate Pass</Text>
              <TouchableOpacity onPress={() => setModal(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {[
                { key: 'reason', label: 'Reason *', placeholder: 'Purpose of going out', multi: true },
                { key: 'destination', label: 'Destination *', placeholder: 'Where are you going?' },
                { key: 'outDate', label: 'Out Date * (YYYY-MM-DD)', placeholder: '2024-01-15' },
                { key: 'outTime', label: 'Out Time', placeholder: '10:00 AM' },
                { key: 'returnDate', label: 'Return Date * (YYYY-MM-DD)', placeholder: '2024-01-15' },
                { key: 'returnTime', label: 'Return Time', placeholder: '06:00 PM' },
              ].map(f => (
                <View key={f.key} style={{ marginBottom: 14 }}>
                  <Text style={styles.fieldLabel}>{f.label}</Text>
                  <TextInput
                    style={[styles.field, f.multi && { minHeight: 80, textAlignVertical: 'top' }]}
                    value={form[f.key]}
                    onChangeText={v => setForm(p => ({ ...p, [f.key]: v }))}
                    placeholder={f.placeholder}
                    placeholderTextColor={colors.text3}
                    multiline={f.multi}
                  />
                </View>
              ))}
              <GradientButton title="Submit Request" onPress={submit} loading={submitting} />
              <View style={{ height: 20 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  addBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.purple, justifyContent: 'center', alignItems: 'center' },
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 16 },
  emptySub: { color: colors.text3, fontSize: 14, marginTop: 8, textAlign: 'center' },
  passCard: { backgroundColor: colors.card, borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: colors.border },
  passTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  passDestination: { color: colors.text, fontWeight: '700', fontSize: 15 },
  passReason: { color: colors.text3, fontSize: 13, marginTop: 2 },
  statusBadge: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '800' },
  passDates: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.glass, borderRadius: 10, padding: 12 },
  dateItem: {},
  dateLabel: { color: colors.text3, fontSize: 11, marginBottom: 3 },
  dateVal: { color: colors.text, fontSize: 13, fontWeight: '600' },
  approvedBanner: { marginTop: 12, padding: 10, borderRadius: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.bg2, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  fieldLabel: { color: colors.text2, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  field: { backgroundColor: colors.glass, borderRadius: 12, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 14, fontSize: 15 },
});
