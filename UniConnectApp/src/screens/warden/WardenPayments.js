import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';

export default function WardenPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  const load = async () => {
    try {
      const res = await api.get('/hostel/warden/payments');
      setPayments(res.data || []);
    } catch (e) {} finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Loader message="Loading payments..." />;

  const filtered = filter === 'all' ? payments : payments.filter(p => p.status === filter);
  const total = payments.reduce((s, p) => s + (p.amount || 0), 0);
  const paid = payments.filter(p => p.status === 'paid').reduce((s, p) => s + (p.amount || 0), 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Payments" subtitle="Fee collection overview" />
      
      {/* Summary */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { borderColor: colors.green }]}>
          <Text style={styles.summaryValue}>₹{paid.toLocaleString()}</Text>
          <Text style={styles.summaryLabel}>Collected</Text>
        </View>
        <View style={[styles.summaryCard, { borderColor: colors.yellow }]}>
          <Text style={[styles.summaryValue, { color: colors.yellow }]}>₹{(total - paid).toLocaleString()}</Text>
          <Text style={styles.summaryLabel}>Pending</Text>
        </View>
        <View style={[styles.summaryCard, { borderColor: colors.cyan }]}>
          <Text style={[styles.summaryValue, { color: colors.cyan }]}>{payments.length}</Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>
      </View>

      {/* Filter */}
      <View style={styles.filterRow}>
        {['all', 'paid', 'pending', 'overdue'].map(f => (
          <TouchableOpacity key={f} onPress={() => setFilter(f)} style={[styles.filterBtn, filter === f && styles.filterBtnActive]}>
            <Text style={[styles.filterText, filter === f && { color: colors.purple }]}>{f.charAt(0).toUpperCase() + f.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => i._id}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.purple} />}
        ListEmptyComponent={<EmptyState icon="card-outline" title="No payments" subtitle="No payment records found" />}
        renderItem={({ item }) => (
          <View style={styles.payCard}>
            <View style={styles.payTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.payName}>{item.student?.name}</Text>
                <Text style={styles.payRoom}>Room {item.student?.hostelDetails?.roomNumber} • {item.month} {item.year}</Text>
              </View>
              <Text style={[styles.payAmount, { color: item.status === 'paid' ? colors.green : colors.yellow }]}>₹{item.amount}</Text>
            </View>
            <View style={styles.payBottom}>
              <View style={[styles.statusBadge, { backgroundColor: item.status === 'paid' ? colors.greenLight : colors.yellowLight, borderColor: item.status === 'paid' ? colors.green : colors.yellow }]}>
                <Text style={[styles.statusText, { color: item.status === 'paid' ? colors.green : colors.yellow }]}>{item.status.toUpperCase()}</Text>
              </View>
              {item.paidAt && <Text style={styles.paidDate}>Paid: {new Date(item.paidAt).toLocaleDateString()}</Text>}
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  summaryRow: { flexDirection: 'row', padding: 16, gap: 10 },
  summaryCard: { flex: 1, backgroundColor: colors.card, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1 },
  summaryValue: { color: colors.green, fontSize: 18, fontWeight: '800' },
  summaryLabel: { color: colors.text3, fontSize: 11, marginTop: 4 },
  filterRow: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  filterBtn: { flex: 1, padding: 8, borderRadius: 10, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  filterBtnActive: { backgroundColor: colors.purpleLight, borderColor: colors.purple },
  filterText: { color: colors.text3, fontWeight: '700', fontSize: 11 },
  payCard: { backgroundColor: colors.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  payTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  payName: { color: colors.text, fontWeight: '700', fontSize: 15 },
  payRoom: { color: colors.text3, fontSize: 12, marginTop: 2 },
  payAmount: { fontSize: 18, fontWeight: '900' },
  payBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusBadge: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '800' },
  paidDate: { color: colors.text3, fontSize: 12 },
});
