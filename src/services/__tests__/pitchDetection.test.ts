import { describe, expect, it, vi, beforeEach } from 'vitest';
import { frequencyToNote, GUITAR_STRING_FREQUENCIES } from '../pitchDetection';

describe('pitchDetection', () => {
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

  describe('startListening', () => {
    beforeEach(() => {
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
        state = 'running' as AudioContextState;
        
        createAnalyser() {
          return {
            fftSize: 2048,
            smoothingTimeConstant: 0.8,
            frequencyBinCount: 1024,
            getFloatTimeDomainData: vi.fn(),
          } as AnalyserNode;
        }
        
        createMediaStreamSource() {
          return {
            connect: vi.fn(),
            disconnect: vi.fn(),
          } as MediaStreamAudioSourceNode;
        }
        
        close = vi.fn();
      }

      global.AudioContext = MockAudioContext as typeof AudioContext;
      global.webkitAudioContext = MockAudioContext as typeof AudioContext;

      // Mock requestAnimationFrame
      global.requestAnimationFrame = vi.fn((cb) => {
        setTimeout(cb, 16);
        return 1;
      });
      global.cancelAnimationFrame = vi.fn();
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
      stop();
      
      expect(mockTrack.stop).toHaveBeenCalled();
    });
  });
});


