import { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../_context/AuthContext";
import { supabase } from "../_lib/supabase/client";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

const { width } = Dimensions.get("window");

export default function ProfileScreen() {
  const { user } = useAuth();
  const [userPosts, setUserPosts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchUserPosts();
  }, [user?.id]);

  const fetchUserPosts = async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setUserPosts(data || []);
    } catch (error) {
      console.error("Error fetching user posts:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace("/(auth)/login");
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerContainer}>
          {/* Top Bar with Back Button */}
          <View style={styles.topBar}>
            <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
              <Ionicons name="arrow-back" size={24} color="#000" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>PROFILE</Text>
            <TouchableOpacity onPress={handleSignOut} style={styles.iconBtn}>
              <Ionicons name="log-out-outline" size={22} color="#FF3B30" />
            </TouchableOpacity>
          </View>

          {/* Identity Card */}
          <View style={styles.identityCard}>
            <View style={styles.avatarWrapper}>
              {user?.profile_image_url ? (
                <Image
                  source={{ uri: user.profile_image_url }}
                  style={styles.avatar}
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitial}>{user?.username?.charAt(0).toUpperCase()}</Text>
                </View>
              )}
            </View>
            <View style={styles.nameSection}>
              <Text style={styles.nameText}>{user?.name || "Anonymous User"}</Text>
              <Text style={styles.usernameText}>@{user?.username || "username"}</Text>
            </View>
          </View>

          {/* Stats Bento Grid */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{userPosts.length}</Text>
              <Text style={styles.statLabel}>MOMENTS</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>FOLLOWERS</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>FOLLOWING</Text>
            </View>
          </View>

          <TouchableOpacity 
            style={styles.editBtn} 
            onPress={() => router.push("/(auth)/onboarding")}
          >
            <Ionicons name="create-outline" size={20} color="#fff" />
            <Text style={styles.editBtnText}>Edit Profile Details</Text>
          </TouchableOpacity>
        </View>

        {/* Grid Section */}
        <View style={styles.gridSection}>
          <Text style={styles.sectionTitle}>MY MOMENTS</Text>
          <View style={styles.postGrid}>
            {userPosts.map((post) => (
              <TouchableOpacity key={post.id} style={styles.gridItem}>
                <Image 
                  source={{ uri: post.image_url }} 
                  style={styles.gridImage} 
                  contentFit="cover" 
                />
              </TouchableOpacity>
            ))}
          </View>
          {userPosts.length === 0 && (
            <View style={styles.emptyContainer}>
              <Ionicons name="images-outline" size={40} color="#E0E0E0" />
              <Text style={styles.emptyText}>Share your first moment!</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  scrollContent: { paddingBottom: 140 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  headerContainer: { padding: 20 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 32,
    height: 48
  },
  headerTitle: { fontSize: 14, fontWeight: '900', letterSpacing: 2 },
  iconBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32
  },
  avatarWrapper: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F5F5F5',
    borderWidth: 1.5,
    borderColor: '#F0F0F0',
    overflow: 'hidden'
  },
  avatar: { width: '100%', height: '100%' },
  avatarPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 24, fontWeight: '900', color: '#BBB' },
  nameSection: { marginLeft: 16 },
  nameText: { fontSize: 20, fontWeight: '900', letterSpacing: -0.5 },
  usernameText: { fontSize: 15, color: '#888', fontWeight: '600', marginTop: 2 },
  
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statBox: {
    flex: 1,
    backgroundColor: '#F9F9F9',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    alignItems: 'center'
  },
  statValue: { fontSize: 22, fontWeight: '900', letterSpacing: -1 },
  statLabel: { fontSize: 10, color: '#AAA', fontWeight: '800', marginTop: 4 },
  
  editBtn: {
    backgroundColor: '#000',
    flexDirection: 'row',
    height: 60,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 4
  },
  editBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },

  gridSection: { paddingHorizontal: 24, marginTop: 10 },
  sectionTitle: { fontSize: 12, fontWeight: '900', color: '#CCC', letterSpacing: 1.5, marginBottom: 16 },
  postGrid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 },
  gridItem: { width: (width - 48) / 3, height: (width - 48) / 3, padding: 4 },
  gridImage: { width: "100%", height: "100%", borderRadius: 16, backgroundColor: "#F9F9F9" },
  emptyContainer: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#BBB', fontWeight: '700', marginTop: 12 }
});
