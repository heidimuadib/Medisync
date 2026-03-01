import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { getBackendUrl } from '../../../../utils/networkConfig';

interface Props {
    uri: string;
    duration?: number;
    mine: boolean;
}

export default function VoiceMessage({ uri, duration, mine }: Props) {
    const [sound, setSound] = useState<Audio.Sound | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [position, setPosition] = useState(0);
    const [totalDuration, setTotalDuration] = useState(duration ? duration * 1000 : 0);
    const [isLoading, setIsLoading] = useState(false);

    const resolvedUri = useMemo(() => {
        if (!uri) return uri;
        if (uri.startsWith('http')) return uri;
        const base = getBackendUrl();
        const full = `${base}${uri.startsWith('/') ? '' : '/'}${uri}`;
        return full;
    }, [uri]);

    useEffect(() => {
        return sound
            ? () => {
                sound.unloadAsync();
            }
            : undefined;
    }, [sound]);

    // Reset player when a new audio URI arrives (fixes stale player requiring navigation back)
    useEffect(() => {
        if (sound) {
            sound.unloadAsync();
            setSound(null);
        }
        setIsPlaying(false);
        setPosition(0);
        setTotalDuration(duration ? duration * 1000 : 0);
    }, [resolvedUri, duration]);

    const onPlaybackStatusUpdate = (status: any) => {
        if (status.isLoaded) {
            setPosition(status.positionMillis);
            setTotalDuration(status.durationMillis || totalDuration);
            if (status.didJustFinish) {
                setIsPlaying(false);
                setPosition(0);
                sound?.setPositionAsync(0);
            }
        }
    };

    const playPause = async () => {
        if (!resolvedUri) {
            console.warn('[VoiceMessage] No resolved URI for playback');
            return;
        }

        try {
            // Ensure audio mode is set correctly for playback
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: false,
                playsInSilentModeIOS: true,
                staysActiveInBackground: true,
                shouldDuckAndroid: true,
                playThroughEarpieceAndroid: false, // Force loud speaker
            });

            if (sound) {
                if (isPlaying) {
                    await sound.pauseAsync();
                    setIsPlaying(false);
                } else {
                    const status = await sound.getStatusAsync();
                    if (status.isLoaded && status.positionMillis >= (status.durationMillis || 0)) {
                        await sound.setPositionAsync(0);
                    }
                    await sound.playAsync();
                    setIsPlaying(true);
                }
            } else {
                setIsLoading(true);
                console.log('[VoiceMessage] Loading sound from:', resolvedUri);

                const { sound: newSound } = await Audio.Sound.createAsync(
                    { uri: resolvedUri },
                    { shouldPlay: true },
                    onPlaybackStatusUpdate
                );

                setSound(newSound);
                setIsPlaying(true);
                setIsLoading(false);
                console.log('[VoiceMessage] Sound loaded and playing');
            }
        } catch (error) {
            console.error('[VoiceMessage] Playback error:', error);
            setIsLoading(false);
            setIsPlaying(false);
        }
    };

    const formatTime = (millis: number) => {
        if (!millis || millis < 0) return '0:00';
        const totalSeconds = millis / 1000;
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = Math.floor(totalSeconds % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    return (
        <View style={[styles.container, mine ? styles.mine : styles.other]}>
            <TouchableOpacity onPress={playPause} disabled={isLoading} style={styles.playBtn}>
                {isLoading ? (
                    <ActivityIndicator size="small" color={mine ? '#fff' : '#0084ff'} />
                ) : (
                    <Ionicons
                        name={isPlaying ? 'pause' : 'play'}
                        size={24}
                        color={mine ? '#fff' : '#0084ff'}
                    />
                )}
            </TouchableOpacity>
            <View style={styles.waveformContainer}>
                <Text style={[styles.label, { color: mine ? '#e8f2ff' : '#1f2937' }]}>Voice message</Text>
                <View style={[styles.progressBar, { backgroundColor: mine ? 'rgba(255,255,255,0.3)' : 'rgba(0,132,255,0.1)' }]}>
                    <View
                        style={[
                            styles.progressFill,
                            {
                                width: totalDuration ? `${(position / totalDuration) * 100}%` : '0%',
                                backgroundColor: mine ? '#fff' : '#0084ff',
                            },
                        ]}
                    />
                </View>
                <Text style={[styles.durationText, { color: mine ? 'rgba(255,255,255,0.9)' : '#374151' }]}>
                    {isPlaying ? formatTime(position) : formatTime(totalDuration)}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        minWidth: 170,
    },
    mine: {},
    other: {},
    playBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.06)',
    },
    waveformContainer: {
        flex: 1,
        marginLeft: 10,
        justifyContent: 'center',
    },
    label: {
        fontSize: 12,
        fontWeight: '600',
        marginBottom: 4,
    },
    progressBar: {
        height: 3,
        borderRadius: 2,
        width: '100%',
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
    },
    durationText: {
        fontSize: 10,
        marginTop: 2,
        fontWeight: '600',
    },
});
