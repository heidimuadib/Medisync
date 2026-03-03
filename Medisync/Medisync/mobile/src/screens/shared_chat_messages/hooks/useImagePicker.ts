import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Alert, Platform } from 'react-native';
import { uploadChatImage, uploadChatDocument } from '../services/image-upload.service';

export const useImagePicker = (
  token: string | undefined,
  onImageSent: (imageUrl: string) => void,
  onFileSent: (fileUrl: string, fileName: string) => void,
  onVideoSent?: (videoUrl: string) => void
) => {
  const [uploading, setUploading] = useState(false);

  const requestPermissions = async () => {
    if (Platform.OS === 'web') return true;

    const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
    const libraryPermission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (cameraPermission.status !== 'granted' || libraryPermission.status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'We need camera and photo library access to send images.'
      );
      return false;
    }

    return true;
  };

  const pickImageFromCamera = async () => {
    try {
      const hasPermission = await requestPermissions();
      if (!hasPermission) return;

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false,
        quality: 0.7,
        videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
        videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
        videoMaxDuration: 60,
      });

      if (!result.canceled && result.assets[0]) {
        await handleImageUpload(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image from camera:', error);
      Alert.alert('Error', 'Failed to capture image');
    }
  };

  const pickImageFromGallery = async () => {
    try {
      const hasPermission = await requestPermissions();
      if (!hasPermission) return;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'], // Support both images and videos
        allowsEditing: false,
        quality: 0.7,
        videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
        videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
        videoMaxDuration: 60,
      });

      if (!result.canceled && result.assets[0]) {
        await handleImageUpload(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image from gallery:', error);
      Alert.alert('Error', 'Failed to select image');
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*', // Allow all file types
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        await handleFileUpload(result.assets[0].uri, result.assets[0].name);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to select document');
    }
  };

  const handleFileUpload = async (fileUri: string, fileName: string) => {
    if (!token) {
      console.error('❌ handleFileUpload: No authentication token found');
      Alert.alert('Error', 'Authentication required');
      return;
    }

    setUploading(true);
    try {
      const { fileUrl, fileName: uploadedName } = await uploadChatDocument(fileUri, fileName, token);
      onFileSent(fileUrl, uploadedName);
    } catch (error) {
      console.error('Error uploading document:', error);
      Alert.alert('Error', 'Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  const handleImageUpload = async (imageUri: string) => {
    if (!token) {
      console.error('❌ handleImageUpload: No authentication token found');
      Alert.alert('Error', 'Authentication required');
      return;
    }

    setUploading(true);
    try {
      const result = await uploadChatImage(imageUri, token);
      if (result.videoUrl && onVideoSent) {
        onVideoSent(result.videoUrl);
      } else if (result.videoUrl) {
        onImageSent(result.videoUrl); // Fallback
      } else if (result.imageUrl) {
        onImageSent(result.imageUrl);
      }
    } catch (error) {
      console.error('Error uploading media:', error);
      Alert.alert('Error', 'Failed to upload media');
    } finally {
      setUploading(false);
    }
  };

  const showImageOptions = () => {
    if (Platform.OS === 'web') {
      pickImageFromGallery();
      return;
    }

    Alert.alert(
      'Choose Source',
      'Would you like to take a photo/video or choose from your gallery?',
      [
        {
          text: 'Camera',
          onPress: pickImageFromCamera,
        },
        {
          text: 'Gallery',
          onPress: pickImageFromGallery,
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ],
      { cancelable: true }
    );
  };

  return {
    uploading,
    pickImageFromCamera,
    pickImageFromGallery,
    pickDocument,
    showImageOptions,
  };
};
