import { useState, useCallback, useRef } from 'react';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { getApiUrl, getDebugInfo } from '../../../utils/networkConfig';

export const useVoiceRecorder = (token: string | undefined, onAudioSent: (audioUrl: string) => void) => {
    const [recording, setRecording] = useState<Audio.Recording | null>(null);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingDuration, setRecordingDuration] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    const timerRef = useRef<any>(null);

    const startRecording = async () => {
        if (isRecording || isUploading) {
            return;
        }
        try {
            console.log('[VoiceRecorder] Starting recording...');
            const permission = await Audio.requestPermissionsAsync();

            if (permission.status !== 'granted') {
                console.warn('[VoiceRecorder] Permission to access microphone was denied');
                return;
            }

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
                shouldDuckAndroid: true,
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
            console.log('[VoiceRecorder] Recording started');
        } catch (err) {
            console.error('[VoiceRecorder] Failed to start recording:', err);
        }
    };

    const stopRecording = async () => {
        if (!recording) return;

        console.log('[VoiceRecorder] Stopping recording...');
        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);

        try {
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();
            setRecording(null);

            // Reset audio mode for normal use
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: false,
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
            });

            if (uri) {
                console.log('[VoiceRecorder] Recording stopped, URI:', uri);
                
                // On web, we skip the FileSystem info check as it's not available
                if (Platform.OS !== 'web') {
                    // Allow file to finalize and ensure it exists with some bytes before uploading
                    await new Promise(res => setTimeout(res, 250));

                    try {
                        const info = await FileSystem.getInfoAsync(uri);
                        const size = info.exists ? (info.size ?? 0) : 0;

                        if (!info.exists || size < 100) { 
                            throw new Error(`Audio file not ready or empty. exists=${info.exists} size=${size}`);
                        }
                        console.log(`[VoiceRecorder] File ready for upload. Size: ${size} bytes`);
                    } catch (fsErr) {
                        console.warn('[VoiceRecorder] FileSystem info check failed:', fsErr);
                    }
                }

                await handleAudioUpload(uri);
            }
        } catch (error) {
            console.error('[VoiceRecorder] Error stopping recording:', error);
        }
    };

    const cancelRecording = async () => {
        if (!recording) return;

        console.log('[VoiceRecorder] Cancelling recording...');
        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);

        try {
            await recording.stopAndUnloadAsync();
            setRecording(null);
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: false,
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
            });
            console.log('[VoiceRecorder] Recording cancelled');
        } catch (error) {
            console.error('[VoiceRecorder] Error cancelling recording:', error);
        }
    };

    const uploadWithRetry = async <T>(fn: () => Promise<T>, tries = 2) => {
        let lastErr: any;
        for (let i = 0; i < tries; i++) {
            try {
                return await fn();
            } catch (e) {
                lastErr = e;
                console.warn(`[VoiceRecorder] Upload attempt ${i + 1} failed, retrying...`, e);
                await new Promise(res => setTimeout(res, 400 * (i + 1)));
            }
        }
        throw lastErr;
    };

    const handleAudioUpload = async (uri: string) => {
        console.log('[VoiceRecorder] Preparing upload for:', uri);
        let uploadToken = token;
        if (!uploadToken) {
            try {
                const { secureStorage } = await import('../../../utils/secureStorage');
                uploadToken = await secureStorage.getItem('access_token') || undefined;
            } catch (err) {
                console.error('[VoiceRecorder] Failed to get token from storage:', err);
            }
            if (!uploadToken) {
                console.error('[VoiceRecorder] No auth token available for upload');
                setIsUploading(false);
                return;
            }
        }

        setIsUploading(true);
        try {
            const formData = new FormData();
            const filename = uri.split('/').pop() || 'recording.m4a';

            if (Platform.OS === 'web') {
                // On web, we must fetch the blob from the blob URI
                const response = await fetch(uri);
                const blob = await response.blob();
                formData.append('audio', blob, filename);
            } else {
                // IMPORTANT: For React Native fetch + FormData, keep the URI prefix if present
                const uploadUri = Platform.OS === 'ios' && !uri.startsWith('file://')
                    ? `file://${uri}`
                    : uri;

                // @ts-ignore
                formData.append('audio', {
                    uri: uploadUri,
                    name: filename,
                    type: 'audio/m4a',
                });
            }

            // Get dynamic base URL and hard-normalize any typo variants to the correct upload-audio endpoint
            const baseApiUrl = getApiUrl('');
            let uploadEndpoint = baseApiUrl + (baseApiUrl.endsWith('/') ? '' : '/') + 'chat/upload-audio';
            
            // Clean up any double slashes or typical typo variants
            uploadEndpoint = uploadEndpoint
                .replace(/([^:]\/)\/+/g, "$1") 
                .replace('upload-aaudio', 'upload-audio')
                .replace('upload-auudio', 'upload-audio')
                .replace('/cchat/', '/chat/');

            console.log('[VoiceRecorder] Uploading to:', uploadEndpoint);

            await uploadWithRetry(async () => {
                const response = await fetch(uploadEndpoint, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${uploadToken}`,
                    },
                    body: formData,
                });

                const text = await response.text();
                if (!response.ok) {
                    throw new Error(`Upload failed with status ${response.status}: ${text}`);
                }

                let data: any = {};
                try {
                    data = text ? JSON.parse(text) : {};
                } catch (jsonErr) {
                    throw new Error(`Upload response was not valid JSON: ${text}`);
                }

                const uploadedUrl = data.audioUrl || data.audio_url || data.url;
                if (uploadedUrl) {
                    console.log('[VoiceRecorder] Upload successful, URL:', uploadedUrl);
                    onAudioSent(uploadedUrl);
                } else {
                    throw new Error('Upload succeeded but no audio URL was returned in response');
                }
            });
        } catch (error: any) {
            console.error('[VoiceRecorder] Upload error:', error);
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
