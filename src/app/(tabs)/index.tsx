import { useEffect, useState, useCallback } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  Dimensions,
  TouchableOpacity,
  TextInput,
  Modal,
  Share,
  Platform,
  Alert,
  Clipboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useAuth } from "../_context/AuthContext";
import { fetchPosts, Post, deletePost } from "../_lib/supabase/posts";
import { toggleLike, addComment } from "../_lib/supabase/social";
import { Ionicons } from "@expo/vector-icons";

const { width } = Dimensions.get("window");

export default function FeedScreen() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeCommentPost, setActiveCommentPost] = useState<string | null>(null);
  const [newComment, setNewComment] = useState("");
  const { user } = useAuth();
  const router = useRouter();

  const loadPosts = async () => {
    try {
      const data = await fetchPosts();
      setPosts(data);
    } catch (error) {
      console.error("Failed to load posts:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadPosts();
  }, []);

  const handleMoreOptions = (post: Post) => {
    const isOwner = user?.id === post.user_id;

    const options = [
      { text: "Copy Link", onPress: () => {
        Clipboard.setString(post.image_url);
        Alert.alert("Success", "Link copied to clipboard!");
      }},
      { text: "Report", style: "destructive" as any, onPress: () => Alert.alert("Reported", "Thank you for making the community safe.") },
      { text: "Cancel", style: "cancel" as any },
    ];

    if (isOwner) {
      options.splice(1, 0, {
        text: "Delete Moment",
        style: "destructive" as any,
        onPress: () => {
          Alert.alert("Delete", "Are you sure you want to delete this moment?", [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: async () => {
              try {
                await deletePost(post.id);
                loadPosts();
              } catch (err) {
                Alert.alert("Error", "Could not delete post.");
              }
            }}
          ]);
        }
      });
    }

    Alert.alert("Options", null, options);
  };

  const handleLike = async (postId: string) => {
    if (!user) return;
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const isLiked = post.likes.some((l) => l.user_id === user.id);
    
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return {
          ...p,
          likes: isLiked ? p.likes.filter(l => l.user_id !== user.id) : [...p.likes, { user_id: user.id }]
        };
      }
      return p;
    }));

    try {
      await toggleLike(postId, user.id, isLiked);
    } catch (error) {
      loadPosts(); 
    }
  };

  const handleShare = async (post: Post) => {
    try {
      await Share.share({
        message: `Check out ${post.profiles.username}'s post on BeReal Clone! ${post.caption || ""}`,
        url: post.image_url,
      });
    } catch (error) {
      console.error("Share error:", error);
    }
  };

  const handlePostComment = async () => {
    if (!user || !activeCommentPost || !newComment.trim()) return;
    try {
      await addComment(activeCommentPost, user.id, newComment);
      setNewComment("");
      setActiveCommentPost(null);
      loadPosts();
    } catch (error) {
      console.error("Comment error:", error);
    }
  };

  const renderItem = ({ item }: { item: Post }) => {
    const isLiked = user ? item.likes?.some((l) => l.user_id === user.id) : false;

    return (
      <View style={styles.postCard}>
        {/* Header */}
        <View style={styles.postHeader}>
          <View style={styles.userInfo}>
            <View style={styles.avatarContainer}>
              {item.profiles.profile_image_url ? (
                <Image
                  source={{ uri: item.profiles.profile_image_url }}
                  style={styles.avatar}
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitial}>{item.profiles.username.charAt(0).toUpperCase()}</Text>
                </View>
              )}
            </View>
            <View>
              <Text style={styles.username}>{item.profiles.username}</Text>
              <Text style={styles.timestamp}>{new Date(item.created_at).toLocaleDateString()}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.moreButton} onPress={() => handleMoreOptions(item)}>
            <Ionicons name="ellipsis-horizontal" size={20} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Image Card */}
        <View style={styles.imageCard}>
          <Image
            source={{ uri: item.image_url }}
            style={styles.postImage}
            contentFit="cover"
            transition={500}
          />
        </View>

        {/* Footer */}
        <View style={styles.postFooter}>
          <View style={styles.interactionBar}>
            <View style={styles.leftActions}>
              <TouchableOpacity onPress={() => handleLike(item.id)} style={styles.actionBtn}>
                <Ionicons name={isLiked ? "heart" : "heart-outline"} size={26} color={isLiked ? "#FF3B30" : "#000"} />
                <Text style={styles.actionCount}>{item.likes.length}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setActiveCommentPost(item.id)} style={styles.actionBtn}>
                <Ionicons name="chatbubble-outline" size={24} color="#000" />
                <Text style={styles.actionCount}>{item.comments.length}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => handleShare(item)} style={styles.shareBtn}>
              <Ionicons name="paper-plane-outline" size={24} color="#000" />
            </TouchableOpacity>
          </View>

          {item.caption && (
            <View style={styles.captionArea}>
              <Text style={styles.captionText}>
                <Text style={styles.captionUsername}>{item.profiles.username}</Text> {item.caption}
              </Text>
            </View>
          )}
          
          {item.comments.length > 0 && (
            <TouchableOpacity onPress={() => setActiveCommentPost(item.id)} style={styles.commentPreview}>
              <Text style={styles.viewCommentsText}>
                View all {item.comments.length} comments
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    );
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.container}>
      {/* Custom Header with Profile Icon */}
      <View style={styles.screenHeader}>
        <Text style={styles.screenTitle}>BE REAL.</Text>
        <TouchableOpacity 
          style={styles.profileHeaderIcon}
          onPress={() => router.push("/(tabs)/profile")}
        >
          {user?.profile_image_url ? (
            <Image source={{ uri: user.profile_image_url }} style={styles.headerAvatar} />
          ) : (
            <Ionicons name="person-circle-outline" size={32} color="#000" />
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#000" />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />

      <Modal visible={!!activeCommentPost} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.commentModal}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeaderContent}>
                <Text style={styles.modalTitle}>Comments</Text>
                <TouchableOpacity onPress={() => setActiveCommentPost(null)}>
                  <Ionicons name="close-circle" size={28} color="#E0E0E0" />
                </TouchableOpacity>
              </View>
            </View>
            
            <View style={styles.commentInputContainer}>
              <TextInput
                style={styles.modalInput}
                placeholder="Add a comment..."
                placeholderTextColor="#999"
                value={newComment}
                onChangeText={setNewComment}
                autoFocus
                multiline
              />
              <TouchableOpacity 
                style={[styles.sendBtn, !newComment.trim() && styles.sendBtnDisabled]} 
                onPress={handlePostComment}
                disabled={!newComment.trim()}
              >
                <Ionicons name="arrow-up" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  screenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0'
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: -1.5,
  },
  profileHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center'
  },
  headerAvatar: {
    width: '100%',
    height: '100%'
  },
  list: { paddingBottom: 120, paddingTop: 10 },
  postCard: { 
    marginBottom: 32,
    backgroundColor: '#fff',
  },
  postHeader: { 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "space-between", 
    paddingHorizontal: 16,
    paddingVertical: 12 
  },
  userInfo: { flexDirection: "row", alignItems: "center" },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#F0F0F0',
    overflow: 'hidden'
  },
  avatar: { width: '100%', height: '100%' },
  avatarPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 16, fontWeight: '800', color: '#999' },
  username: { fontSize: 15, fontWeight: "900", letterSpacing: -0.3 },
  timestamp: { fontSize: 11, color: "#AAA", fontWeight: '600', marginTop: 1 },
  moreButton: { padding: 4 },
  imageCard: {
    marginHorizontal: 16,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#F9F9F9',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  postImage: { width: '100%', aspectRatio: 1 },
  postFooter: { paddingHorizontal: 20, paddingTop: 16 },
  interactionBar: { 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "space-between",
    marginBottom: 12
  },
  leftActions: { flexDirection: 'row', alignItems: 'center' },
  actionBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginRight: 20,
    backgroundColor: '#F8F8F8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12
  },
  actionCount: { marginLeft: 6, fontSize: 14, fontWeight: '700' },
  shareBtn: { 
    backgroundColor: '#F8F8F8',
    padding: 8,
    borderRadius: 12
  },
  captionArea: { marginBottom: 8 },
  captionText: { fontSize: 15, lineHeight: 20, color: '#222' },
  captionUsername: { fontWeight: "900" },
  commentPreview: { marginTop: 4 },
  viewCommentsText: { fontSize: 14, color: "#999", fontWeight: '600' },
  
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  commentModal: { 
    backgroundColor: "#fff", 
    borderTopLeftRadius: 32, 
    borderTopRightRadius: 32, 
    padding: 24, 
    paddingBottom: Platform.OS === 'ios' ? 40 : 24 
  },
  modalHeader: { alignItems: 'center', marginBottom: 20 },
  modalHandle: { width: 40, height: 4, backgroundColor: '#E0E0E0', borderRadius: 2, marginBottom: 20 },
  modalHeaderContent: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    width: '100%' 
  },
  modalTitle: { fontSize: 20, fontWeight: "900", letterSpacing: -0.5 },
  commentInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalInput: { flex: 1, fontSize: 16, color: '#000', maxHeight: 100 },
  sendBtn: { 
    backgroundColor: "#000", 
    width: 40, 
    height: 40, 
    borderRadius: 20, 
    justifyContent: "center", 
    alignItems: "center",
    marginLeft: 12
  },
  sendBtnDisabled: { backgroundColor: '#CCC' },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
});
