import { useState } from 'react';
import { Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { uploadChatDocument } from '../services/image-upload.service';

export const useFilePicker = (
    token: string | undefined,
    onFileSelect: (fileUrl: string, fileName: string) => void
) => {
    const [uploading, setUploading] = useState(false);

    const pickDocument = async () => {
        try {
            if (!token) {
                console.error('❌ pickDocument: No authentication token found');
                Alert.alert('Error', 'Authentication required');
                return;
            }

            const result = await DocumentPicker.getDocumentAsync({
                type: '*/*', // Allow all file types
                copyToCacheDirectory: true,
            });

            if (!result.canceled && result.assets && result.assets[0]) {
                const file = result.assets[0];
                setUploading(true);

                try {
                    const { fileUrl, fileName } = await uploadChatDocument(
                        file.uri,
                        file.name || 'document',
                        token
                    );
                    onFileSelect(fileUrl, fileName);
                } catch (error: any) {
                    console.error('❌ pickDocument: Upload failed!', {
                        msg: error.message,
                        status: error.response?.status,
                        data: error.response?.data
                    });
                    Alert.alert('Error', `Failed to upload document: ${error.response?.data?.message || error.message}`);
                } finally {
                    setUploading(false);
                }
            }
        } catch (error: any) {
            console.error('❌ pickDocument: Picking failed!', error);
            Alert.alert('Error', `Failed to select document: ${error.message}`);
        }
    };

    return {
        pickDocument,
        uploadingFile: uploading,
    };
};
