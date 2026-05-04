import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

export default function EmptyState({ icon, title, subtitle }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
      <Ionicons name={icon || 'file-tray-outline'} size={60} color={colors.text3} />
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 16, textAlign: 'center' }}>{title || 'Nothing here'}</Text>
      {subtitle && <Text style={{ color: colors.text3, fontSize: 14, marginTop: 8, textAlign: 'center' }}>{subtitle}</Text>}
    </View>
  );
}