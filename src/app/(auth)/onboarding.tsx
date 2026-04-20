import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState, useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../_context/AuthContext";
import { supabase } from "../_lib/supabase/client";
import { uploadProfileImage } from "../_lib/supabase/storage";
import { Ionicons } from "@expo/vector-icons";

export default function OnboardingScreen() {
  const { user, session, isLoading, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [username, setUsername] = useState(user?.username || "");
  const [image, setImage] = useState<string | null>(user?.profile_image_url || null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  // Populate fields when user data is available
  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setUsername(user.username || "");
      setImage(user.profile_image_url || null);
    }
  }, [user]);

  useEffect(() => {
    if (!isLoading && !session) {
      router.replace("/(auth)/login");
    }
  }, [session, isLoading]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Denied", "Need access to photos.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) setImage(result.assets[0].uri);
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Denied", "Need camera access.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) setImage(result.assets[0].uri);
  };

  const showImagePicker = () => {
    Alert.alert("Profile Picture", "How would you like to add your photo?", [
      { text: "Take Photo", onPress: takePhoto },
      { text: "Choose from Library", onPress: pickImage },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleCompleteProfile = async () => {
    if (!name || !username) {
      Alert.alert("Missing Info", "Please fill in all fields.");
      return;
    }

    const userId = session?.user?.id;
    if (!userId) {
      Alert.alert("Error", "Session not found.");
      router.replace("/(auth)/login");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Check if username exists (excluding current user)
      const { data: existingUser, error: fetchError } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", username)
        .neq("id", userId)
        .maybeSingle();

      if (existingUser) {
        Alert.alert("Error", "Username is already taken.");
        setIsSubmitting(false);
        return;
      }

      // 2. Upload image if it's a new local URI
      let profileImageUrl = image;
      if (image && image.startsWith('file://')) {
        try {
          profileImageUrl = await uploadProfileImage(userId, image);
        } catch (uploadErr) {
          console.error("Upload error:", uploadErr);
        }
      }

      // 3. Update profile
      await updateUser({
        name,
        username,
        profile_image_url: profileImageUrl || undefined,
        onboarding_completed: true,
      });

      router.replace("/(tabs)");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to update profile.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    );
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Back Button for Edit Mode */}
          {user?.onboarding_completed && (
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color="#000" />
            </TouchableOpacity>
          )}

          <View style={styles.header}>
            <Text style={styles.title}>
              {user?.onboarding_completed ? "Edit Profile" : "Complete Profile"}
            </Text>
            <Text style={styles.subtitle}>
              Keep your details fresh and updated
            </Text>
          </View>

          <View style={styles.avatarSection}>
            <TouchableOpacity style={styles.avatarWrapper} onPress={showImagePicker}>
              {image ? (
                <Image source={{ uri: image }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="camera" size={32} color="#AAA" />
                </View>
              )}
              <View style={styles.editBadge}>
                <Ionicons name="pencil" size={14} color="#fff" />
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>FULL NAME</Text>
              <TextInput
                placeholder="Enter your name"
                placeholderTextColor="#BBB"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                style={styles.input}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>USERNAME</Text>
              <TextInput
                placeholder="Enter username"
                placeholderTextColor="#BBB"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />
            </View>

            <TouchableOpacity
              style={[styles.saveBtn, (!name || !username) && styles.btnDisabled]}
              onPress={handleCompleteProfile}
              disabled={isSubmitting || !name || !username}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveBtnText}>
                  {user?.onboarding_completed ? "SAVE CHANGES" : "GET STARTED"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: '#fff' },
  scrollContent: { padding: 24, paddingBottom: 100 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', marginBottom: 20 },
  header: { marginBottom: 40 },
  title: { fontSize: 32, fontWeight: "900", letterSpacing: -1 },
  subtitle: { fontSize: 16, color: "#999", marginTop: 4, fontWeight: '500' },
  avatarSection: { alignItems: 'center', marginBottom: 40 },
  avatarWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEE',
    position: 'relative'
  },
  avatarImage: { width: 120, height: 120, borderRadius: 60 },
  avatarPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  editBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: '#000',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff'
  },
  form: { gap: 24 },
  inputGroup: { gap: 8 },
  inputLabel: { fontSize: 12, fontWeight: '900', color: '#BBB', letterSpacing: 1 },
  input: {
    backgroundColor: "#F9F9F9",
    borderRadius: 16,
    padding: 18,
    fontSize: 16,
    fontWeight: '600',
    color: "#000",
    borderWidth: 1,
    borderColor: "#F0F0F0",
  },
  saveBtn: {
    backgroundColor: "#000",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 4
  },
  btnDisabled: { backgroundColor: "#CCC" },
  saveBtnText: { color: "#fff", fontSize: 16, fontWeight: "900", letterSpacing: 1 },
});
