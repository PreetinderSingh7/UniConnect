import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../config/api';
import { colors } from '../../theme/colors';

const asArray = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.classrooms)) return value.classrooms;
  if (Array.isArray(value?.students)) return value.students;
  if (Array.isArray(value?.teachers)) return value.teachers;
  if (Array.isArray(value?.placements)) return value.placements;
  if (Array.isArray(value?.notifications)) return value.notifications;
  return value ? [value] : [];
};

const labelize = (key) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (m) => m.toUpperCase());
const scalar = (value) => ['string', 'number', 'boolean'].includes(typeof value);
const short = (value) => {
  if (value == null || value === '') return 'Not set';
  if (scalar(value)) return String(value);
  if (value.name) return value.name;
  if (value.title) return value.title;
  if (value.email) return value.email;
  if (Array.isArray(value)) return `${value.length} item${value.length === 1 ? '' : 's'}`;
  return 'View details';
};

function titleFor(item, fallback) {
  return item?.title || item?.name || item?.subject?.name || item?.student?.name || item?.teacher?.name || item?.company || item?.hostel?.name || item?.email || fallback;
}

function visibleEntries(item) {
  if (!item || typeof item !== 'object') return [];
  return Object.entries(item)
    .filter(([key, value]) => !['_id', '__v', 'password', 'otp', 'avatar'].includes(key) && value != null && value !== '')
    .slice(0, 7);
}

export function ActionForm({ title, fields = [], submitLabel = 'Submit', onSubmit }) {
  const initial = useMemo(() => Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? ''])), [fields]);
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    try {
      await onSubmit(form);
      setForm(initial);
      Alert.alert('Done', `${title} completed successfully.`);
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || error.message || 'Request failed');
    } finally {
      setSaving(false);
    }
  };

  if (!fields.length) return null;
  return (
    <View style={styles.formCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {fields.map((field) => (
        <TextInput
          key={field.name}
          value={String(form[field.name] ?? '')}
          onChangeText={(text) => setForm((prev) => ({ ...prev, [field.name]: field.numeric ? Number(text) || '' : text }))}
          placeholder={field.placeholder || labelize(field.name)}
          placeholderTextColor={colors.text3}
          keyboardType={field.keyboardType || (field.numeric ? 'numeric' : 'default')}
          secureTextEntry={field.secureTextEntry}
          multiline={field.multiline}
          style={[styles.input, field.multiline && styles.textarea]}
        />
      ))}
      <TouchableOpacity style={styles.primaryButton} onPress={submit} disabled={saving}>
        {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryButtonText}>{submitLabel}</Text>}
      </TouchableOpacity>
    </View>
  );
}

export default function FeatureScreen({ title, subtitle, requests = [], forms = [], actions = [], emptyText = 'No records found.', mapData }) {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const results = await Promise.all(requests.map(async (req) => {
        const { data } = await api.get(req.path);
        const mapped = req.map ? req.map(data) : data;
        return { label: req.label, data: mapped, items: asArray(mapped) };
      }));
      setSections(mapData ? mapData(results) : results);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [JSON.stringify(requests)]);

  useFocusEffect(useCallback(() => { setLoading(true); load(); }, [load]));
  const refresh = () => { setRefreshing(true); load(); };

  const runAction = async (action) => {
    try {
      await api({ method: action.method || 'post', url: action.path, data: action.data || {} });
      Alert.alert('Done', action.success || 'Action completed.');
      refresh();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Request failed');
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.cyan} />} contentContainerStyle={styles.content}>
        <Text style={styles.title}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {actions.length > 0 && <View style={styles.actionRow}>{actions.map((action) => (
          <TouchableOpacity key={action.label} style={styles.smallButton} onPress={() => runAction(action)}>
            <Ionicons name={action.icon || 'flash-outline'} size={16} color={colors.cyan} />
            <Text style={styles.smallButtonText}>{action.label}</Text>
          </TouchableOpacity>
        ))}</View>}
        {forms.map((form) => <ActionForm key={form.title} {...form} onSubmit={async (payload) => { await api({ method: form.method || 'post', url: form.path, data: form.transform ? form.transform(payload) : payload }); refresh(); }} />)}
        {loading ? <ActivityIndicator size="large" color={colors.purple} style={{ marginTop: 40 }} /> : sections.map((section) => (
          <View key={section.label} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.label}</Text>
            {section.items?.length ? section.items.map((item, index) => (
              <View key={item?._id || `${section.label}-${index}`} style={styles.card}>
                <Text style={styles.cardTitle}>{titleFor(item, `${section.label} ${index + 1}`)}</Text>
                {visibleEntries(item).map(([key, value]) => (
                  <View key={key} style={styles.row}>
                    <Text style={styles.key}>{labelize(key)}</Text>
                    <Text style={styles.value}>{short(value)}</Text>
                  </View>
                ))}
              </View>
            )) : <Text style={styles.empty}>{emptyText}</Text>}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 18, paddingTop: 56, paddingBottom: 32 },
  title: { color: colors.text, fontSize: 28, fontWeight: '900' },
  subtitle: { color: colors.text3, marginTop: 6, marginBottom: 14, lineHeight: 20 },
  error: { color: colors.red, backgroundColor: colors.redLight, padding: 12, borderRadius: 10, marginVertical: 12 },
  section: { marginTop: 18 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '800', marginBottom: 10 },
  card: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '800', marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 14, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, marginTop: 8 },
  key: { color: colors.text3, flex: 1, fontSize: 12 },
  value: { color: colors.text2, flex: 1.3, textAlign: 'right', fontSize: 12 },
  empty: { color: colors.text3, backgroundColor: colors.glass, padding: 14, borderRadius: 12 },
  formCard: { backgroundColor: colors.bg2, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 16 },
  input: { backgroundColor: colors.input, color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, marginBottom: 10 },
  textarea: { minHeight: 84, textAlignVertical: 'top' },
  primaryButton: { backgroundColor: colors.purple, padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 4 },
  primaryButtonText: { color: colors.white, fontWeight: '800' },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  smallButton: { flexDirection: 'row', gap: 8, alignItems: 'center', borderColor: colors.border, borderWidth: 1, backgroundColor: colors.card, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 999 },
  smallButtonText: { color: colors.text2, fontWeight: '700', fontSize: 12 },
});
