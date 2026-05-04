import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { Card, Screen } from '../../components/common/StudentUI';
import { colors } from '../../theme/colors';

const QUICK = [
  'Analyze my resume skills',
  'How to prepare for interviews?',
  'Tips for improving attendance',
  'Best resources for placements',
  'How to write a good resume?',
  'What skills are in demand?',
];

export default function AIAssistant({ navigation }) {
  const { user } = useAuth();
  const [tab, setTab] = useState('chat');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([{ role: 'model', content: `Hi ${user?.name?.split(' ')[0] || 'there'}! I am your AI academic assistant. Ask me about attendance, placements, interviews, resumes, or study plans.` }]);
  const [resumeText, setResumeText] = useState('');
  const [jdText, setJdText] = useState('');
  const [analysis, setAnalysis] = useState('');
  const listRef = useRef(null);

  const sendMessage = async (text = input) => {
    const msg = text.trim();
    if (!msg || loading) return;
    const next = [...messages, { role: 'user', content: msg }];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const history = messages.map((m) => ({ role: m.role === 'model' ? 'model' : 'user', content: m.content }));
      const { data } = await api.post('/ai/chat', { message: msg, history });
      setMessages((prev) => [...prev, { role: 'model', content: data.reply || data.message || 'No reply generated.' }]);
    } catch (error) {
      setMessages((prev) => [...prev, { role: 'model', content: 'I could not reach the AI service. Check your backend AI/Gemini key and try again.' }]);
    } finally {
      setLoading(false);
      setTimeout(() => listRef.current?.scrollToEnd?.({ animated: true }), 100);
    }
  };

  const analyze = async (kind) => {
    const payload = kind === 'resume' ? resumeText : jdText;
    if (!payload.trim()) return Alert.alert('Text required', 'Paste text first.');
    setLoading(true);
    setAnalysis('');
    try {
      const { data } = await api.post(kind === 'resume' ? '/ai/resume' : '/ai/jobdesc', kind === 'resume' ? { resumeText: payload } : { jobDescription: payload });
      setAnalysis(data.analysis || data.summary || 'No analysis returned.');
    } catch (error) {
      setAnalysis('Could not analyze this right now. Check backend AI configuration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title="AI Assistant" eyebrow="Powered by Gemini" subtitle="Chat, resume feedback, and job description insights" back={navigation.goBack}>
      <View style={styles.tabs}>
        {[
          ['chat', 'chatbubble-ellipses-outline', 'Chat'],
          ['resume', 'document-text-outline', 'Resume'],
          ['jd', 'briefcase-outline', 'Job Desc'],
        ].map(([key, icon, label]) => (
          <TouchableOpacity key={key} onPress={() => { setTab(key); setAnalysis(''); }} style={[styles.tab, tab === key && styles.tabActive]}>
            <Ionicons name={icon} size={16} color={tab === key ? colors.white : colors.text3} />
            <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'chat' ? (
        <View style={{ flex: 1 }}>
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(_, index) => String(index)}
            contentContainerStyle={styles.messages}
            renderItem={({ item }) => <AIBubble item={item} />}
            onContentSizeChange={() => listRef.current?.scrollToEnd?.({ animated: true })}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quick}>
            {QUICK.map((q) => <TouchableOpacity key={q} style={styles.quickBtn} onPress={() => sendMessage(q)}><Text style={styles.quickText}>{q}</Text></TouchableOpacity>)}
          </ScrollView>
          <View style={styles.inputBar}>
            <TextInput value={input} onChangeText={setInput} multiline placeholder="Ask about academics or placements..." placeholderTextColor={colors.text3} style={styles.input} />
            <TouchableOpacity style={styles.send} onPress={() => sendMessage()} disabled={!input.trim() || loading}>
              {loading ? <ActivityIndicator color={colors.white} /> : <Ionicons name="send" size={18} color={colors.white} />}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.formContent}>
          <Card>
            <Text style={styles.formTitle}>{tab === 'resume' ? 'Resume Analyzer' : 'Job Description Analyzer'}</Text>
            <Text style={styles.formHelp}>{tab === 'resume' ? 'Paste your resume text for strengths, gaps, and improvement suggestions.' : 'Paste a job description for skills, preparation tips, and role summary.'}</Text>
            <TextInput
              value={tab === 'resume' ? resumeText : jdText}
              onChangeText={tab === 'resume' ? setResumeText : setJdText}
              multiline
              placeholder={tab === 'resume' ? 'Paste resume content here...' : 'Paste job description here...'}
              placeholderTextColor={colors.text3}
              style={styles.textarea}
            />
            <TouchableOpacity style={styles.primary} onPress={() => analyze(tab)} disabled={loading}>
              {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryText}>{tab === 'resume' ? 'Analyze Resume' : 'Analyze Job Description'}</Text>}
            </TouchableOpacity>
          </Card>
          {!!analysis && <Card style={{ marginTop: 14 }}><Text style={styles.analysis}>{analysis}</Text></Card>}
        </ScrollView>
      )}
    </Screen>
  );
}

function AIBubble({ item }) {
  const own = item.role === 'user';
  return (
    <View style={[styles.bubbleRow, own && { flexDirection: 'row-reverse' }]}>
      <View style={[styles.avatar, own ? styles.userAvatar : styles.botAvatar]}><Ionicons name={own ? 'person' : 'sparkles'} size={17} color={colors.white} /></View>
      <View style={[styles.bubble, own && styles.ownBubble]}><Text style={styles.bubbleText}>{item.content}</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 18, paddingBottom: 12 },
  tab: { flex: 1, flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', paddingVertical: 10, borderRadius: 13, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  tabActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  tabText: { color: colors.text3, fontSize: 12, fontWeight: '900' },
  tabTextActive: { color: colors.white },
  messages: { padding: 16, paddingBottom: 8 },
  bubbleRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 14 },
  avatar: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  botAvatar: { backgroundColor: colors.cyan },
  userAvatar: { backgroundColor: colors.pink },
  bubble: { maxWidth: '80%', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, borderTopLeftRadius: 4, padding: 13 },
  ownBubble: { backgroundColor: colors.purpleLight, borderTopLeftRadius: 16, borderTopRightRadius: 4 },
  bubbleText: { color: colors.text2, lineHeight: 20 },
  quick: { gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  quickBtn: { borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 12, paddingVertical: 8 },
  quickText: { color: colors.text2, fontSize: 12, fontWeight: '800' },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, padding: 12, backgroundColor: colors.bg2, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, maxHeight: 110, minHeight: 44, color: colors.text, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 12 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center' },
  formContent: { padding: 18, paddingBottom: 34 },
  formTitle: { color: colors.text, fontSize: 18, fontWeight: '900', marginBottom: 6 },
  formHelp: { color: colors.text3, lineHeight: 19, marginBottom: 14 },
  textarea: { minHeight: 190, color: colors.text, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, borderRadius: 13, padding: 13, textAlignVertical: 'top' },
  primary: { marginTop: 12, backgroundColor: colors.purple, borderRadius: 12, padding: 14, alignItems: 'center' },
  primaryText: { color: colors.white, fontWeight: '900' },
  analysis: { color: colors.text2, lineHeight: 21 },
});
