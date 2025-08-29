import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { getApiUrl } from '../utils/networkConfig';

// Helper function to get full URL for profile pictures
export function getProfilePictureUrl(relativeUrl?: string): string | undefined {
  if (!relativeUrl) return undefined;
  if (relativeUrl.startsWith('http')) return relativeUrl;
  const fullUrl = `${getApiUrl('').replace('/api', '')}${relativeUrl}`;
  console.log('Profile picture URL:', { relativeUrl, fullUrl });
  return fullUrl;
}

export async function uploadProfilePicture(uri: string): Promise<{ profile_picture_url: string; user: any }> {
  const token = await SecureStore.getItemAsync('access_token');
  console.log('Uploading profile picture:', { uri, hasToken: !!token });

  // Infer filename and mime type
  const filename = uri.split('/').pop() || `avatar_${Date.now()}.jpg`;
  const match = /\.([a-zA-Z0-9]+)$/.exec(filename || '');
  const ext = (match?.[1] || 'jpg').toLowerCase();
  const mimeType = ext === 'png' ? 'image/png' : ext === 'jpeg' ? 'image/jpeg' : ext === 'jpg' ? 'image/jpeg' : 'application/octet-stream';

  const formData = new FormData();
  formData.append('avatar', {
    uri,
    name: filename,
    type: mimeType,
  } as any);

  const uploadUrl = getApiUrl('/users/me/profile-picture');
  console.log('Upload URL:', uploadUrl);

  const response = await axios.post(uploadUrl, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  console.log('Upload response:', response.data);
  return response.data as { profile_picture_url: string; user: any };
}


