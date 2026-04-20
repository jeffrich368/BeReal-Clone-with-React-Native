import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "../_lib/supabase/client";
import { Session } from "@supabase/supabase-js";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  username: string;
  profile_image_url?: string;
  onboarding_completed?: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  session: Session | null;
  isLoading: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  updateUser: (userData: Partial<UserProfile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProfile = async (userId: string, email: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 is 'no rows found', which is expected for new users
        console.error("Error fetching profile:", error);
      }

      if (data) {
        setUser({
          id: userId,
          email: email,
          name: data.name || "",
          username: data.username || "",
          profile_image_url: data.profile_image_url,
          onboarding_completed: data.onboarding_completed,
        });
      } else {
        // New user or no profile yet
        setUser({
          id: userId,
          email: email,
          name: "",
          username: "",
        });
      }
    } catch (err) {
      console.error("Unexpected error fetching profile:", err);
    }
  };

  const refreshProfile = async () => {
    if (session?.user) {
      await fetchProfile(session.user.id, session.user.email || "");
    }
  };

  useEffect(() => {
    const initializeAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      setSession(session);
      if (session?.user) {
        await fetchProfile(session.user.id, session.user.email || "");
      }
      setIsLoading(false);
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      if (session?.user) {
        await fetchProfile(session.user.id, session.user.email || "");
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string) => {
    const { error, data } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw error;
    
    // session might be null if email confirmation is required
    if (data.session) {
        setSession(data.session);
    }
  };

  const updateUserProfile = async (userData: Partial<UserProfile>) => {
    const userId = session?.user?.id;
    if (!userId) {
      console.error("updateUserProfile: No active session found");
      throw new Error("No active user session");
    }

    try {
      console.log("Upserting profile for user:", userId);
      const { error } = await supabase
        .from("profiles")
        .upsert({
          id: userId,
          ...userData,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'id'
        });

      if (error) {
        console.error("Supabase upsert error:", error);
        throw error;
      }

      await refreshProfile();
    } catch (error: any) {
      console.error("Error in updateUserProfile:", error.message || error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{ 
        user, 
        session,
        isLoading, 
        signUp, 
        updateUser: updateUserProfile,
        refreshProfile 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used inside the AuthProvider");
  }
  return context;
};
