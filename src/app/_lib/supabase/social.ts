import { supabase } from "./client";

export const toggleLike = async (postId: string, userId: string, isLiked: boolean) => {
  if (isLiked) {
    const { error } = await supabase
      .from("post_likes")
      .delete()
      .match({ post_id: postId, user_id: userId });
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: postId, user_id: userId });
    if (error) throw error;
  }
};

export const addComment = async (postId: string, userId: string, content: string) => {
  const { data, error } = await supabase
    .from("post_comments")
    .insert({ post_id: postId, user_id: userId, content })
    .select(`*, profiles:user_id(username)`)
    .single();
  
  if (error) throw error;
  return data;
};

export const toggleFollow = async (followerId: string, followingId: string, isFollowing: boolean) => {
  if (isFollowing) {
    const { error } = await supabase
      .from("follows")
      .delete()
      .match({ follower_id: followerId, following_id: followingId });
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("follows")
      .insert({ follower_id: followerId, following_id: followingId });
    if (error) throw error;
  }
};
