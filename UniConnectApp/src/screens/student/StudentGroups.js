import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../config/api';
import { colors } from '../../theme/colors';
import Header from '../../components/common/Header';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';

export default function StudentGroups({ navigation }) {
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/student/classrooms');
      setClassrooms(Array.isArray(res.data) ? res.data : res.data?.classrooms || []);
    } catch (e) {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Loader message="Loading groups..." />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="My Groups" subtitle="Classroom chats" />
      <FlatList
        data={classrooms}
        keyExtractor={item => item._id}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.purple} />}
        ListEmptyComponent={<EmptyState icon="chatbubbles-outline" title="No groups yet" subtitle="You'll see your classrooms here once enrolled" />}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => navigation.navigate('StudentClassroom', { classroomId: item._id, classroomName: item.name })} style={styles.groupCard}>
            <View style={[styles.avatar, { backgroundColor: colors.purple + '20' }]}>
              <Text style={{ color: colors.purple, fontSize: 18, fontWeight: '800' }}>{item.subject?.name?.[0] || item.name?.[0]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.groupName}>{item.name}</Text>
              <Text style={styles.groupSub}>{item.subject?.name} • {item.teacher?.name}</Text>
              <Text style={styles.groupMeta}>Year {item.year} • Section {item.section}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.text3} />
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  groupCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  avatar: { width: 50, height: 50, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  groupName: { color: colors.text, fontWeight: '700', fontSize: 15, marginBottom: 3 },
  groupSub: { color: colors.text3, fontSize: 13, marginBottom: 2 },
  groupMeta: { color: colors.text3, fontSize: 11 },
});
