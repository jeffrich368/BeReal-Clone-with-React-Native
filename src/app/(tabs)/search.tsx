import { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { supabase } from "../_lib/supabase/client";
import { useAuth } from "../_context/AuthContext";
import { toggleFollow } from "../_lib/supabase/social";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchFollowing();
    }
  }, [user]);

  const fetchFollowing = async () => {
    const { data, error } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", user?.id);
    
    if (!error && data) {
      setFollowingIds(new Set(data.map(f => f.following_id)));
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.trim().length === 0) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, name, profile_image_url")
        .ilike("username", `%${query}%`)
        .neq("id", user?.id) 
        .limit(20);

      if (error) throw error;
      setResults(data || []);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleToggleFollow = async (targetId: string) => {
    if (!user) return;
    const isFollowing = followingIds.has(targetId);

    const newFollowing = new Set(followingIds);
    if (isFollowing) newFollowing.delete(targetId);
    else newFollowing.add(targetId);
    setFollowingIds(newFollowing);

    try {
      await toggleFollow(user.id, targetId, isFollowing);
    } catch (error) {
      fetchFollowing(); 
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const isFollowing = followingIds.has(item.id);

    return (
      <View style={styles.resultCard}>
        <View style={styles.profileInfo}>
          <View style={styles.avatarContainer}>
            {item.profile_image_url ? (
              <Image
                source={{ uri: item.profile_image_url }}
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitial}>{item.username?.charAt(0).toUpperCase()}</Text>
              </View>
            )}
          </View>
          <View style={styles.textInfo}>
            <Text style={styles.username}>@{item.username}</Text>
            <Text style={styles.name}>{item.name}</Text>
          </View>
        </View>
        <TouchableOpacity 
          style={[styles.followBtn, isFollowing && styles.followingBtn]}
          onPress={() => handleToggleFollow(item.id)}
        >
          <Text style={[styles.followBtnText, isFollowing && styles.followingBtnText]}>
            {isFollowing ? "Following" : "Follow"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView edges={["bottom"]} style={styles.container}>
      <View style={styles.header}>
        <View style={styles.searchBarContainer}>
          <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
          <TextInput
            placeholder="Search username..."
            placeholderTextColor="#999"
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={handleSearch}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch("")}>
              <Ionicons name="close-circle" size={20} color="#CCC" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isSearching ? (
        <View style={styles.centered}>
          <ActivityIndicator size="small" color="#000" />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons 
                name={searchQuery.length > 0 ? "search-outline" : "people-outline"} 
                size={48} 
                color="#F0F0F0" 
              />
              <Text style={styles.emptyText}>
                {searchQuery.length > 0 
                  ? `No results for "${searchQuery}"` 
                  : "Discover and follow friends"}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: { padding: 20, paddingTop: 10 },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: '#F0F0F0'
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 16, color: '#000', fontWeight: '600' },
  list: { paddingHorizontal: 20, paddingBottom: 120 },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F9F9F9'
  },
  profileInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F5F5F5',
    overflow: 'hidden',
    marginRight: 12
  },
  avatar: { width: '100%', height: '100%' },
  avatarPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 18, fontWeight: '800', color: '#BBB' },
  textInfo: { flex: 1 },
  username: { fontSize: 15, fontWeight: '900', letterSpacing: -0.3 },
  name: { fontSize: 13, color: '#888', fontWeight: '600' },
  followBtn: {
    backgroundColor: '#000',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 12
  },
  followingBtn: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#F0F0F0'
  },
  followBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  followingBtnText: { color: '#000' },
  emptyState: { padding: 60, alignItems: 'center' },
  emptyText: { color: '#CCC', fontWeight: '700', marginTop: 16, textAlign: 'center' },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 40 },
});
