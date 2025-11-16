/**
 * AudioPlayer service for managing backing track playback
 * Uses HTML5 Audio API for simplicity and cross-browser compatibility
 */

export interface AudioPlayerState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  isLoading: boolean;
  error: string | null;
}

export class AudioPlayer {
  private audio: HTMLAudioElement | null = null;
  private leadGuitarAudio: HTMLAudioElement | null = null;
  private metronomeAudio: HTMLAudioElement | null = null;
  private state: AudioPlayerState = {
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    playbackRate: 1.0,
    isLoading: false,
    error: null,
  };
  private stateListeners: Set<(state: AudioPlayerState) => void> = new Set();
  private loopSection: { startTime: number; endTime: number } | null = null;
  private timeUpdateInterval: number | null = null;
  // Store event handler references for proper cleanup
  private loadedMetadataHandler: (() => void) | null = null;
  private errorHandler: (() => void) | null = null;
  private endedHandler: (() => void) | null = null;

  /**
   * Load a backing track
   * @param url URL of the backing track audio file
   */
  async loadTrack(url: string): Promise<void> {
    this.setState({ isLoading: true, error: null });

    try {
      // For now, we'll use a placeholder URL since we don't have actual audio files
      // In a real implementation, this would load the actual audio file
      // For demo purposes, we'll create a silent audio element with a duration
      
      // Clean up existing audio
      this.cleanup();

      // Create main backing track audio element
      this.audio = new Audio(url);
      this.audio.preload = 'auto';
      
      // Set up event listeners - store references for proper cleanup
      this.loadedMetadataHandler = () => {
        this.setState({
          duration: this.audio?.duration || 0,
          isLoading: false,
        });
      };
      this.audio.addEventListener('loadedmetadata', this.loadedMetadataHandler);

      this.errorHandler = () => {
        this.setState({
          error: 'Failed to load audio track',
          isLoading: false,
        });
      };
      this.audio.addEventListener('error', this.errorHandler);

      this.endedHandler = () => {
        if (this.loopSection) {
          // If looping, restart from section start
          this.seekTo(this.loopSection.startTime);
          this.play();
        } else {
          this.setState({ isPlaying: false, currentTime: 0 });
        }
      };
      this.audio.addEventListener('ended', this.endedHandler);

      // Load the audio
      await this.audio.load();
      
      // Start time update interval
      this.startTimeUpdateInterval();
    } catch (error) {
      this.setState({
        error: error instanceof Error ? error.message : 'Failed to load track',
        isLoading: false,
      });
      throw error;
    }
  }

  /**
   * Load separate audio tracks for lead guitar and metronome
   * In a real implementation, these would be separate audio files
   */
  async loadLeadGuitarTrack(url: string): Promise<void> {
    try {
      this.leadGuitarAudio = new Audio(url);
      this.leadGuitarAudio.preload = 'auto';
      await this.leadGuitarAudio.load();
    } catch (error) {
      console.warn('Failed to load lead guitar track:', error);
    }
  }

  async loadMetronomeTrack(url: string): Promise<void> {
    try {
      this.metronomeAudio = new Audio(url);
      this.metronomeAudio.preload = 'auto';
      await this.metronomeAudio.load();
    } catch (error) {
      console.warn('Failed to load metronome track:', error);
    }
  }

  /**
   * Play the audio
   */
  play(): void {
    if (!this.audio) return;

    const playPromises: Promise<void>[] = [this.audio.play()];

    if (this.leadGuitarAudio && !this.isLeadGuitarMuted) {
      playPromises.push(this.leadGuitarAudio.play());
    }

    if (this.metronomeAudio && !this.isMetronomeMuted) {
      playPromises.push(this.metronomeAudio.play());
    }

    Promise.all(playPromises)
      .then(() => {
        this.setState({ isPlaying: true });
      })
      .catch((error) => {
        this.setState({ error: 'Failed to play audio', isPlaying: false });
        console.error('Play error:', error);
      });
  }

  /**
   * Pause the audio
   */
  pause(): void {
    this.audio?.pause();
    this.leadGuitarAudio?.pause();
    this.metronomeAudio?.pause();
    this.setState({ isPlaying: false });
  }

