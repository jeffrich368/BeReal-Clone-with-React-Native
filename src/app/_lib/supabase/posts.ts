import { supabase } from "./client";

export interface Post {
  id: string;
  user_id: string;
  image_url: string;
  caption: string;
  created_at: string;
  profiles: {
    username: string;
    profile_image_url: string;
  };
  likes: { user_id: string }[];
  comments: {
    id: string;
    content: string;
    created_at: string;
    profiles: { username: string };
  }[];
}

export const fetchPosts = async () => {
  try {
    const { data: posts, error: postsError } = await supabase
      .from("posts")
      .select(`
        *,
        profiles:user_id (
          username,
          profile_image_url
        )
      `)
      .order("created_at", { ascending: false });

    if (postsError) throw postsError;

    // Use NEW table names
    const [likesRes, commentsRes] = await Promise.all([
      supabase.from("post_likes").select("post_id, user_id"),
      supabase.from("post_comments").select(`
        id,
        post_id,
        content,
        created_at,
        profiles:user_id (username)
      `)
    ]);

    const mergedPosts = posts.map((post: any) => ({
      ...post,
      likes: likesRes.data?.filter(l => l.post_id === post.id) || [],
      comments: commentsRes.data?.filter(c => c.post_id === post.id) || [],
    }));

    return mergedPosts as Post[];
  } catch (error) {
    console.error("Error in fetchPosts:", error);
    throw error;
  }
};

export const createPost = async (userId: string, imageUrl: string, caption: string) => {
  const { data, error } = await supabase
    .from("posts")
    .insert({
      user_id: userId,
      image_url: imageUrl,
      caption: caption,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const deletePost = async (postId: string) => {
  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("id", postId);

  if (error) {
    console.error("Error deleting post:", error);
    throw error;
  }
};
