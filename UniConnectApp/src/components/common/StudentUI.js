import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../../theme/colors';

export function Screen({ title, eyebrow, subtitle, children, back, right }) {
  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        {back ? (
          <TouchableOpacity onPress={back} style={styles.backButton}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>
        ) : null}
        <View style={{ flex: 1 }}>
          {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
          <Text style={styles.title}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function StatCard({ icon, label, value, tone = 'purple' }) {
  const toneColor = colors[tone] || colors.purple;
  return (
    <Card style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: `${toneColor}22` }]}>
        <Ionicons name={icon} size={21} color={toneColor} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
  );
}

export function Badge({ children, tone = 'purple' }) {
  const toneColor = colors[tone] || colors.purple;
  return (
    <View style={[styles.badge, { backgroundColor: `${toneColor}22`, borderColor: `${toneColor}55` }]}>
      <Text style={[styles.badgeText, { color: toneColor }]}>{children}</Text>
    </View>
  );
}

export function EmptyState({ icon = 'sparkles-outline', title, text }) {
  return (
    <Card style={styles.empty}>
      <Ionicons name={icon} size={40} color={colors.text3} />
      <Text style={styles.emptyTitle}>{title}</Text>
      {!!text && <Text style={styles.emptyText}>{text}</Text>}
    </Card>
  );
}

export function LoadingState({ label = 'Loading...' }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.cyan} />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  );
}

export function AttendanceRing({ pct = 0, size = 132 }) {
  const radius = (size - 14) / 2;
  const circle = 2 * Math.PI * radius;
  const percent = Math.max(0, Math.min(100, Number(pct) || 0));
  const stroke = percent >= 75 ? colors.green : percent >= 60 ? colors.yellow : colors.red;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.07)" strokeWidth={10} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={stroke}
          strokeWidth={10}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circle} ${circle}`}
          strokeDashoffset={circle - (percent / 100) * circle}
        />
      </Svg>
      <Text style={[styles.ringPct, { color: stroke }]}>{Math.round(percent)}%</Text>
      <Text style={styles.ringLabel}>Attendance</Text>
    </View>
  );
}

export function ProgressBar({ pct = 0 }) {
  const percent = Math.max(0, Math.min(100, Number(pct) || 0));
  const fill = percent >= 75 ? colors.green : percent >= 60 ? colors.yellow : colors.red;
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${percent}%`, backgroundColor: fill }]} />
    </View>
  );
}

export function formatDate(value) {
  if (!value) return 'No date';
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingTop: 54, paddingBottom: 16, backgroundColor: colors.bg },
  backButton: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { color: colors.cyan, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1.4, marginBottom: 4 },
  title: { color: colors.text, fontSize: 26, fontWeight: '900' },
  subtitle: { color: colors.text3, fontSize: 13, lineHeight: 19, marginTop: 3 },
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16 },
  statCard: { flex: 1, minWidth: '46%' },
  statIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  statValue: { color: colors.text, fontSize: 24, fontWeight: '900' },
  statLabel: { color: colors.text3, fontSize: 12, marginTop: 2 },
  badge: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  empty: { alignItems: 'center', padding: 28 },
  emptyTitle: { color: colors.text2, fontSize: 17, fontWeight: '800', marginTop: 12 },
  emptyText: { color: colors.text3, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: colors.text3 },
  ringPct: { fontSize: 27, fontWeight: '900' },
  ringLabel: { color: colors.text3, fontSize: 11, fontWeight: '700' },
  progressTrack: { height: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
});
