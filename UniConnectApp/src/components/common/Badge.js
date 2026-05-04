import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';

export default function Badge({ children, label, title }) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{children || label || title || 'Badge'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 12,
  },
  text: {
    color: colors.text,
  },
});
