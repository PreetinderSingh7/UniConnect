import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import GradientButton from '../../components/common/GradientButton';

export default function StudentProfile() {
  const { user, fetchMe, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', bio: user?.bio || '' });
  const [avatar, setAvatar] = useState(user?.avatar || null);
  const [saving, setSaving] = useState(false);

  const pickAvatar = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, base64: true, quality: 0.5 });
    if (!r.canceled) setAvatar(r.assets[0].base64);
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.put('/profile', { ...form, avatar });
      await fetchMe();
      setEditing(false);
      Toast.show({ type: 'success', text1: 'Profile updated!' });
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Failed to update profile' });
    } finally { setSaving(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Profile" subtitle="Manage your account" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.avatarSection}>
          <TouchableOpacity onPress={pickAvatar} style={styles.avatarWrap}>
            {avatar ? (
              <Image source={{ uri: `data:image/jpeg;base64,${avatar}` }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, { backgroundColor: colors.purpleLight, justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ color: colors.purple, fontSize: 36, fontWeight: '900' }}>{user?.name?.[0]}</Text>
              </View>
            )}
            <View style={styles.cameraIcon}><Ionicons name="camera" size={16} color="#fff" /></View>
          </TouchableOpacity>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userRole}>{user?.role} • {user?.universityCode}</Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Email</Text><Text style={styles.infoVal}>{user?.email}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Roll No.</Text><Text style={styles.infoVal}>{user?.rollNumber || '—'}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Year</Text><Text style={styles.infoVal}>Year {user?.year}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Section</Text><Text style={styles.infoVal}>Section {user?.section}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Department</Text><Text style={styles.infoVal}>{user?.department || '—'}</Text></View>
        </View>

        {editing ? (
          <View style={styles.editCard}>
            {[{ key: 'name', label: 'Full Name', ph: 'John Doe' }, { key: 'phone', label: 'Phone', ph: '+91 9999...', kb: 'phone-pad' }, { key: 'bio', label: 'Bio', ph: 'Tell us about yourself...', multi: true }].map(f => (
              <View key={f.key} style={{ marginBottom: 14 }}>
                <Text style={styles.editLabel}>{f.label}</Text>
                <TextInput style={[styles.editInput, f.multi && { minHeight: 80, textAlignVertical: 'top' }]} value={form[f.key]} onChangeText={v => setForm(p => ({ ...p, [f.key]: v }))} placeholder={f.ph} placeholderTextColor={colors.text3} keyboardType={f.kb || 'default'} multiline={f.multi} />
              </View>
            ))}
            <GradientButton title="Save Changes" onPress={save} loading={saving} />
            <TouchableOpacity onPress={() => setEditing(false)} style={styles.cancelBtn}><Text style={{ color: colors.text3, textAlign: 'center', fontWeight: '600' }}>Cancel</Text></TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setEditing(true)} style={styles.editBtn}>
            <Ionicons name="pencil-outline" size={18} color={colors.purple} />
            <Text style={styles.editBtnText}>Edit Profile</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={20} color={colors.red} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  avatarSection: { alignItems: 'center', paddingVertical: 24 },
  avatarWrap: { position: 'relative', marginBottom: 14 },
  avatar: { width: 90, height: 90, borderRadius: 28 },
  cameraIcon: { position: 'absolute', bottom: -4, right: -4, width: 28, height: 28, borderRadius: 8, backgroundColor: colors.purple, justifyContent: 'center', alignItems: 'center' },
  userName: { color: colors.text, fontSize: 22, fontWeight: '800', marginBottom: 4 },
  userRole: { color: colors.text3, fontSize: 14 },
  infoCard: { backgroundColor: colors.card, borderRadius: 16, padding: 4, borderWidth: 1, borderColor: colors.border, marginBottom: 16 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderColor: colors.border },
  infoLabel: { color: colors.text3, fontSize: 14 },
  infoVal: { color: colors.text, fontSize: 14, fontWeight: '600' },
  editCard: { backgroundColor: colors.card, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border, marginBottom: 16 },
  editLabel: { color: colors.text2, fontSize: 13, fontWeight: '600', marginBottom: 8 },
  editInput: { backgroundColor: colors.glass, borderRadius: 12, borderWidth: 1, borderColor: colors.border, color: colors.text, padding: 14, fontSize: 15 },
  editBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purpleLight, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.purple, marginBottom: 12, gap: 8 },
  editBtnText: { color: colors.purple, fontWeight: '700', fontSize: 16 },
  cancelBtn: { marginTop: 10, padding: 10 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.redLight, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.red, gap: 8 },
  logoutText: { color: colors.red, fontWeight: '700', fontSize: 16 },
});