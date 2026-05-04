import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';

export default function StudentSummary({ navigation }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [autoSummary, setAutoSummary] = useState(null);
  const [autoLoading, setAutoLoading] = useState(true);

  useEffect(() => {
    loadAutoSummary();
  }, []);

  const loadAutoSummary = async () => {
    setAutoLoading(true);
    try {
      const res = await api.get('/summary/login-brief');
      setAutoSummary(res.data);
    } catch (e) {} finally { setAutoLoading(false); }
  };

  const analyzeSummary = async () => {
    setLoading(true);
    try {
      const res = await api.post('/summary/analyze');
      setSummary(res.data);
    } catch (e) {} finally { setLoading(false); }
  };

  const sections = summary?.sections || [];
  const aiText = summary?.summary;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="AI Summary" subtitle="Your academic analysis" showBack={navigation.canGoBack()} />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        {/* Auto alerts */}
        {autoLoading ? (
          <View style={styles.autoBox}><ActivityIndicator color={colors.purple} /></View>
        ) : autoSummary?.alerts?.length > 0 ? (
          <View style={styles.alertsBox}>
            <Text style={styles.alertsTitle}>⚠️ Attention Required</Text>
            {autoSummary.alerts.map((a, i) => (
              <View key={i} style={[styles.alertItem, { backgroundColor: a.severity === 'high' ? colors.redLight : colors.yellowLight, borderColor: a.severity === 'high' ? colors.red : colors.yellow }]}>
                <Ionicons name={a.severity === 'high' ? 'warning' : 'information-circle'} size={16} color={a.severity === 'high' ? colors.red : colors.yellow} />
                <Text style={[styles.alertText, { color: a.severity === 'high' ? colors.red : colors.yellow }]}>{a.message}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={[styles.alertsBox, { backgroundColor: colors.greenLight, borderColor: colors.green }]}>
            <Text style={{ color: colors.green, fontWeight: '700' }}>✅ All good! No urgent issues detected.</Text>
          </View>
        )}

        {/* Analyze button */}
        <TouchableOpacity onPress={analyzeSummary} disabled={loading} style={styles.analyzeBtn}>
          <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.analyzeBtnGrad}>
            {loading ? <ActivityIndicator color="#fff" /> : (
              <>
                <Ionicons name="sparkles" size={20} color="#fff" />
                <Text style={styles.analyzeBtnText}>Analyze My Performance</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {aiText && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="sparkles-outline" size={20} color={colors.purple} />
              <Text style={styles.sectionTitle}>AI Report</Text>
            </View>
            <Text style={styles.sectionBody}>{aiText}</Text>
          </View>
        )}

        {/* Summary sections */}
        {sections.map((section, i) => (
          <View key={i} style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name={section.icon || 'document-text-outline'} size={20} color={section.color || colors.purple} />
              <Text style={styles.sectionTitle}>{section.title}</Text>
            </View>
            <Text style={styles.sectionBody}>{section.content}</Text>
            {section.items?.map((item, j) => (
              <View key={j} style={styles.sectionItem}>
                <View style={[styles.itemDot, { backgroundColor: section.color || colors.purple }]} />
                <Text style={styles.itemText}>{item}</Text>
              </View>
            ))}
          </View>
        ))}

        {summary && (
          <View style={styles.overallCard}>
            <LinearGradient colors={[colors.purple + '20', colors.cyan + '10']} style={styles.overallGrad}>
              <Text style={styles.overallTitle}>Overall Assessment</Text>
              <Text style={styles.overallScore}>{summary.score || '—'}</Text>
              <Text style={styles.overallText}>{summary.overall}</Text>
            </LinearGradient>
          </View>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  autoBox: { backgroundColor: colors.card, borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 16 },
  alertsBox: { backgroundColor: colors.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 16 },
  alertsTitle: { color: colors.yellow, fontWeight: '800', fontSize: 15, marginBottom: 12 },
  alertItem: { flexDirection: 'row', alignItems: 'flex-start', borderRadius: 10, padding: 10, borderWidth: 1, marginBottom: 8, gap: 8 },
  alertText: { flex: 1, fontSize: 13, fontWeight: '600' },
  analyzeBtn: { borderRadius: 16, overflow: 'hidden', marginBottom: 20 },
  analyzeBtnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, gap: 10 },
  analyzeBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  sectionCard: { backgroundColor: colors.card, borderRadius: 16, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: colors.border },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 },
  sectionTitle: { color: colors.text, fontWeight: '800', fontSize: 16 },
  sectionBody: { color: colors.text2, fontSize: 14, lineHeight: 22, marginBottom: 10 },
  sectionItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6, gap: 10 },
  itemDot: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
  itemText: { color: colors.text2, fontSize: 14, flex: 1 },
  overallCard: { borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  overallGrad: { padding: 24, alignItems: 'center' },
  overallTitle: { color: colors.text3, fontSize: 13, fontWeight: '600', marginBottom: 10 },
  overallScore: { color: colors.purple, fontSize: 48, fontWeight: '900', marginBottom: 10 },
  overallText: { color: colors.text2, fontSize: 14, textAlign: 'center', lineHeight: 22 },
});
