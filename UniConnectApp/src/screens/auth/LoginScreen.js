import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import GradientButton from '../../components/common/GradientButton';

export default function LoginScreen({ navigation }) {
  const [universityCode, setUniversityCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!universityCode || !email || !password) {
      Toast.show({ type: 'error', text1: 'Fill all fields' });
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { universityCode: universityCode.toUpperCase(), email, password });
      Toast.show({ type: 'success', text1: 'OTP sent to your email!' });
      navigation.navigate('OTP', { email, universityCode: universityCode.toUpperCase(), tempToken: res.data.tempToken });
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || 'Login failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <LinearGradient colors={['#0d0d2b', '#0f0f35']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          {/* Logo */}
          <View style={styles.logoWrap}>
            <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.logoGrad}>
              <Text style={styles.logoText}>U</Text>
            </LinearGradient>
            <Text style={styles.appName}>UniConnect</Text>
            <Text style={styles.tagline}>University Management Platform</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome Back</Text>
            <Text style={styles.cardSub}>Sign in to continue</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>University Code</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="school-outline" size={18} color={colors.text3} style={styles.inputIcon} />
                <TextInput style={styles.input} value={universityCode} onChangeText={setUniversityCode} placeholder="e.g. UNIV2024" placeholderTextColor={colors.text3} autoCapitalize="characters" />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="mail-outline" size={18} color={colors.text3} style={styles.inputIcon} />
                <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="your@email.com" placeholderTextColor={colors.text3} keyboardType="email-address" autoCapitalize="none" />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.text3} style={styles.inputIcon} />
                <TextInput style={[styles.input, { flex: 1 }]} value={password} onChangeText={setPassword} placeholder="••••••••" placeholderTextColor={colors.text3} secureTextEntry={!showPass} />
                <TouchableOpacity onPress={() => setShowPass(!showPass)} style={{ padding: 4 }}>
                  <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.text3} />
                </TouchableOpacity>
              </View>
            </View>

            <GradientButton title="Send OTP & Login" onPress={handleLogin} loading={loading} style={{ marginTop: 8 }} />

            <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.regLink}>
              <Text style={styles.regText}>Don't have an account? <Text style={{ color: colors.purple }}>Register</Text></Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  logoWrap: { alignItems: 'center', marginBottom: 36 },
  logoGrad: { width: 72, height: 72, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 14, shadowColor: colors.purple, shadowOpacity: 0.5, shadowRadius: 20 },
  logoText: { color: '#fff', fontSize: 36, fontWeight: '900' },
  appName: { color: colors.text, fontSize: 28, fontWeight: '900', letterSpacing: 1 },
  tagline: { color: colors.text3, fontSize: 13, marginTop: 4 },
  card: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: colors.border },
  cardTitle: { color: colors.text, fontSize: 22, fontWeight: '800', marginBottom: 4 },
  cardSub: { color: colors.text3, fontSize: 14, marginBottom: 24 },
  inputGroup: { marginBottom: 18 },
  label: { color: colors.text2, fontSize: 13, fontWeight: '600', marginBottom: 8 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 14 },
  regLink: { marginTop: 20, alignItems: 'center' },
  regText: { color: colors.text3, fontSize: 14 },
});