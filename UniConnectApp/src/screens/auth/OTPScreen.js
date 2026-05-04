import React, { useState, useRef } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import GradientButton from '../../components/common/GradientButton';

export default function OTPScreen({ route, navigation }) {
  const { email, universityCode, tempToken } = route.params;
  const { login } = useAuth();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const inputs = useRef([]);

  const handleChange = (val, idx) => {
    const newOtp = [...otp];
    newOtp[idx] = val;
    setOtp(newOtp);
    if (val && idx < 5) inputs.current[idx + 1]?.focus();
  };

  const handleKeyPress = (e, idx) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[idx] && idx > 0) {
      inputs.current[idx - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length !== 6) { Toast.show({ type: 'error', text1: 'Enter 6-digit OTP' }); return; }
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-login-otp', { email, otp: code, universityCode });
      await login(res.data.token, res.data.user);
      Toast.show({ type: 'success', text1: `Welcome, ${res.data.user.name}!` });
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || 'Invalid OTP' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <LinearGradient colors={['#0d0d2b', '#0f0f35']} style={styles.container}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.content}>
          <LinearGradient colors={[colors.purple, colors.cyan]} style={styles.icon}>
            <Ionicons name="mail" size={32} color="#fff" />
          </LinearGradient>
          <Text style={styles.title}>Check Your Email</Text>
          <Text style={styles.sub}>We sent a 6-digit OTP to{'\n'}<Text style={{ color: colors.purple }}>{email}</Text></Text>

          <View style={styles.otpRow}>
            {otp.map((digit, idx) => (
              <TextInput
                key={idx}
                ref={(r) => (inputs.current[idx] = r)}
                style={[styles.otpBox, digit && styles.otpBoxFilled]}
                value={digit}
                onChangeText={(v) => handleChange(v.slice(-1), idx)}
                onKeyPress={(e) => handleKeyPress(e, idx)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
              />
            ))}
          </View>

          <GradientButton title="Verify OTP" onPress={handleVerify} loading={loading} style={{ marginTop: 8 }} />
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 20, alignItems: 'center' }}>
            <Text style={{ color: colors.text3, fontSize: 14 }}>Didn't receive it? <Text style={{ color: colors.purple }}>Go back</Text></Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  back: { marginTop: 50, marginBottom: 20, width: 40 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 80, height: 80, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', marginBottom: 10 },
  sub: { color: colors.text3, fontSize: 14, textAlign: 'center', lineHeight: 22, marginBottom: 36 },
  otpRow: { flexDirection: 'row', gap: 10, marginBottom: 32 },
  otpBox: { width: 48, height: 56, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: colors.border, textAlign: 'center', fontSize: 22, fontWeight: '700', color: colors.text },
  otpBoxFilled: { borderColor: colors.purple, backgroundColor: colors.purpleLight },
});