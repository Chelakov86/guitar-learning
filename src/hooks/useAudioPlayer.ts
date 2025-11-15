import { useEffect, useState, useRef, useCallback } from 'react';
import { AudioPlayer, type AudioPlayerState } from '../services/audioPlayer';

/**
 * React hook for managing audio player state
 * @param trackUrl URL of the backing track to load
 */
export function useAudioPlayer(trackUrl: string | null) {
  const [state, setState] = useState<AudioPlayerState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    playbackRate: 1.0,
    isLoading: false,
    error: null,
  });

  const playerRef = useRef<AudioPlayer | null>(null);

  // Initialize player
  useEffect(() => {
    if (!trackUrl) {
      return;
    }

    const player = new AudioPlayer();
    playerRef.current = player;

    // Subscribe to state changes
    const unsubscribe = player.subscribe((newState) => {
      setState(newState);
    });

    // Load track
    player.loadTrack(trackUrl).catch((error) => {
      console.error('Failed to load track:', error);
    });

    return () => {
      unsubscribe();
      player.cleanup();
      playerRef.current = null;
    };
  }, [trackUrl]);

  const play = useCallback(() => {
    playerRef.current?.play();
  }, []);

  const pause = useCallback(() => {
    playerRef.current?.pause();
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    playerRef.current?.setPlaybackRate(rate);
  }, []);

  const seekTo = useCallback((seconds: number) => {
    playerRef.current?.seekTo(seconds);
  }, []);

  const setLoopSection = useCallback((startTime: number, endTime: number | null) => {
    playerRef.current?.setLoopSection(startTime, endTime || 0);
  }, []);

  const muteLeadGuitar = useCallback((mute: boolean) => {
    playerRef.current?.muteLeadGuitar(mute);
  }, []);

  const muteMetronome = useCallback((mute: boolean) => {
    playerRef.current?.muteMetronome(mute);
  }, []);

  const setLeadGuitarVolume = useCallback((volume: number) => {
    playerRef.current?.setLeadGuitarVolume(volume);
  }, []);

  const setMetronomeVolume = useCallback((volume: number) => {
    playerRef.current?.setMetronomeVolume(volume);
  }, []);

  return {
    ...state,
    play,
    pause,
    setPlaybackRate,
    seekTo,
    setLoopSection,
    muteLeadGuitar,
    muteMetronome,
    setLeadGuitarVolume,
    setMetronomeVolume,
  };
}

