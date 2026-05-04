import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import GradientButton from '../../components/common/GradientButton';

export default function StudentHostel({ navigation }) {
  const [hostelData, setHostelData] = useState(null);
  const [application, setApplication] = useState(null);
  const [availableHostels, setAvailableHostels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyModal, setApplyModal] = useState(false);
  const [reason, setReason] = useState('');
  const [parentContact, setParentContact] = useState('');
  const [applying, setApplying] = useState(false);

  const load = async () => {
    try {
      const [hostelRes, appRes] = await Promise.allSettled([
        api.get('/hostel/available'),
        api.get('/hostel/my-application'),
      ]);
      if (hostelRes.status === 'fulfilled') setAvailableHostels(hostelRes.value.data || []);
      if (appRes.status === 'fulfilled') {
        const app = appRes.value.data;
        setApplication(app);
        if (app?.status === 'approved') {
          setHostelData({
            hostel: app.hostel,
            roomNumber: app.roomNumber,
            floor: app.floor,
            payments: [],
          });
        } else {
          setHostelData(null);
        }
      }
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const applyForHostel = async () => {
    if (!reason) { Toast.show({ type: 'error', text1: 'Enter reason for hostel' }); return; }
    const hostelId = availableHostels[0]?._id;
    if (!hostelId) { Toast.show({ type: 'error', text1: 'No hostel is available right now' }); return; }
    setApplying(true);
    try {
      await api.post('/hostel/apply', {
        hostelId,
        roomPreference: 'quad',
        emergencyContact: parentContact || 'Parent',
        emergencyPhone: parentContact,
        medicalInfo: reason,
      });
      Toast.show({ type: 'success', text1: 'Application submitted!' });
      setApplyModal(false);
      load();
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || 'Failed to apply' });
    } finally { setApplying(false); }
  };

  if (loading) return <Loader message="Loading hostel info..." />;

  const statusColors = { pending: colors.yellow, approved: colors.green, rejected: colors.red };
  const statusIcons = { pending: 'time-outline', approved: 'checkmark-circle', rejected: 'close-circle' };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Hostel" subtitle="Accommodation & Gate Passes" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        {/* Hostel assigned */}
        {hostelData?.hostel ? (
          <LinearGradient colors={[colors.purple + '20', colors.cyan + '10']} style={styles.hostelCard}>
            <View style={styles.hostelHeader}>
              <Ionicons name="bed" size={28} color={colors.purple} />
              <View style={{ marginLeft: 14 }}>
                <Text style={styles.hostelName}>{hostelData.hostel.name}</Text>
                <Text style={styles.hostelSub}>Room {hostelData.roomNumber} • Floor {hostelData.floor}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: colors.greenLight, borderColor: colors.green }]}>
                <Text style={[styles.statusText, { color: colors.green }]}>Active</Text>
              </View>
            </View>
            <View style={styles.hostelDetails}>
              {[
                { label: 'Warden', val: hostelData.hostel.warden?.name || 'N/A', icon: 'person-outline' },
                { label: 'Hostel Type', val: hostelData.hostel.type || 'General', icon: 'home-outline' },
                { label: 'Monthly Fee', val: `₹${hostelData.hostel.monthlyFee || 0}`, icon: 'cash-outline' },
              ].map(d => (
                <View key={d.label} style={styles.detailRow}>
                  <Ionicons name={d.icon} size={16} color={colors.text3} />
                  <Text style={styles.detailLabel}>{d.label}</Text>
                  <Text style={styles.detailVal}>{d.val}</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('StudentGatePass')} style={styles.gatePassBtn}>
              <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.gatePassGrad}>
                <Ionicons name="exit-outline" size={20} color="#fff" />
                <Text style={styles.gatePassText}>Request Gate Pass</Text>
              </LinearGradient>
            </TouchableOpacity>
          </LinearGradient>
        ) : application ? (
          /* Application status */
          <View style={styles.appCard}>
            <View style={styles.appHeader}>
              <Ionicons name={statusIcons[application.status]} size={36} color={statusColors[application.status]} />
              <View style={{ marginLeft: 14 }}>
                <Text style={styles.appTitle}>Application {application.status.charAt(0).toUpperCase() + application.status.slice(1)}</Text>
                <Text style={styles.appSub}>Submitted on {new Date(application.createdAt).toLocaleDateString()}</Text>
              </View>
            </View>
            {application.status === 'pending' && (
              <View style={[styles.infoBox, { backgroundColor: colors.yellowLight, borderColor: colors.yellow }]}>
                <Text style={{ color: colors.yellow, fontSize: 13 }}>⏳ Your application is under review by the warden. You will receive an email once processed.</Text>
              </View>
            )}
            {application.status === 'rejected' && (
              <View style={[styles.infoBox, { backgroundColor: colors.redLight, borderColor: colors.red }]}>
                <Text style={{ color: colors.red, fontSize: 13 }}>❌ {application.rejectionReason || 'Application was rejected. Contact admin for details.'}</Text>
              </View>
            )}
          </View>
        ) : (
          /* No application */
          <View style={styles.noHostelCard}>
            <Ionicons name="bed-outline" size={60} color={colors.text3} />
            <Text style={styles.noHostelTitle}>No Hostel Assigned</Text>
            <Text style={styles.noHostelSub}>Apply for hostel accommodation below</Text>
            <GradientButton title="Apply for Hostel" onPress={() => setApplyModal(true)} style={{ marginTop: 20 }} />
          </View>
        )}

        {/* Fee payments section */}
        {hostelData?.payments?.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Recent Payments</Text>
            {hostelData.payments.map((p, i) => (
              <View key={i} style={styles.paymentCard}>
                <Ionicons name="receipt-outline" size={20} color={colors.green} />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text style={styles.paymentMonth}>{p.month} {p.year}</Text>
                  <Text style={styles.paymentStatus}>{p.status}</Text>
                </View>
                <Text style={styles.paymentAmount}>₹{p.amount}</Text>
              </View>
            ))}
          </>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Apply Modal */}
      <Modal visible={applyModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Apply for Hostel</Text>
              <TouchableOpacity onPress={() => setApplyModal(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
            </View>
            <Text style={styles.inputLabel}>Reason for Hostel</Text>
            <TextInput style={styles.textArea} value={reason} onChangeText={setReason} placeholder="Why do you need hostel accommodation?" placeholderTextColor={colors.text3} multiline numberOfLines={4} />
            <Text style={styles.inputLabel}>Parent Contact Number</Text>
            <TextInput style={styles.inputField} value={parentContact} onChangeText={setParentContact} placeholder="+91 9999999999" placeholderTextColor={colors.text3} keyboardType="phone-pad" />
            <GradientButton title="Submit Application" onPress={applyForHostel} loading={applying} style={{ marginTop: 16 }} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  hostelCard: { borderRadius: 20, padding: 20, borderWidth: 1, borderColor: colors.border, marginBottom: 20 },
  hostelHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  hostelName: { color: colors.text, fontSize: 18, fontWeight: '800' },
  hostelSub: { color: colors.text3, fontSize: 13, marginTop: 2 },
  statusBadge: { marginLeft: 'auto', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  statusText: { fontSize: 12, fontWeight: '700' },
  hostelDetails: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 14, marginBottom: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  detailLabel: { color: colors.text3, fontSize: 13, marginLeft: 8, flex: 1 },
  detailVal: { color: colors.text, fontSize: 13, fontWeight: '600' },
  gatePassBtn: { borderRadius: 12, overflow: 'hidden' },
  gatePassGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, gap: 8 },
  gatePassText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  appCard: { backgroundColor: colors.card, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: colors.border, marginBottom: 20 },
  appHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  appTitle: { color: colors.text, fontWeight: '800', fontSize: 17 },
  appSub: { color: colors.text3, fontSize: 13, marginTop: 2 },
  infoBox: { borderRadius: 10, padding: 12, borderWidth: 1 },
  noHostelCard: { alignItems: 'center', backgroundColor: colors.card, borderRadius: 20, padding: 40, borderWidth: 1, borderColor: colors.border, marginBottom: 20 },
  noHostelTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 16 },
  noHostelSub: { color: colors.text3, fontSize: 14, marginTop: 8, textAlign: 'center' },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 14 },
  paymentCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  paymentMonth: { color: colors.text, fontWeight: '700' },
  paymentStatus: { color: colors.text3, fontSize: 12 },
  paymentAmount: { color: colors.green, fontWeight: '800', fontSize: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.bg2, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  inputLabel: { color: colors.text2, fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 12 },
  textArea: { backgroundColor: colors.glass, borderRadius: 12, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 14, minHeight: 100, textAlignVertical: 'top' },
  inputField: { backgroundColor: colors.glass, borderRadius: 12, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 14 },
});
