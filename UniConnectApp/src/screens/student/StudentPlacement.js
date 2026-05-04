import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Linking, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';

export default function StudentPlacement() {
  const { user } = useAuth();
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/placement');
      setPlacements(res.data.placements || []);
    } catch (e) {} finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  if (user?.year < 3) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Header title="Placements" />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
          <Ionicons name="lock-closed" size={60} color={colors.text3} />
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 16, textAlign: 'center' }}>Placements Locked</Text>
          <Text style={{ color: colors.text3, fontSize: 14, marginTop: 8, textAlign: 'center' }}>Placement opportunities are available for Year 3 and Year 4 students only.</Text>
          <View style={{ backgroundColor: colors.purpleLight, borderRadius: 12, padding: 16, marginTop: 20, borderWidth: 1, borderColor: colors.purple }}>
            <Text style={{ color: colors.purple, textAlign: 'center', fontWeight: '700' }}>You're in Year {user.year}. Unlock in Year 3!</Text>
          </View>
        </View>
      </View>
    );
  }

  if (loading) return <Loader message="Loading placements..." />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Placements" subtitle={`${placements.length} opportunities available`} />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.purple} />}>
        {placements.length === 0 ? <EmptyState icon="briefcase-outline" title="No placements yet" subtitle="Check back soon for opportunities" /> :
          placements.map(p => (
            <View key={p._id} style={styles.card}>
              <LinearGradient colors={[colors.purple + '15', colors.cyan + '08']} style={styles.cardGrad}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.companyName}>{p.company}</Text>
                    <Text style={styles.jobTitle}>{p.title}</Text>
                  </View>
                  <View style={[styles.typeBadge, { backgroundColor: p.type === 'fulltime' ? colors.greenLight : colors.cyanLight, borderColor: p.type === 'fulltime' ? colors.green : colors.cyan }]}>
                    <Text style={[styles.typeText, { color: p.type === 'fulltime' ? colors.green : colors.cyan }]}>{p.type}</Text>
                  </View>
                </View>
                <View style={styles.details}>
                  {p.package && <View style={styles.detailItem}><Ionicons name="cash-outline" size={15} color={colors.green} /><Text style={styles.detailText}>{p.package} LPA</Text></View>}
                  {p.location && <View style={styles.detailItem}><Ionicons name="location-outline" size={15} color={colors.cyan} /><Text style={styles.detailText}>{p.location}</Text></View>}
                  {p.deadline && <View style={styles.detailItem}><Ionicons name="time-outline" size={15} color={colors.yellow} /><Text style={styles.detailText}>Deadline: {new Date(p.deadline).toLocaleDateString()}</Text></View>}
                </View>
                {p.description && <Text style={styles.desc} numberOfLines={2}>{p.description}</Text>}
                {p.applyLink && (
                  <TouchableOpacity onPress={() => Linking.openURL(p.applyLink)} style={styles.applyBtn}>
                    <Text style={styles.applyText}>Apply Now</Text>
                    <Ionicons name="arrow-forward" size={16} color={colors.purple} />
                  </TouchableOpacity>
                )}
              </LinearGradient>
            </View>
          ))}
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  card: { borderRadius: 16, marginBottom: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  cardGrad: { padding: 18 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  companyName: { color: colors.purple, fontWeight: '800', fontSize: 16, marginBottom: 4 },
  jobTitle: { color: colors.text, fontWeight: '700', fontSize: 15 },
  typeBadge: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  typeText: { fontSize: 12, fontWeight: '700' },
  details: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12 },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  detailText: { color: colors.text2, fontSize: 13 },
  desc: { color: colors.text3, fontSize: 13, lineHeight: 20, marginBottom: 14 },
  applyBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purpleLight, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: colors.purple, gap: 6 },
  applyText: { color: colors.purple, fontWeight: '700', fontSize: 14 },
});