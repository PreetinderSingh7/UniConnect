import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

export default function StatCard({ label, value, icon, color, bg }) {
  return (
    <View style={[styles.card, { borderColor: color + '30' }]}>
      <View style={[styles.iconBox, { backgroundColor: bg || color + '20' }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, backgroundColor: colors.card, borderRadius: 16, padding: 16, borderWidth: 1, alignItems: 'center', margin: 4 },
  iconBox: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  value: { color: colors.text, fontSize: 22, fontWeight: '800', marginBottom: 4 },
  label: { color: colors.text3, fontSize: 11, fontWeight: '600', textAlign: 'center' },
});