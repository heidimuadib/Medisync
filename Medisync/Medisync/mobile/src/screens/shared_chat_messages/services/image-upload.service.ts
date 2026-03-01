import { Platform } from 'react-native';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import { getBackendUrl } from '../../../utils/networkConfig';

export const uploadChatImage = async (imageUri: string, token: string): Promise<{ imageUrl?: string, videoUrl?: string }> => {
  try {
    const formData = new FormData();

    if (Platform.OS === 'web') {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      const filename = imageUri.split('/').pop() || 'chat-image.jpg';
      formData.append('image', blob, filename);
    } else {
      const filename = imageUri.split('/').pop() || 'chat-image.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const ext = match ? match[1].toLowerCase() : 'jpg';

      let type = 'image/jpeg';
      if (['mp4', 'mov', 'avi', 'mpeg', 'webm', 'quicktime'].includes(ext)) {
        type = `video/${ext === 'mov' ? 'quicktime' : (ext === 'avi' ? 'x-msvideo' : ext)}`;
      } else if (['png', 'gif', 'webp'].includes(ext)) {
        type = `image/${ext}`;
      } else {
        type = 'image/jpeg';
      }

      formData.append('image', {
        uri: imageUri,
        name: filename,
        type,
      } as any);
    }

    const endpoint = `${getBackendUrl().replace(/\/+$/, '')}/api/chat/upload-image`;
    console.log(`📤 uploadChatImage: starting upload of ${imageUri} to ${endpoint}`);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
      },
      body: formData,
    });

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`upload failed ${response.status}: ${text}`);
    }
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`upload response not JSON: ${text}`);
    }

    if (!data.imageUrl && !data.videoUrl) {
      throw new Error('upload missing media url');
    }

    console.log('✅ uploadChatImage: upload successful', data);
    return {
      imageUrl: data.imageUrl,
      videoUrl: data.videoUrl
    };
  } catch (error: any) {
    console.error('❌ uploadChatImage: upload failed', {
      error: error?.message,
      status: error?.response?.status,
      data: error?.response?.data,
      endpoint: `${getBackendUrl().replace(/\/+$/, '')}/api/chat/upload-image`,
    });
    throw error;
  }
};

export const uploadChatDocument = async (fileUri: string, fileName: string, token: string): Promise<{ fileUrl: string, fileName: string }> => {
  try {
    const formData = new FormData();

    if (Platform.OS === 'web') {
      const response = await fetch(fileUri);
      const blob = await response.blob();
      formData.append('image', blob, fileName);
    } else {
      formData.append('image', {
        uri: fileUri,
        name: fileName,
        type: 'application/octet-stream',
      } as any);
    }

    console.log(`📤 uploadChatDocument: starting upload of ${fileName} to ${getBackendUrl()}/api/chat/upload-file`);

    let responseData;
    try {
      const response = await axios.post(`${getBackendUrl()}/api/chat/upload-file`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      responseData = response.data;
    } catch (axiosError: any) {
      if (axiosError.message === 'Network Error') {
        console.warn('⚠️ Axios Network Error, retrying with fetch...');
        // Fallback to fetch for multipart on mobile
        const fetchResponse = await fetch(`${getBackendUrl()}/api/chat/upload-file`, {
          method: 'POST',
          body: formData,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!fetchResponse.ok) {
          const text = await fetchResponse.text();
          throw new Error(`Fetch failed: ${fetchResponse.status} ${text}`);
        }
        responseData = await fetchResponse.json();
      } else {
        throw axiosError;
      }
    }

    console.log('✅ uploadChatDocument: upload successful', responseData);
    return {
      fileUrl: responseData.fileUrl,
      fileName: responseData.fileName
    };
  } catch (error: any) {
    const errorInfo = {
      message: error?.message,
      status: error?.response?.status || error?.status,
      data: error?.response?.data || error?.data,
      endpoint: `${getBackendUrl()}/api/chat/upload-file`
    };
    console.error('❌ uploadChatDocument: upload failed!', errorInfo);
    throw error;
  }
};
