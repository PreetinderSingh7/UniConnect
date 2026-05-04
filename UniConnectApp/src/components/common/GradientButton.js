import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../theme/colors';

export default function GradientButton({ title, onPress, loading, style, textStyle, colors: btnColors, disabled }) {
  return (
    <TouchableOpacity onPress={onPress} disabled={loading || disabled} style={[styles.wrapper, style]} activeOpacity={0.85}>
      <LinearGradient colors={btnColors || [colors.gradStart, colors.gradEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradient}>
        {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={[styles.text, textStyle]}>{title}</Text>}
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: { borderRadius: 14, overflow: 'hidden' },
  gradient: { paddingVertical: 15, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
  text: { color: '#fff', fontWeight: '700', fontSize: 16, letterSpacing: 0.3 },
});