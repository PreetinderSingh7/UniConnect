import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Switch } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import GradientButton from '../../components/common/GradientButton';

const SECTIONS = ['A', 'B', 'C', 'D', 'E'];
const YEARS = [1, 2, 3, 4];

export default function RegisterScreen({ navigation }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState('student');
  const [uniCode, setUniCode] = useState('');
  const [uniValid, setUniValid] = useState(false);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [formData, setFormData] = useState({ name: '', password: '', rollNumber: '', department: '', year: 1, section: 'A', phone: '', wantsHostel: false });
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [availableSubjects, setAvailableSubjects] = useState([]);

  const checkUni = async () => {
    if (!uniCode) return;
    setLoading(true);
    try {
      const res = await api.get(`/register/check-uni?code=${uniCode.toUpperCase()}`);
      setUniValid(true);
      Toast.show({ type: 'success', text1: `Found: ${res.data.university.name}` });
    } catch (e) {
      Toast.show({ type: 'error', text1: 'University not found' });
    } finally {
      setLoading(false);
    }
  };

  const sendOTP = async () => {
    if (!email) return;
    setLoading(true);
    try {
      await api.post('/register/send-otp', { email, universityCode: uniCode.toUpperCase() });
      setOtpSent(true);
      Toast.show({ type: 'success', text1: 'OTP sent!' });
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || 'Failed' });
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    setLoading(true);
    try {
      await api.post('/register/verify-otp', { email, otp, universityCode: uniCode.toUpperCase() });
      Toast.show({ type: 'success', text1: 'Email verified!' });
      setStep(3);
      loadSubjects();
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Invalid OTP' });
    } finally {
      setLoading(false);
    }
  };

  const loadSubjects = async () => {
    try {
      const res = await api.get(`/register/subjects?universityCode=${uniCode.toUpperCase()}&year=${formData.year}`);
      setAvailableSubjects(res.data.subjects || []);
    } catch (e) {}
  };

  useEffect(() => {
    if (step === 3) loadSubjects();
  }, [formData.year, step]);

  const handleRegister = async () => {
    setLoading(true);
    try {
      const payload = { ...formData, email, universityCode: uniCode.toUpperCase(), role, subjectIds: selectedSubjects };
      await api.post(role === 'student' ? '/register/student' : '/register/teacher', payload);
      Toast.show({ type: 'success', text1: role === 'student' ? 'Registered! You can now login.' : 'Registration submitted! Await admin approval.' });
      setTimeout(() => navigation.replace('Login'), 2000);
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || 'Registration failed' });
    } finally {
      setLoading(false);
    }
  };

  const toggleSubject = (id) => {
    setSelectedSubjects(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <LinearGradient colors={['#0d0d2b', '#0f0f35']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 20 }}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>

          <Text style={styles.title}>Create Account</Text>

          {/* Step indicators */}
          <View style={styles.steps}>
            {['University', 'Email OTP', 'Details'].map((s, i) => (
              <View key={i} style={styles.stepWrap}>
                <View style={[styles.stepDot, step > i + 1 && styles.stepDone, step === i + 1 && styles.stepActive]}>
                  {step > i + 1 ? <Ionicons name="checkmark" size={14} color="#fff" /> : <Text style={{ color: step === i + 1 ? '#fff' : colors.text3, fontSize: 12, fontWeight: '700' }}>{i + 1}</Text>}
                </View>
                <Text style={[styles.stepLabel, step === i + 1 && { color: colors.purple }]}>{s}</Text>
              </View>
            ))}
          </View>

          {/* Step 1: University + Role */}
          {step === 1 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>University Code</Text>
              <View style={styles.roleRow}>
                {['student', 'teacher'].map(r => (
                  <TouchableOpacity key={r} onPress={() => setRole(r)} style={[styles.roleBtn, role === r && styles.roleBtnActive]}>
                    <Text style={[styles.roleBtnText, role === r && { color: colors.purple }]}>{r.charAt(0).toUpperCase() + r.slice(1)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.inputWrap}>
                <TextInput style={styles.input} value={uniCode} onChangeText={setUniCode} placeholder="University Code" placeholderTextColor={colors.text3} autoCapitalize="characters" />
                <TouchableOpacity onPress={checkUni} style={styles.inlineBtn}>
                  <Text style={{ color: colors.purple, fontWeight: '700' }}>Check</Text>
                </TouchableOpacity>
              </View>
              {uniValid && <GradientButton title="Continue" onPress={() => setStep(2)} style={{ marginTop: 16 }} loading={loading} />}
            </View>
          )}

          {/* Step 2: Email OTP */}
          {step === 2 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Verify Email</Text>
              <View style={styles.inputWrap}>
                <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="your@email.com" placeholderTextColor={colors.text3} keyboardType="email-address" autoCapitalize="none" />
                <TouchableOpacity onPress={sendOTP} style={styles.inlineBtn}>
                  <Text style={{ color: colors.purple, fontWeight: '700' }}>{otpSent ? 'Resend' : 'Send OTP'}</Text>
                </TouchableOpacity>
              </View>
              {otpSent && (
                <>
                  <TextInput style={[styles.inputFull, { marginTop: 12 }]} value={otp} onChangeText={setOtp} placeholder="6-digit OTP" placeholderTextColor={colors.text3} keyboardType="number-pad" maxLength={6} />
                  <GradientButton title="Verify OTP" onPress={verifyOTP} style={{ marginTop: 16 }} loading={loading} />
                </>
              )}
            </View>
          )}

          {/* Step 3: Details */}
          {step === 3 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Your Details</Text>
              {[
                { label: 'Full Name', key: 'name', placeholder: 'John Doe' },
                { label: 'Password', key: 'password', placeholder: '••••••••', secure: true },
                { label: 'Department', key: 'department', placeholder: 'Computer Science' },
                { label: 'Phone', key: 'phone', placeholder: '+91 9999999999', keyboard: 'phone-pad' },
              ].map(field => (
                <View key={field.key} style={{ marginBottom: 14 }}>
                  <Text style={styles.label}>{field.label}</Text>
                  <TextInput
                    style={styles.inputFull}
                    value={formData[field.key]}
                    onChangeText={v => setFormData(p => ({ ...p, [field.key]: v }))}
                    placeholder={field.placeholder}
                    placeholderTextColor={colors.text3}
                    secureTextEntry={field.secure}
                    keyboardType={field.keyboard || 'default'}
                  />
                </View>
              ))}

              {role === 'student' && (
                <>
                  <Text style={styles.label}>Roll Number</Text>
                  <TextInput style={[styles.inputFull, { marginBottom: 14 }]} value={formData.rollNumber} onChangeText={v => setFormData(p => ({ ...p, rollNumber: v }))} placeholder="Roll Number" placeholderTextColor={colors.text3} />

                  <Text style={styles.label}>Year</Text>
                  <View style={styles.chipRow}>
                    {YEARS.map(y => (
                      <TouchableOpacity key={y} onPress={() => setFormData(p => ({ ...p, year: y }))} style={[styles.chip, formData.year === y && styles.chipActive]}>
                        <Text style={[styles.chipText, formData.year === y && { color: colors.purple }]}>Year {y}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.label}>Section</Text>
                  <View style={styles.chipRow}>
                    {SECTIONS.map(s => (
                      <TouchableOpacity key={s} onPress={() => setFormData(p => ({ ...p, section: s }))} style={[styles.chip, formData.section === s && styles.chipActive]}>
                        <Text style={[styles.chipText, formData.section === s && { color: colors.purple }]}>{s}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 14, backgroundColor: colors.glass, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
                    <View>
                      <Text style={{ color: colors.text, fontWeight: '700' }}>Apply for Hostel</Text>
                      <Text style={{ color: colors.text3, fontSize: 12, marginTop: 2 }}>Request hostel accommodation</Text>
                    </View>
                    <Switch value={formData.wantsHostel} onValueChange={v => setFormData(p => ({ ...p, wantsHostel: v }))} trackColor={{ false: colors.border, true: colors.purple }} thumbColor={formData.wantsHostel ? colors.cyan : colors.text3} />
                  </View>
                </>
              )}

              <Text style={styles.label}>Subjects</Text>
              <View style={styles.chipRow}>
                {availableSubjects.map(sub => (
                  <TouchableOpacity key={sub._id} onPress={() => toggleSubject(sub._id)} style={[styles.chip, selectedSubjects.includes(sub._id) && styles.chipActive]}>
                    <Text style={[styles.chipText, selectedSubjects.includes(sub._id) && { color: colors.cyan }]}>{sub.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <GradientButton title={role === 'student' ? 'Register' : 'Submit for Approval'} onPress={handleRegister} loading={loading} style={{ marginTop: 20 }} />
            </View>
          )}
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, paddingTop: 60 },
  title: { color: colors.text, fontSize: 28, fontWeight: '900', marginBottom: 24 },
  steps: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  stepWrap: { alignItems: 'center', flex: 1 },
  stepDot: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  stepActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  stepDone: { backgroundColor: colors.green, borderColor: colors.green },
  stepLabel: { color: colors.text3, fontSize: 11, fontWeight: '600' },
  card: { backgroundColor: colors.glass, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: colors.border },
  cardTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginBottom: 20 },
  roleRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  roleBtn: { flex: 1, padding: 12, borderRadius: 12, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  roleBtnActive: { borderColor: colors.purple, backgroundColor: colors.purpleLight },
  roleBtnText: { color: colors.text2, fontWeight: '700' },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  input: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 14 },
  inputFull: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 14, color: colors.text, fontSize: 15 },
  inlineBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  label: { color: colors.text2, fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border },
  chipActive: { borderColor: colors.purple, backgroundColor: colors.purpleLight },
  chipText: { color: colors.text2, fontWeight: '600', fontSize: 13 },
});