  /**
   * Set playback rate (0.5, 0.75, 1.0, etc.)
   */
  setPlaybackRate(rate: number): void {
    if (this.audio) {
      this.audio.playbackRate = rate;
    }
    if (this.leadGuitarAudio) {
      this.leadGuitarAudio.playbackRate = rate;
    }
    if (this.metronomeAudio) {
      this.metronomeAudio.playbackRate = rate;
    }
    this.setState({ playbackRate: rate });
  }

  /**
   * Seek to a specific time in seconds
   */
  seekTo(seconds: number): void {
    if (this.audio) {
      this.audio.currentTime = seconds;
    }
    if (this.leadGuitarAudio) {
      this.leadGuitarAudio.currentTime = seconds;
    }
    if (this.metronomeAudio) {
      this.metronomeAudio.currentTime = seconds;
    }
    this.setState({ currentTime: seconds });
  }

  /**
   * Enable/disable looping for a specific section
   */
  setLoopSection(startTime: number, endTime: number | null): void {
    this.loopSection = endTime !== null ? { startTime, endTime } : null;
  }

  /**
   * Set volume for lead guitar track (0-1)
   */
  setLeadGuitarVolume(volume: number): void {
    if (this.leadGuitarAudio) {
      this.leadGuitarAudio.volume = Math.max(0, Math.min(1, volume));
    }
  }

  /**
   * Set volume for metronome track (0-1)
   */
  setMetronomeVolume(volume: number): void {
    if (this.metronomeAudio) {
      this.metronomeAudio.volume = Math.max(0, Math.min(1, volume));
    }
  }

  /**
   * Mute/unmute lead guitar
   */
  private isLeadGuitarMuted = false;
  muteLeadGuitar(mute: boolean): void {
    this.isLeadGuitarMuted = mute;
    if (this.leadGuitarAudio) {
      this.leadGuitarAudio.volume = mute ? 0 : 1;
    }
  }

  /**
   * Mute/unmute metronome
   */
  private isMetronomeMuted = false;
  muteMetronome(mute: boolean): void {
    this.isMetronomeMuted = mute;
    if (this.metronomeAudio) {
      this.metronomeAudio.volume = mute ? 0 : 1;
    }
  }

  /**
   * Get current state
   */
  getState(): AudioPlayerState {
    return { ...this.state };
  }

  /**
   * Subscribe to state changes
   */
  subscribe(listener: (state: AudioPlayerState) => void): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  /**
   * Update state and notify listeners
   */
  private setState(updates: Partial<AudioPlayerState>): void {
    this.state = { ...this.state, ...updates };
    this.stateListeners.forEach((listener) => listener(this.state));
  }

  /**
   * Start time update interval
   */
  private startTimeUpdateInterval(): void {
    if (this.timeUpdateInterval) {
      clearInterval(this.timeUpdateInterval);
    }

    this.timeUpdateInterval = window.setInterval(() => {
      if (this.audio && this.state.isPlaying) {
        const currentTime = this.audio.currentTime;
        
        // Check if we need to loop
        if (this.loopSection && currentTime >= this.loopSection.endTime) {
          this.seekTo(this.loopSection.startTime);
        } else {
          this.setState({ currentTime });
        }
      }
    }, 100);
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    this.pause();
    
    if (this.timeUpdateInterval) {
      clearInterval(this.timeUpdateInterval);
      this.timeUpdateInterval = null;
    }

    if (this.audio) {
      // Remove event listeners using stored references
      if (this.loadedMetadataHandler) {
        this.audio.removeEventListener('loadedmetadata', this.loadedMetadataHandler);
        this.loadedMetadataHandler = null;
      }
      if (this.errorHandler) {
        this.audio.removeEventListener('error', this.errorHandler);
        this.errorHandler = null;
      }
      if (this.endedHandler) {
        this.audio.removeEventListener('ended', this.endedHandler);
        this.endedHandler = null;
      }
      this.audio = null;
    }

    this.leadGuitarAudio = null;
    this.metronomeAudio = null;
    this.loopSection = null;
    this.setState({
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      playbackRate: 1.0,
      isLoading: false,
      error: null,
    });
  }
}

