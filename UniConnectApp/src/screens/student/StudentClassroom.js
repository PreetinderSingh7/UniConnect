import React, { useEffect, useState, useRef } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import api from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';

export default function StudentClassroom({ route }) {
  const { classroomId, classroomName } = route.params || {};
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const flatRef = useRef();
  const pollRef = useRef();

  const loadMessages = async () => {
    try {
      const res = await api.get(`/classroom/${classroomId}/messages`);
      setMessages(Array.isArray(res.data) ? res.data : res.data?.messages || []);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => {
    if (!classroomId) {
      setLoading(false);
      return undefined;
    }
    loadMessages();
    pollRef.current = setInterval(loadMessages, 4000);
    return () => clearInterval(pollRef.current);
  }, [classroomId]);

  const sendMessage = async () => {
    if (!text.trim()) return;
    setSending(true);
    const msg = text;
    setText('');
    try {
      await api.post(`/classroom/${classroomId}/messages`, { content: msg, type: 'text' });
      loadMessages();
    } catch (e) {} finally { setSending(false); }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, base64: true, quality: 0.7 });
    if (!result.canceled && result.assets[0].base64) {
      try {
        await api.post(`/classroom/${classroomId}/messages`, { type: 'image', imageData: result.assets[0].base64, imageType: result.assets[0].mimeType, content: '' });
        loadMessages();
      } catch (e) {}
    }
  };

  if (loading) return <Loader message="Loading chat..." />;

  if (!classroomId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Header title="Classroom Chat" showBack />
        <View style={styles.emptyWrap}>
          <Ionicons name="chatbubbles-outline" size={52} color={colors.text3} />
          <Text style={styles.emptyTitle}>Classroom not found</Text>
        </View>
      </View>
    );
  }

  const renderMsg = ({ item }) => {
    const isMe = item.sender?._id === user._id;
    return (
      <View style={[styles.msgRow, isMe && styles.msgRowMe]}>
        {!isMe && <View style={styles.msgAvatar}><Text style={{ color: colors.purple, fontWeight: '800', fontSize: 12 }}>{item.sender?.name?.[0]}</Text></View>}
        <View style={[styles.msgBubble, isMe ? styles.msgBubbleMe : styles.msgBubbleThem, item.type === 'announcement' && styles.msgAnnouncement]}>
          {!isMe && <Text style={styles.msgSender}>{item.sender?.name}</Text>}
          {item.type === 'image' && item.imageData ? (
            <Image source={{ uri: `data:${item.imageType};base64,${item.imageData}` }} style={styles.msgImage} resizeMode="cover" />
          ) : (
            <Text style={[styles.msgText, isMe && { color: '#fff' }]}>{item.content}</Text>
          )}
          <Text style={styles.msgTime}>{new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={classroomName || 'Classroom Chat'} showBack />
      <FlatList ref={flatRef} data={messages} keyExtractor={i => i._id} renderItem={renderMsg} contentContainerStyle={{ padding: 16, paddingBottom: 4 }} onContentSizeChange={() => flatRef.current?.scrollToEnd()} />
      <View style={styles.inputBar}>
        <TouchableOpacity onPress={pickImage} style={styles.attachBtn}><Ionicons name="image-outline" size={22} color={colors.text3} /></TouchableOpacity>
        <TextInput style={styles.input} value={text} onChangeText={setText} placeholder="Type a message..." placeholderTextColor={colors.text3} multiline />
        <TouchableOpacity onPress={sendMessage} disabled={sending || !text.trim()} style={[styles.sendBtn, text.trim() && styles.sendBtnActive]}>
          <Ionicons name="send" size={18} color={text.trim() ? '#fff' : colors.text3} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  msgRow: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-end' },
  msgRowMe: { flexDirection: 'row-reverse' },
  msgAvatar: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.purpleLight, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  msgBubble: { maxWidth: '75%', borderRadius: 16, padding: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  msgBubbleMe: { backgroundColor: colors.purple, borderColor: colors.purple },
  msgBubbleThem: {},
  msgAnnouncement: { backgroundColor: colors.cyanLight, borderColor: colors.cyan },
  msgSender: { color: colors.purple, fontSize: 11, fontWeight: '700', marginBottom: 4 },
  msgText: { color: colors.text, fontSize: 15 },
  msgImage: { width: 200, height: 150, borderRadius: 10 },
  msgTime: { color: 'rgba(255,255,255,0.5)', fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, backgroundColor: colors.bg2, borderTopWidth: 1, borderColor: colors.border },
  attachBtn: { padding: 8 },
  input: { flex: 1, backgroundColor: colors.glass, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, color: colors.text, maxHeight: 100, marginHorizontal: 8, borderWidth: 1, borderColor: colors.border },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.glass, justifyContent: 'center', alignItems: 'center' },
  sendBtnActive: { backgroundColor: colors.purple },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 14 },
});
