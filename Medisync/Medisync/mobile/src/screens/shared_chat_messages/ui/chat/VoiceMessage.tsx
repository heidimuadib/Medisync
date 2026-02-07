import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';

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

    useEffect(() => {
        return sound
            ? () => {
                sound.unloadAsync();
            }
            : undefined;
    }, [sound]);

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
        console.log('VoiceMessage: Play/Pause clicked. URI:', uri);
        try {
            if (sound) {
                if (isPlaying) {
                    console.log('VoiceMessage: Pausing');
                    await sound.pauseAsync();
                    setIsPlaying(false);
                } else {
                    console.log('VoiceMessage: Resuming');
                    await sound.playAsync();
                    setIsPlaying(true);
                }
            } else {
                console.log('VoiceMessage: Loading new sound from', uri);
                setIsLoading(true);
                const { sound: newSound } = await Audio.Sound.createAsync(
                    { uri },
                    { shouldPlay: true },
                    onPlaybackStatusUpdate
                );
                setSound(newSound);
                setIsPlaying(true);
                setIsLoading(false);
                console.log('VoiceMessage: Sound loaded and playing');
            }
        } catch (error) {
            console.error('Error playing sound:', error);
            setIsLoading(false);
        }
    };

    const formatTime = (millis: number) => {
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
                {/* Simple progress bar as placeholder for waveform */}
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
                <Text style={[styles.durationText, { color: mine ? 'rgba(255,255,255,0.8)' : '#666' }]}>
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
        paddingVertical: 4,
        minWidth: 150,
    },
    mine: {},
    other: {},
    playBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    waveformContainer: {
        flex: 1,
        marginLeft: 8,
        justifyContent: 'center',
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
