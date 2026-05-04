import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';

export default function WardenDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [statsRes, hostelRes, gpRes] = await Promise.all([
        api.get('/hostel/warden/stats'),
        api.get('/hostel/warden/hostel'),
        api.get('/gatepass?status=pending'),
      ]);
      setData({
        hostel: hostelRes.data || statsRes.data?.hostel,
        stats: {
          totalStudents: statsRes.data?.totalStudents || 0,
          pendingApplications: statsRes.data?.pendingApplications || 0,
          pendingGatePasses: statsRes.data?.pendingGatePasses || 0,
          occupancy: statsRes.data?.hostel?.totalCapacity
            ? Math.round(((statsRes.data?.totalStudents || 0) / statsRes.data.hostel.totalCapacity) * 100)
            : 0,
        },
        recentGatePasses: gpRes.data || [],
      });
    } catch (e) {} finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Loader message="Loading dashboard..." />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={`${user?.name?.split(' ')[0]}'s Hostel`} subtitle={data?.hostel?.name || 'Warden Dashboard'} showLogout />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.cyan} />}>
        <View style={styles.statsRow}>
          <StatCard label="Total Students" value={data?.stats?.totalStudents || 0} icon="people-outline" color={colors.cyan} />
          <StatCard label="Pending Apps" value={data?.stats?.pendingApplications || 0} icon="time-outline" color={colors.yellow} />
        </View>
        <View style={styles.statsRow}>
          <StatCard label="Gate Passes" value={data?.stats?.pendingGatePasses || 0} icon="exit-outline" color={colors.purple} />
          <StatCard label="Occupancy" value={`${data?.stats?.occupancy || 0}%`} icon="home-outline" color={colors.green} />
        </View>

        {/* Hostel Info */}
        {data?.hostel && (
          <LinearGradient colors={[colors.cyan + '15', colors.purple + '10']} style={styles.hostelCard}>
            <Text style={styles.hostelName}>{data.hostel.name}</Text>
            <View style={styles.hostelDetails}>
              <View style={styles.detailRow}><Ionicons name="people-outline" size={16} color={colors.text3} /><Text style={styles.detailText}>Capacity: {data.hostel.capacity} rooms</Text></View>
              <View style={styles.detailRow}><Ionicons name="home-outline" size={16} color={colors.text3} /><Text style={styles.detailText}>Type: {data.hostel.type}</Text></View>
              <View style={styles.detailRow}><Ionicons name="cash-outline" size={16} color={colors.text3} /><Text style={styles.detailText}>Monthly Fee: ₹{data.hostel.monthlyFee}</Text></View>
            </View>
          </LinearGradient>
        )}

        {/* Recent gate passes */}
        {data?.recentGatePasses?.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Pending Gate Passes</Text>
            {data.recentGatePasses.map(gp => (
              <View key={gp._id} style={styles.gpCard}>
                <Ionicons name="exit-outline" size={20} color={colors.yellow} />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text style={styles.gpName}>{gp.student?.name}</Text>
                  <Text style={styles.gpDest}>{gp.destination}</Text>
                </View>
                <View style={styles.pendingBadge}><Text style={styles.pendingText}>PENDING</Text></View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  statsRow: { flexDirection: 'row', marginBottom: 4 },
  hostelCard: { borderRadius: 16, padding: 20, marginTop: 16, borderWidth: 1, borderColor: colors.border },
  hostelName: { color: colors.text, fontWeight: '800', fontSize: 20, marginBottom: 14 },
  hostelDetails: {},
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 10 },
  detailText: { color: colors.text2, fontSize: 14 },
  sectionTitle: { color: colors.text, fontWeight: '800', fontSize: 18, marginTop: 20, marginBottom: 14 },
  gpCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  gpName: { color: colors.text, fontWeight: '700', fontSize: 14 },
  gpDest: { color: colors.text3, fontSize: 12 },
  pendingBadge: { backgroundColor: colors.yellowLight, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: colors.yellow },
  pendingText: { color: colors.yellow, fontSize: 10, fontWeight: '800' },
});
