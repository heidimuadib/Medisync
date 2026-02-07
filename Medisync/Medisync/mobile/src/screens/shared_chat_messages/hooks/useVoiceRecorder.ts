import { useState, useCallback, useRef } from 'react';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { getApiUrl } from '../../../utils/networkConfig';

export const useVoiceRecorder = (token: string | undefined, onAudioSent: (audioUrl: string) => void) => {
    const [recording, setRecording] = useState<Audio.Recording | null>(null);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingDuration, setRecordingDuration] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    const timerRef = useRef<any>(null);

    const startRecording = async () => {
        try {
            console.log('🎙️ Starting recording...');
            const permission = await Audio.requestPermissionsAsync();

            if (permission.status !== 'granted') {
                console.warn('⚠️ Permission to access microphone was denied');
                return;
            }

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            const { recording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );

            setRecording(recording);
            setIsRecording(true);
            setRecordingDuration(0);

            timerRef.current = setInterval(() => {
                setRecordingDuration((prev) => prev + 1);
            }, 1000);
        } catch (err) {
            console.error('Failed to start recording', err);
        }
    };

    const stopRecording = async () => {
        console.log('🎙️ Stopping recording...');
        if (!recording) return;

        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);

        try {
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();
            setRecording(null);

            if (uri) {
                await handleAudioUpload(uri);
            }
        } catch (error) {
            console.error('Failed to stop recording', error);
        }
    };

    const cancelRecording = async () => {
        console.log('🎙️ Canceling recording...');
        if (!recording) return;

        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);

        try {
            await recording.stopAndUnloadAsync();
            setRecording(null);
        } catch (error) {
            console.error('Failed to cancel recording', error);
        }
    };

    const handleAudioUpload = async (uri: string) => {
        if (!token) {
            console.error('No token available for upload');
            return;
        }

        setIsUploading(true);
        try {
            const formData = new FormData();
            const filename = uri.split('/').pop() || 'recording.m4a';

            // @ts-ignore
            formData.append('audio', {
                uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
                name: filename,
                type: 'audio/m4a',
            });

            // Get dynamic base URL but remove potentially incorrect hardcoded IP logic
            // We need a cleaner way to just "get api base"
            // The getApiUrl function already returns the full path including /api
            const uploadEndpoint = getApiUrl('/chat/upload-audio');

            console.log('🎙️ Uploading to:', uploadEndpoint);

            const response = await fetch(uploadEndpoint, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data',
                },
                body: formData,
            });

            const data = await response.json();
            if (data.audioUrl) {
                onAudioSent(data.audioUrl);
            } else {
                console.error('Upload failed:', data.message);
            }
        } catch (error) {
            console.error('Error uploading audio:', error);
        } finally {
            setIsUploading(false);
        }
    };

    return {
        isRecording,
        recordingDuration,
        isUploading,
        startRecording,
        stopRecording,
        cancelRecording,
    };
};
