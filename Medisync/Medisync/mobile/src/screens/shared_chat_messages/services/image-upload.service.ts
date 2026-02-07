import axios from 'axios';
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { getBackendUrl } from '../../../utils/networkConfig';

export const uploadChatImage = async (imageUri: string, token: string): Promise<string> => {
  try {
    const formData = new FormData();

    if (Platform.OS === 'web') {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      formData.append('image', blob, 'chat-image.jpg');
    } else {
      const filename = imageUri.split('/').pop() || 'chat-image.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      formData.append('image', {
        uri: imageUri,
        name: filename,
        type,
      } as any);
    }

    console.log(`📤 uploadChatImage: starting upload of ${imageUri} to ${getBackendUrl()}/api/chat/upload-image`);
    const response = await axios.post(`${getBackendUrl()}/api/chat/upload-image`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    console.log('✅ uploadChatImage: upload successful', response.data);
    return response.data.imageUrl;
  } catch (error: any) {
    console.error('❌ uploadChatImage: upload failed', {
      error: error?.message,
      status: error?.response?.status,
      data: error?.response?.data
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
