import React, { useEffect, useState, useRef } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import api from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';

export default function TeacherClassroom({ route }) {
  const { classroomId, classroomName } = route.params;
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [msgType, setMsgType] = useState('text');
  const flatRef = useRef();
  const pollRef = useRef();

  const load = async () => {
    try {
      const res = await api.get(`/classroom/${classroomId}/messages`);
      setMessages(res.data.messages || []);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => {
    load();
    pollRef.current = setInterval(load, 4000);
    return () => clearInterval(pollRef.current);
  }, []);

  const send = async () => {
    if (!text.trim()) return;
    const msg = text;
    setText('');
    try {
      await api.post(`/classroom/${classroomId}/messages`, { content: msg, type: msgType });
      load();
    } catch (e) {}
  };

  const sendAnnouncement = async () => {
    setMsgType('announcement');
    setTimeout(send, 100);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, base64: true, quality: 0.7 });
    if (!result.canceled) {
      try {
        await api.post(`/classroom/${classroomId}/messages`, { type: 'image', imageData: result.assets[0].base64, imageType: result.assets[0].mimeType, content: '' });
        load();
      } catch (e) {}
    }
  };

  if (loading) return <Loader message="Loading..." />;

  const renderMsg = ({ item }) => {
    const isMe = item.sender?._id === user._id;
    const isAnnouncement = item.type === 'announcement';
    return (
      <View style={[styles.msgRow, isMe && styles.msgRowMe]}>
        {!isMe && <View style={styles.avatar}><Text style={{ color: colors.purple, fontWeight: '800', fontSize: 12 }}>{item.sender?.name?.[0]}</Text></View>}
        <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem, isAnnouncement && styles.bubbleAnnouncement]}>
          {isAnnouncement && <View style={styles.announcementLabel}><Ionicons name="megaphone" size={12} color={colors.cyan} /><Text style={{ color: colors.cyan, fontSize: 10, fontWeight: '700', marginLeft: 4 }}>ANNOUNCEMENT</Text></View>}
          {!isMe && <Text style={styles.senderName}>{item.sender?.name}</Text>}
          {item.type === 'image' && item.imageData ? (
            <Image source={{ uri: `data:${item.imageType};base64,${item.imageData}` }} style={styles.msgImage} />
          ) : (
            <Text style={[styles.msgText, isMe && { color: '#fff' }]}>{item.content}</Text>
          )}
          <Text style={styles.timeText}>{new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={classroomName} showBack />
      <View style={styles.msgTypeRow}>
        {['text', 'announcement'].map(t => (
          <TouchableOpacity key={t} onPress={() => setMsgType(t)} style={[styles.typeChip, msgType === t && styles.typeChipActive]}>
            <Text style={[styles.typeChipText, msgType === t && { color: colors.cyan }]}>{t === 'text' ? '💬 Message' : '📢 Announce'}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList ref={flatRef} data={messages} keyExtractor={i => i._id} renderItem={renderMsg} contentContainerStyle={{ padding: 16, paddingBottom: 4 }} onContentSizeChange={() => flatRef.current?.scrollToEnd()} />
      <View style={styles.inputBar}>
        <TouchableOpacity onPress={pickImage} style={styles.iconBtn}><Ionicons name="image-outline" size={22} color={colors.text3} /></TouchableOpacity>
        <TextInput style={styles.input} value={text} onChangeText={setText} placeholder={msgType === 'announcement' ? 'Type announcement...' : 'Type a message...'} placeholderTextColor={colors.text3} multiline />
        <TouchableOpacity onPress={send} disabled={!text.trim()} style={[styles.sendBtn, text.trim() && styles.sendBtnActive]}>
          <Ionicons name="send" size={18} color={text.trim() ? '#fff' : colors.text3} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  msgTypeRow: { flexDirection: 'row', padding: 10, gap: 10, backgroundColor: colors.bg2, borderBottomWidth: 1, borderColor: colors.border },
  typeChip: { flex: 1, padding: 8, borderRadius: 10, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  typeChipActive: { backgroundColor: colors.cyanLight, borderColor: colors.cyan },
  typeChipText: { color: colors.text3, fontWeight: '600', fontSize: 13 },
  msgRow: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-end' },
  msgRowMe: { flexDirection: 'row-reverse' },
  avatar: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.purpleLight, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  bubble: { maxWidth: '75%', borderRadius: 16, padding: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  bubbleMe: { backgroundColor: colors.purple, borderColor: colors.purple },
  bubbleAnnouncement: { backgroundColor: colors.cyanLight, borderColor: colors.cyan },
  announcementLabel: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  senderName: { color: colors.purple, fontSize: 11, fontWeight: '700', marginBottom: 4 },
  msgText: { color: colors.text, fontSize: 15 },
  msgImage: { width: 200, height: 150, borderRadius: 10 },
  timeText: { color: 'rgba(255,255,255,0.4)', fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, backgroundColor: colors.bg2, borderTopWidth: 1, borderColor: colors.border },
  iconBtn: { padding: 8 },
  input: { flex: 1, backgroundColor: colors.glass, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, color: colors.text, maxHeight: 100, marginHorizontal: 8, borderWidth: 1, borderColor: colors.border },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.glass, justifyContent: 'center', alignItems: 'center' },
  sendBtnActive: { backgroundColor: colors.purple },
});