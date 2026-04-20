import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./_context/AuthContext";

function RootLayoutNav() {
  const { session, isLoading, user } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isLoading || !isMounted) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!session && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (session && inAuthGroup) {
      // Allow user to stay in onboarding if they are already there (for editing)
      const isCurrentlyOnboarding = segments[1] === "onboarding";
      
      if (user?.onboarding_completed && !isCurrentlyOnboarding) {
        router.replace("/(tabs)");
      } else if (!user?.onboarding_completed) {
        router.replace("/(auth)/onboarding");
      }
    }
  }, [session, isLoading, segments, user?.onboarding_completed, isMounted]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}
