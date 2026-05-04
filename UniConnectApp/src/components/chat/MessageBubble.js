import React from 'react';
import { View, Text, StyleSheet, Image, Dimensions } from 'react-native';
import { colors } from '../../theme/colors';

const { width } = Dimensions.get('window');
const MAX_BUBBLE = width * 0.72;

export default function MessageBubble({ message, isOwn }) {
  const time = message.createdAt
    ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  const isAnnouncement = message.type === 'announcement';
  const isAssignment   = message.type === 'assignment';

  if (isAnnouncement || isAssignment) {
    return (
      <View style={styles.systemMsg}>
        <View style={[
          styles.systemBubble,
          { borderColor: isAssignment ? colors.yellow : colors.cyan }
        ]}>
          <Text style={[styles.systemLabel, { color: isAssignment ? colors.yellow : colors.cyan }]}>
            {isAssignment ? '📋 Assignment' : '📢 Announcement'}
          </Text>
          <Text style={styles.systemText}>{message.content}</Text>
          <Text style={styles.msgTime}>{time}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.row, isOwn ? styles.rowOwn : styles.rowOther]}>
      {!isOwn && (
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {message.sender?.name?.[0]?.toUpperCase() || '?'}
          </Text>
        </View>
      )}
      <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther, { maxWidth: MAX_BUBBLE }]}>
        {!isOwn && (
          <Text style={styles.senderName}>{message.sender?.name || 'Unknown'}</Text>
        )}
        {message.imageData ? (
          <Image
            source={{ uri: `data:${message.imageType || 'image/jpeg'};base64,${message.imageData}` }}
            style={styles.msgImage}
            resizeMode="cover"
          />
        ) : null}
        {message.content ? (
          <Text style={[styles.msgText, isOwn && styles.msgTextOwn]}>
            {message.content}
          </Text>
        ) : null}
        <Text style={[styles.msgTime, isOwn && styles.msgTimeOwn]}>{time}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row:          { flexDirection: 'row', alignItems: 'flex-end', marginVertical: 4, paddingHorizontal: 12 },
  rowOwn:       { justifyContent: 'flex-end' },
  rowOther:     { justifyContent: 'flex-start' },
  avatar:       {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: colors.purple + '44',
    alignItems: 'center', justifyContent: 'center',
    marginRight: 6, marginBottom: 4,
  },
  avatarText:   { color: colors.purple, fontSize: 12, fontWeight: '700' },
  bubble:       { borderRadius: 18, padding: 10, paddingHorizontal: 14 },
  bubbleOwn:    {
    backgroundColor: colors.purple,
    borderBottomRightRadius: 4,
  },
  bubbleOther:  {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  senderName:   { fontSize: 11, color: colors.cyan, fontWeight: '600', marginBottom: 3 },
  msgText:      { fontSize: 14, color: colors.text2, lineHeight: 20 },
  msgTextOwn:   { color: '#fff' },
  msgImage:     { width: MAX_BUBBLE - 28, height: 180, borderRadius: 12, marginBottom: 6 },
  msgTime:      { fontSize: 10, color: colors.text3, marginTop: 4, alignSelf: 'flex-end' },
  msgTimeOwn:   { color: 'rgba(255,255,255,0.6)' },
  systemMsg:    { alignItems: 'center', marginVertical: 8, paddingHorizontal: 16 },
  systemBubble: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 14, padding: 12,
    borderWidth: 1, maxWidth: MAX_BUBBLE + 60,
    width: '100%',
  },
  systemLabel:  { fontSize: 11, fontWeight: '700', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  systemText:   { fontSize: 13, color: colors.text2, lineHeight: 18 },
});