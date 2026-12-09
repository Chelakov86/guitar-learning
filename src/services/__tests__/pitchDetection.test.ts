import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  detectFundamentalFrequency,
  frequencyToNote,
  GUITAR_STRING_FREQUENCIES,
} from '../pitchDetection';

function sineWave(frequency: number, sampleRate: number, amplitude: number) {
  return Float32Array.from({ length: 4096 }, (_, index) =>
    amplitude * Math.sin((2 * Math.PI * frequency * index) / sampleRate),
  );
}

describe('pitchDetection', () => {
  // Track pending timeouts and animation frames for cleanup
  const pendingTimeouts = new Set<NodeJS.Timeout>();
  const pendingAnimationFrames = new Map<number, NodeJS.Timeout>();

  describe('frequencyToNote', () => {
    it('converts A4 (440 Hz) to correct note', () => {
      const note = frequencyToNote(440);
      expect(note).toBe('A4');
    });

    it('converts C4 (261.63 Hz) to correct note', () => {
      const note = frequencyToNote(261.63);
      expect(note).toMatch(/C4/);
    });

    it('converts E2 (82.41 Hz) to correct note', () => {
      const note = frequencyToNote(82.41);
      expect(note).toMatch(/E2/);
    });

    it('wraps pitches below MIDI note zero to a valid note name', () => {
      expect(frequencyToNote(7.71692658)).toBe('B-2');
    });

    it('handles zero frequency', () => {
      const note = frequencyToNote(0);
      expect(note).toBe('');
    });

    it('handles negative frequency', () => {
      const note = frequencyToNote(-100);
      expect(note).toBe('');
    });

    it('converts guitar string frequencies correctly', () => {
      const notes = GUITAR_STRING_FREQUENCIES.map((freq) => frequencyToNote(freq));
      
      // Check that we get valid note names
      notes.forEach((note) => {
        expect(note).not.toBe('');
        expect(note).toMatch(/^[A-G][#b]?\d+$/);
      });
    });
  });

  describe('detectFundamentalFrequency', () => {
    describe.each([48000, 44100])('at %i Hz', (sampleRate) => {
      it.each([82.41, 73.42, 65.41, 440])('detects a quiet %f Hz tone within 10 cents', (frequency) => {
        const detected = detectFundamentalFrequency(sineWave(frequency, sampleRate, 0.05), sampleRate);
        const errorInCents = 1200 * Math.log2(detected / frequency);
        expect(Math.abs(errorInCents)).toBeLessThanOrEqual(10);
      });
    });

    it('finds the fundamental of a decaying guitar-like signal with a stronger overtone', () => {
      const sampleRate = 48000;
      const frequency = 82.41;
      const overtone = sineWave(2 * frequency, sampleRate, 0.08);
      const signal = sineWave(frequency, sampleRate, 0.04).map((sample, index) =>
        (sample + overtone[index]) * Math.exp(-index / 2400),
      );

      const detected = detectFundamentalFrequency(signal, sampleRate);
      expect(Math.abs(1200 * Math.log2(detected / frequency))).toBeLessThanOrEqual(10);
    });

    it('rejects silence, a constant offset, and signals below the amplitude floor', () => {
      expect(detectFundamentalFrequency(new Float32Array(4096), 48000)).toBe(0);
      expect(detectFundamentalFrequency(new Float32Array(4096).fill(0.1), 48000)).toBe(0);
      expect(detectFundamentalFrequency(sineWave(440, 48000, 0.005), 48000)).toBe(0);
    });

    it('rejects nonperiodic noise at audible amplitudes', () => {
      let seed = 42;
      const noise = Float32Array.from({ length: 4096 }, () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return (seed / 2 ** 32 - 0.5) * 0.1;
      });

      expect(detectFundamentalFrequency(noise, 48000)).toBe(0);
    });
  });

  describe('startListening', () => {
    let animationFrameIdCounter = 0;
    let contextState: AudioContextState;
    const getFloatTimeDomainData = vi.fn<(buffer: Float32Array) => void>();
    const resume = vi.fn<() => Promise<void>>();
    const close = vi.fn<() => Promise<void>>();

    beforeEach(() => {
      // Clear any pending timeouts from previous tests
      pendingTimeouts.forEach((timeout) => clearTimeout(timeout));
      pendingTimeouts.clear();
      pendingAnimationFrames.clear();
      animationFrameIdCounter = 0;
      contextState = 'running';
      getFloatTimeDomainData.mockReset();
      resume.mockReset().mockResolvedValue(undefined);
      close.mockReset().mockResolvedValue(undefined);

      // Mock MediaDevices API
      global.navigator = {
        ...global.navigator,
        mediaDevices: {
          getUserMedia: vi.fn(),
        } as MediaDevices,
      };

      // Mock AudioContext as a class
      class MockAudioContext {
        sampleRate = 44100;
        state = contextState;
        
        createAnalyser() {
          return {
            fftSize: 2048,
            smoothingTimeConstant: 0.8,
            frequencyBinCount: 1024,
            getFloatTimeDomainData,
          } as AnalyserNode;
        }
        
        createMediaStreamSource() {
          return {
            connect: vi.fn(),
            disconnect: vi.fn(),
          } as MediaStreamAudioSourceNode;
        }
        
        resume = resume;
        close = close;
      }

      global.AudioContext = MockAudioContext as typeof AudioContext;
      global.webkitAudioContext = MockAudioContext as typeof AudioContext;

      // Mock requestAnimationFrame - track timeouts for cleanup
      global.requestAnimationFrame = vi.fn((cb) => {
        const id = ++animationFrameIdCounter;
        const timeout = setTimeout(() => {
          pendingTimeouts.delete(timeout);
          pendingAnimationFrames.delete(id);
          cb(performance.now());
        }, 16);
        pendingTimeouts.add(timeout);
        pendingAnimationFrames.set(id, timeout);
        return id;
      });
      
      global.cancelAnimationFrame = vi.fn((id: number) => {
        const timeout = pendingAnimationFrames.get(id);
        if (timeout) {
          clearTimeout(timeout);
          pendingTimeouts.delete(timeout);
          pendingAnimationFrames.delete(id);
        }
      });
    });

    afterEach(() => {
      // Clean up any remaining timeouts
      pendingTimeouts.forEach((timeout) => clearTimeout(timeout));
      pendingTimeouts.clear();
      pendingAnimationFrames.clear();
    });

    it('requests microphone access', async () => {
      const mockStream = {
        getTracks: vi.fn(() => [
          {
            stop: vi.fn(),
          },
        ]),
      };

      vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValue(mockStream as MediaStream);

      const { startListening } = await import('../pitchDetection');
      const onFrame = vi.fn();
      
      const stop = await startListening(onFrame);
      
      expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({ audio: true });
      
      // Clean up
      stop();
    });

    it('handles permission denied error', async () => {
      const error = new Error('Permission denied');
      vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValue(error);

      const { startListening } = await import('../pitchDetection');
      const onFrame = vi.fn();
      
      await expect(startListening(onFrame)).rejects.toThrow('Permission denied');
    });

    it('resumes a suspended context before reading a full microphone frame', async () => {
      contextState = 'suspended';
      let resumed = false;
      resume.mockImplementation(async () => {
        await Promise.resolve();
        resumed = true;
      });
      const signal = sineWave(65.41, 44100, 0.05);
      getFloatTimeDomainData.mockImplementation((buffer) => {
        expect(resumed).toBe(true);
        expect(buffer).toHaveLength(4096);
        buffer.set(signal);
      });
      const mockStream = { getTracks: () => [] } as unknown as MediaStream;
      vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValue(mockStream);
      const { startListening } = await import('../pitchDetection');
      const onFrame = vi.fn();

      const stop = await startListening(onFrame);
      stop();

      expect(resume).toHaveBeenCalledOnce();
      expect(onFrame).toHaveBeenCalledOnce();
      const [detected] = onFrame.mock.calls[0][0];
      expect(Math.abs(1200 * Math.log2(detected / 65.41))).toBeLessThanOrEqual(10);
    });

    it('releases the microphone and context when resuming fails', async () => {
      contextState = 'suspended';
      const error = new Error('Resume failed');
      resume.mockRejectedValue(error);
      const track = { stop: vi.fn() };
      const stream = { getTracks: () => [track] } as unknown as MediaStream;
      vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValue(stream);
      const { startListening } = await import('../pitchDetection');
      const onFrame = vi.fn();

      await expect(startListening(onFrame)).rejects.toBe(error);
      expect(track.stop).toHaveBeenCalledOnce();
      expect(close).toHaveBeenCalledOnce();
      expect(onFrame).not.toHaveBeenCalled();
    });

    it('releases the microphone and context when resuming remains blocked', async () => {
      contextState = 'suspended';
      resume.mockReturnValue(new Promise(() => {}));
      const track = { stop: vi.fn() };
      const stream = { getTracks: () => [track] } as unknown as MediaStream;
      vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValue(stream);
      const { startListening } = await import('../pitchDetection');
      const onFrame = vi.fn();

      vi.useFakeTimers();
      try {
        const result = expect(startListening(onFrame)).rejects.toThrow('Audio did not start');
        await vi.runAllTimersAsync();
        await result;
        expect(track.stop).toHaveBeenCalledOnce();
        expect(close).toHaveBeenCalledOnce();
        expect(onFrame).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it('returns stop function that cleans up resources', async () => {
      const mockTrack = {
        stop: vi.fn(),
      };
      const mockStream = {
        getTracks: vi.fn(() => [mockTrack]),
      };

      vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValue(mockStream as MediaStream);

      const { startListening } = await import('../pitchDetection');
      const onFrame = vi.fn();
      
      const stop = await startListening(onFrame);
      close.mockRejectedValueOnce(new Error('Close failed'));
      stop();
      stop();
      
      expect(mockTrack.stop).toHaveBeenCalledOnce();
      expect(close).toHaveBeenCalledOnce();
      expect(cancelAnimationFrame).toHaveBeenCalledOnce();
    });
  });
});


