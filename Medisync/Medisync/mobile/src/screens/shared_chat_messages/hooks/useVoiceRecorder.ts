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
            const permission = await Audio.requestPermissionsAsync();

            if (permission.status !== 'granted') {
                console.warn('⚠️ Permission to access microphone was denied');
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
        } catch (err) {
        }
    };

    const stopRecording = async () => {
        if (!recording) return;

        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);

        try {
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();
            setRecording(null);
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: false,
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
            });

            if (uri) {
                // Allow file to finalize and ensure it exists with some bytes before uploading
                await new Promise(res => setTimeout(res, 250));
                const info = await FileSystem.getInfoAsync(uri) as FileSystem.FileInfo;
                const size = info && (info as any).exists ? ((info as any).size ?? 0) : 0;
                if (!info.exists || size < 1500) {
                    throw new Error(`Audio file not ready. exists=${info.exists} size=${size}`);
                }
                await handleAudioUpload(uri);
            }
        } catch (error) {
        }
    };

    const cancelRecording = async () => {
        if (!recording) return;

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
        } catch (error) {
        }
    };

    const uploadWithRetry = async <T>(fn: () => Promise<T>, tries = 2) => {
        let lastErr: any;
        for (let i = 0; i < tries; i++) {
            try {
                return await fn();
            } catch (e) {
                lastErr = e;
                await new Promise(res => setTimeout(res, 400 * (i + 1)));
            }
        }
        throw lastErr;
    };

    const handleAudioUpload = async (uri: string) => {
        let uploadToken = token;
        if (!uploadToken) {
            try {
                const { secureStorage } = await import('../../../utils/secureStorage');
                uploadToken = await secureStorage.getItem('access_token') || undefined;
            } catch (err) {
            }
            if (!uploadToken) {
                setIsUploading(false);
                await Audio.setAudioModeAsync({
                    allowsRecordingIOS: false,
                    playsInSilentModeIOS: true,
                    staysActiveInBackground: false,
                });
                return;
            }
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

            // Get dynamic base URL and hard-normalize any typo variants to the correct upload-audio endpoint
            let uploadEndpoint = getApiUrl('/chat/upload-audio');
            uploadEndpoint = uploadEndpoint
                .replace('upload-aaudio', 'upload-audio')
                .replace('upload-auudio', 'upload-audio')
                .replace('/cchat/', '/chat/');

            const debugInfo = getDebugInfo();

            await uploadWithRetry(async () => {
                const response = await fetch(uploadEndpoint, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${uploadToken}`,
                        'Content-Type': 'multipart/form-data',
                    },
                    body: formData,
                });

                const text = await response.text();
                if (!response.ok) {
                    throw new Error(`upload failed: ${response.status}`);
                }
                let data: any = {};
                try {
                    data = text ? JSON.parse(text) : {};
                } catch (jsonErr) {
                    throw new Error(`upload response not JSON`);
                }
                const uploadedUrl = data.audioUrl || data.audio_url || data.url;
                if (uploadedUrl) {
                    onAudioSent(uploadedUrl);
                } else {
                    throw new Error('upload missing audio url');
                }
            });
        } catch (error: any) {
            
        } finally {
            setIsUploading(false);
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: false,
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
            });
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
