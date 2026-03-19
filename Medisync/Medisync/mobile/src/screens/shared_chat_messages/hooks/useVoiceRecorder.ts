import { useState, useCallback, useRef } from 'react';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { getApiUrl, getDebugInfo } from '../../../utils/networkConfig';

export const useVoiceRecorder = (token: string | undefined, onAudioSent: (audioUrl: string, duration: number) => void) => {
    const [recording, setRecording] = useState<Audio.Recording | null>(null);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingDuration, setRecordingDuration] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    
    // Use refs to ensure we always have the latest values in async callbacks
    const timerRef = useRef<any>(null);
    const durationRef = useRef(0);
    const onAudioSentRef = useRef(onAudioSent);

    // Update refs on every render
    onAudioSentRef.current = onAudioSent;
    durationRef.current = recordingDuration;

    const startRecording = async () => {
        if (isRecording || isUploading) {
            return;
        }
        try {
            console.log('[VoiceRecorder] Starting recording...');
            
            // On web, we might need a direct browser permission check if using development servers
            if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.mediaDevices) {
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    stream.getTracks().forEach(track => track.stop());
                    console.log('[VoiceRecorder] Web mic permission confirmed');
                } catch (webErr) {
                    console.error('[VoiceRecorder] Web mic permission denied:', webErr);
                    return;
                }
            }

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

            // Recording options
            const recordingOptions = {
                ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
                web: {
                    mimeType: 'audio/webm', // Explicitly request webm for web browsers
                    bitsPerSecond: 128000,
                },
            };

            const { recording } = await Audio.Recording.createAsync(recordingOptions);

            setRecording(recording);
            setIsRecording(true);
            setRecordingDuration(0);
            durationRef.current = 0;

            timerRef.current = setInterval(() => {
                setRecordingDuration((prev) => {
                    const next = prev + 1;
                    durationRef.current = next;
                    return next;
                });
            }, 1000);
            console.log('[VoiceRecorder] Recording started');
        } catch (err) {
            console.error('[VoiceRecorder] Failed to start recording:', err);
            setIsRecording(false);
        }
    };

    const stopRecording = async () => {
        if (!recording) return;

        const finalDuration = durationRef.current;
        console.log('[VoiceRecorder] Stopping recording at duration:', finalDuration);
        
        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);

        try {
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();
            setRecording(null);

            // Reset audio mode
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: false,
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
            });

            if (uri) {
                console.log('[VoiceRecorder] Recording stopped, URI:', uri);
                await handleAudioUpload(uri, finalDuration);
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
                await new Promise(res => setTimeout(res, 500 * (i + 1)));
            }
        }
        throw lastErr;
    };

    const handleAudioUpload = async (uri: string, duration: number) => {
        console.log('[VoiceRecorder] Preparing upload for:', uri);
        let uploadToken = token;
        
        if (!uploadToken) {
            try {
                const { secureStorage } = await import('../../../utils/secureStorage');
                uploadToken = await secureStorage.getItem('access_token') || undefined;
            } catch (err) {
                console.error('[VoiceRecorder] Failed to get token from storage:', err);
            }
        }

        if (!uploadToken) {
            console.error('[VoiceRecorder] No auth token available for upload');
            return;
        }

        setIsUploading(true);
        try {
            const formData = new FormData();

            if (Platform.OS === 'web') {
                const response = await fetch(uri);
                const blob = await response.blob();
                
                // Determine extension based on type
                const ext = blob.type.includes('webm') ? 'webm' : 
                            blob.type.includes('ogg') ? 'ogg' : 
                            blob.type.includes('mp4') ? 'mp4' : 'm4a';
                const filename = `recording-${Date.now()}.${ext}`;
                
                formData.append('audio', blob, filename);
                console.log(`[VoiceRecorder] Web blob prepared: ${blob.type}, size: ${blob.size}`);
            } else {
                const filename = uri.split('/').pop() || 'recording.m4a';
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

            const baseApiUrl = getApiUrl('');
            const uploadEndpoint = getApiUrl('/chat/upload-audio');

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
                    onAudioSentRef.current(uploadedUrl, duration);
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
