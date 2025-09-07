import axios from 'axios';
import { secureStorage } from '../utils/secureStorage';
import { Platform } from 'react-native';
import { getApiUrl } from '../utils/networkConfig';

// Helper function to get full URL for profile pictures
export function getProfilePictureUrl(relativeUrl?: string): string | undefined {
  if (!relativeUrl) return undefined;
  if (relativeUrl.startsWith('http')) return relativeUrl;
  const fullUrl = `${getApiUrl('').replace('/api', '')}${relativeUrl}`;
  console.log('Profile picture URL:', { relativeUrl, fullUrl });
  return fullUrl;
}

// Helper function to get auth token
const getAuthToken = async (): Promise<string | null> => {
  if (Platform.OS === 'web') {
    return localStorage.getItem('access_token');
  }
  try {
    return await secureStorage.getItem('access_token');
  } catch (error) {
    console.warn('Failed to get token from SecureStore:', error);
    return null;
  }
};

export async function uploadProfilePicture(uri: string): Promise<{ profile_picture_url: string; user: any }> {
  const token = await getAuthToken();
  console.log('Uploading profile picture:', { uri: uri.substring(0, 50) + '...', hasToken: !!token });

  let formData: FormData;
  let filename: string;
  let mimeType: string;

  if (uri.startsWith('data:')) {
    // Handle data URL (web)
    const response = await fetch(uri);
    const blob = await response.blob();
    filename = `avatar_${Date.now()}.${blob.type.split('/')[1] || 'jpg'}`;
    mimeType = blob.type;
    
    formData = new FormData();
    formData.append('avatar', blob, filename);
  } else {
    // Handle file URI (mobile)
    filename = uri.split('/').pop() || `avatar_${Date.now()}.jpg`;
    const match = /\.([a-zA-Z0-9]+)$/.exec(filename || '');
    const ext = (match?.[1] || 'jpg').toLowerCase();
    mimeType = ext === 'png' ? 'image/png' : ext === 'jpeg' ? 'image/jpeg' : ext === 'jpg' ? 'image/jpeg' : 'application/octet-stream';

    formData = new FormData();
    formData.append('avatar', {
      uri,
      name: filename,
      type: mimeType,
    } as any);
  }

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


