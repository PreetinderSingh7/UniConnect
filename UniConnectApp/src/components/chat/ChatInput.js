import React, { useState } from 'react';
import {
  View, TextInput, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '../../theme/colors';

export default function ChatInput({ onSend, disabled }) {
  const [text, setText]       = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      await onSend({ content: trimmed, type: 'text' });
      setText('');
    } catch { Alert.alert('Error', 'Failed to send message'); }
    finally { setSending(false); }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission denied', 'Gallery access is needed to share images');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.6,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      if (!asset.base64) { Alert.alert('Error','Could not read image'); return; }
      setSending(true);
      try {
        await onSend({
          content: '',
          type: 'image',
          imageData: asset.base64,
          imageType: asset.mimeType || 'image/jpeg',
        });
      } catch { Alert.alert('Error','Failed to send image'); }
      finally { setSending(false); }
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={pickImage} disabled={disabled || sending} style={styles.iconBtn}>
        <Ionicons name="image-outline" size={22} color={disabled ? colors.text3 : colors.cyan} />
      </TouchableOpacity>

      <TextInput
        style={styles.input}
        placeholder="Type a message..."
        placeholderTextColor={colors.text3}
        value={text}
        onChangeText={setText}
        multiline
        maxLength={1000}
        editable={!disabled}
        returnKeyType="default"
      />

      <TouchableOpacity
        onPress={handleSend}
        disabled={!text.trim() || sending || disabled}
        style={[styles.sendBtn, (!text.trim() || sending || disabled) && styles.sendBtnDisabled]}
      >
        {sending
          ? <ActivityIndicator size="small" color="#fff" />
          : <Ionicons name="send" size={18} color="#fff" />
        }
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container:       {
    flexDirection: 'row', alignItems: 'flex-end',
    backgroundColor: '#12123a',
    borderTopWidth: 1, borderTopColor: colors.border,
    paddingHorizontal: 12, paddingVertical: 10,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
  },
  iconBtn:         { padding: 8, marginRight: 4, marginBottom: 2 },
  input:           {
    flex: 1,
    backgroundColor: colors.glass,
    borderRadius: 22, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 14,
    paddingHorizontal: 16, paddingVertical: 10,
    maxHeight: 120, marginRight: 8,
  },
  sendBtn:         {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: colors.purple,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 2,
  },
  sendBtnDisabled: { backgroundColor: colors.text3 + '55' },
});