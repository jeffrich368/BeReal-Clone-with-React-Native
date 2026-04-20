import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from "./client";

/**
 * Manual base64 to ArrayBuffer conversion for maximum compatibility
 */
function base64ToArrayBuffer(base64: string) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i;
  }

  const len = base64.length;
  let bufferLength = len * 0.75;
  if (base64[len - 1] === '=') bufferLength--;
  if (base64[len - 2] === '=') bufferLength--;

  const arrayBuffer = new ArrayBuffer(bufferLength);
  const bytes = new Uint8Array(arrayBuffer);

  for (let i = 0, j = 0; i < len; i += 4, j += 3) {
    const encoded1 = lookup[base64.charCodeAt(i)];
    const encoded2 = lookup[base64.charCodeAt(i + 1)];
    const encoded3 = lookup[base64.charCodeAt(i + 2)];
    const encoded4 = lookup[base64.charCodeAt(i + 3)];

    bytes[j] = (encoded1 << 2) | (encoded2 >> 4);
    bytes[j + 1] = ((encoded2 & 15) << 4) | (encoded3 >> 2);
    bytes[j + 2] = ((encoded3 & 3) << 6) | (encoded4 & 63);
  }

  return arrayBuffer;
}

export const uploadProfileImage = async (userId: string, imageUri: string) => {
  try {
    const fileExt = imageUri.split('.').pop() || 'jpg';
    const fileName = `${userId}/${Math.random()}.${fileExt}`;
    const filePath = `avatars/${fileName}`;

    // Use string literal 'base64' to avoid EncodingType undefined error
    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: 'base64',
    });
    
    const arrayBuffer = base64ToArrayBuffer(base64);
    
    const { error } = await supabase.storage
      .from("profiles")
      .upload(filePath, arrayBuffer, {
        contentType: `image/${fileExt}`,
        upsert: true,
      });

    if (error) throw error;

    const { data: urlData } = supabase.storage
      .from("profiles")
      .getPublicUrl(filePath);

    return urlData.publicUrl;
  } catch (error) {
    console.error("Error uploading profile image:", error);
    throw error;
  }
};

export const uploadPostImage = async (userId: string, imageUri: string) => {
  try {
    const fileExt = imageUri.split('.').pop() || 'jpg';
    const fileName = `${userId}/${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;

    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: 'base64',
    });
    
    const arrayBuffer = base64ToArrayBuffer(base64);
    
    const { error } = await supabase.storage
      .from("posts")
      .upload(filePath, arrayBuffer, {
        contentType: `image/${fileExt}`,
        upsert: true,
      });

    if (error) throw error;

    const { data: urlData } = supabase.storage
      .from("posts")
      .getPublicUrl(filePath);

    return urlData.publicUrl;
  } catch (error) {
    console.error("Error uploading post image:", error);
    throw error;
  }
};
