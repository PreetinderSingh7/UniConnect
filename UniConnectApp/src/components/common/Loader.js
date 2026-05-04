import React from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { colors } from '../../theme/colors';

export default function Loader({ message }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={colors.purple} />
      {message && <Text style={{ color: colors.text3, marginTop: 12, fontSize: 14 }}>{message}</Text>}
    </View>
  );
}