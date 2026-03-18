import { describe, expect, it, beforeEach, vi, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AppProvider } from "../../context/AppContext";
import Metronome from "../Metronome";
import { createInitialAppState } from "../../types/appState";

// Mock the localStorageAdapter
vi.mock("../../services/localStorageAdapter", () => {
  return {
    loadAppState: vi.fn(() => createInitialAppState()),
    saveAppState: vi.fn(),
    clearAppState: vi.fn(),
  };
});

// Mock the metronomeEngine service
const mockStopMetronome = vi.fn();

vi.mock("../../services/metronomeEngine", () => {
  return {
    startMetronome: vi.fn((options) => {
      // Call onTick immediately with beat 0 (synchronously for tests)
      if (options?.onTick) {
        options.onTick(0);
      }
      return mockStopMetronome;
    }),
    calculateTapTempo: vi.fn((timestamps: number[]) => {
      if (timestamps.length < 2) return 0;
      // Simple mock: calculate from last two timestamps
      const lastTwo = timestamps.slice(-2);
      const interval = lastTwo[1] - lastTwo[0];
      if (interval <= 0 || interval > 5000) return 0;
      const bpm = Math.round(60000 / interval);
      return Math.max(40, Math.min(240, bpm));
    }),
  };
});

describe("Metronome", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    if (mockStopMetronome) {
      mockStopMetronome();
    }
  });

  const renderMetronome = () => {
    return render(
      <MemoryRouter>
        <AppProvider>
          <Metronome />
        </AppProvider>
      </MemoryRouter>,
    );
  };

  it("renders the metronome header", () => {
    renderMetronome();
    expect(screen.getByText("Metronome")).toBeInTheDocument();
  });

  it("renders tempo controls", () => {
    renderMetronome();
    expect(
      screen.getByRole("slider", { name: /Tempo \(BPM\)/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("spinbutton", { name: /Tempo/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Decrease tempo/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Increase tempo/i }),
    ).toBeInTheDocument();
  });

  it("renders tap tempo button", () => {
    renderMetronome();
    expect(
      screen.getByRole("button", { name: /Tap tempo/i }),
    ).toBeInTheDocument();
  });

  it("renders time signature selector", () => {
    renderMetronome();
    const timeSignatureGroup = screen.getByRole("group", {
      name: /Time signature/i,
    });
    expect(timeSignatureGroup).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /2\/4/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /3\/4/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /4\/4/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /6\/8/i })).toBeInTheDocument();
  });

  it("renders start/stop button", () => {
    renderMetronome();
    expect(screen.getByRole("button", { name: /Start/i })).toBeInTheDocument();
  });

  it("displays visual beat indicator with correct number of beats for 4/4", () => {
    renderMetronome();
    const indicator = screen.getByTestId("beat-indicator");
    const beatDots = indicator.querySelectorAll(".beat-dot");
    expect(beatDots.length).toBe(4);
  });

  it("shows beat 1 with accent styling", () => {
    renderMetronome();
    const indicator = screen.getByTestId("beat-indicator");
    const beatDots = indicator.querySelectorAll(".beat-dot");
    expect(beatDots[0]).toHaveClass("accent");
    expect(beatDots[0].textContent).toBe("1");
  });

  it("starts metronome when Start button is clicked", async () => {
    const user = userEvent.setup({ delay: null });
    const { startMetronome } = await import("../../services/metronomeEngine");

    renderMetronome();

    const startButton = screen.getByRole("button", { name: /Start/i });
    await user.click(startButton);

    expect(startMetronome).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Stop/i })).toBeInTheDocument();
  });

    it("stops metronome when Stop button is clicked", async () => {
      const user = userEvent.setup({ delay: null });

      renderMetronome();

      const startButton = screen.getByRole("button", { name: /Start/i });
      await user.click(startButton);

      const stopButton = screen.getByRole("button", { name: /Stop/i });
      await user.click(stopButton);

      expect(mockStopMetronome).toHaveBeenCalled();
      expect(screen.getByRole("button", { name: /Start/i })).toBeInTheDocument();
    });

  it("updates BPM when tempo input is changed", async () => {
    renderMetronome();

    const bpmInput = screen.getByRole("spinbutton", { name: /Tempo/i });
    fireEvent.change(bpmInput, { target: { value: "140" } });

    await waitFor(() => {
      expect(bpmInput).toHaveValue(140);
    });
  });

  it("increments BPM when + button is clicked", async () => {
    const user = userEvent.setup({ delay: null });
    renderMetronome();

    const bpmInput = screen.getByRole("spinbutton", { name: /Tempo/i });
    const initialValue = Number(bpmInput.getAttribute("value")) || 120;
    const incrementButton = screen.getByRole("button", {
      name: /Increase tempo/i,
    });

    await user.click(incrementButton);

    expect(bpmInput).toHaveValue(initialValue + 1);
  });

  it("decrements BPM when - button is clicked", async () => {
    const user = userEvent.setup({ delay: null });
    renderMetronome();

    const bpmInput = screen.getByRole("spinbutton", { name: /Tempo/i });
    const initialValue = Number(bpmInput.getAttribute("value")) || 120;
    const decrementButton = screen.getByRole("button", {
      name: /Decrease tempo/i,
    });

    await user.click(decrementButton);

    expect(bpmInput).toHaveValue(initialValue - 1);
  });

  it("clamps BPM to valid range (40-240)", async () => {
    renderMetronome();

    const bpmInput = screen.getByRole("spinbutton", { name: /Tempo/i });

    fireEvent.change(bpmInput, { target: { value: "20" } });
    await waitFor(() => {
      expect(bpmInput).toHaveValue(40);
    });

    fireEvent.change(bpmInput, { target: { value: "300" } });
    await waitFor(() => {
      expect(bpmInput).toHaveValue(240);
    });
  });

    it("calculates and updates BPM from tap tempo", async () => {
    const user = userEvent.setup({ delay: null });
    const { calculateTapTempo } = await import(
      "../../services/metronomeEngine"
    );

    renderMetronome();

    const tapButton = screen.getByRole("button", { name: /Tap tempo/i });

    const now = Date.now();
    vi.setSystemTime(now);
    await user.click(tapButton);

    vi.setSystemTime(now + 500);
    await user.click(tapButton);

    expect(calculateTapTempo).toHaveBeenCalled();
  });

  it("changes time signature when a time signature button is clicked", async () => {
    const user = userEvent.setup({ delay: null });
    renderMetronome();

    const threeFourButton = screen.getByRole("button", { name: /3\/4/i });
    await user.click(threeFourButton);

    expect(threeFourButton).toHaveClass("active");
  });

  it("updates visual indicator when time signature changes", async () => {
    const user = userEvent.setup({ delay: null });
    renderMetronome();

    const threeFourButton = screen.getByRole("button", { name: /3\/4/i });
    await user.click(threeFourButton);

    const indicator = screen.getByTestId("beat-indicator");
    const beatDots = indicator.querySelectorAll(".beat-dot");
    expect(beatDots.length).toBe(3);
  });

  it("keeps tempo controls enabled while playing and restarts when BPM changes", async () => {
    const user = userEvent.setup({ delay: null });
    const { startMetronome } = await import("../../services/metronomeEngine");
    renderMetronome();

    const startButton = screen.getByRole("button", { name: /Start/i });
    await user.click(startButton);
    const callsAfterStart = startMetronome.mock.calls.length;

    const slider = screen.getByRole("slider", { name: /Tempo \(BPM\)/i });
    expect(slider).not.toBeDisabled();

    fireEvent.change(slider, { target: { value: "150" } });

    await waitFor(() => {
      expect(startMetronome.mock.calls.length).toBeGreaterThan(callsAfterStart);
    });

    const latestCall = startMetronome.mock.calls.at(-1)?.[0];
    expect(latestCall).toMatchObject({ bpm: 150 });
  });

  it("uses settings from AppContext", async () => {
    const user = userEvent.setup({ delay: null });
    const { startMetronome } = await import("../../services/metronomeEngine");

    renderMetronome();

    const startButton = screen.getByRole("button", { name: /Start/i });
    await user.click(startButton);

    expect(startMetronome).toHaveBeenCalledWith(
      expect.objectContaining({
        sound: "click", // Default from initial app state
        volume: 0.8, // Default from initial app state
      }),
    );
  });

  it("cleans up metronome on unmount", async () => {
    const user = userEvent.setup({ delay: null });
    const { unmount } = renderMetronome();

    const startButton = screen.getByRole("button", { name: /Start/i });
    await user.click(startButton);

    unmount();

    expect(mockStopMetronome).toHaveBeenCalled();
  });

  it("applies tempo preset when clicked", async () => {
    const user = userEvent.setup({ delay: null });
    renderMetronome();

    const presetButton = screen.getByRole("button", { name: /Allegro/i });
    await user.click(presetButton);

    const bpmInput = screen.getByRole("spinbutton", { name: /Tempo/i });
    expect(bpmInput).toHaveValue(120);
  });
});
