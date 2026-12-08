import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Gamepad2, Keyboard, RotateCcw, Smartphone, Volume2, VolumeX } from 'lucide-react';
import { MobileTouchControls, TouchInputState } from './components/MobileTouchControls';
import { ThirdPersonViewport } from './components/ThirdPersonViewport';
import {
  AnimationName,
  CAMERA_PRESETS,
  CameraPresetId,
  ControllerParams,
  INITIAL_WORLD_BOXES,
  InputDeviceMode,
  loadPersistedParams,
  PlayerTelemetry,
  savePersistedParams,
} from './types/controller';
import { audioManager } from './utils/audioManager';

function getInitialInputDevice(): InputDeviceMode {
  return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
    ? 'touch'
    : 'keyboard';
}

const CAMERA_ORDER: CameraPresetId[] = [
  'godot_default',
  'close_combat',
  'wide_adventure',
  'isometric',
];

const INITIAL_TELEMETRY: PlayerTelemetry = {
  position: [0, 0, 0],
  velocity: [0, 0, 0],
  horizontalSpeed: 0,
  playerRotationY: 0,
  visualsRotationY: 0,
  cameraPitchX: 0,
  isOnFloor: true,
  isRunning: false,
  currentAnimation: 'idle',
  fsmState: 'idle',
  inputDir: [0, 0],
  activeFloorName: 'map/floor',
  fps: 60,
  currentFov: 70,
  activeInputDevice: getInitialInputDevice(),
  gamepadName: null,
  gamepadMappingType: 'Standard',
  cameraShakeAmount: 0,
};

function DeviceIcon({ device }: { device: InputDeviceMode }) {
  if (device === 'touch') return <Smartphone className="h-3.5 w-3.5" />;
  if (device === 'gamepad') return <Gamepad2 className="h-3.5 w-3.5" />;
  return <Keyboard className="h-3.5 w-3.5" />;
}

export default function App() {
  const [params, setParams] = useState<ControllerParams>(() => ({
    ...loadPersistedParams(),
    inputPreference: 'auto',
  }));
  const [detectedDevice, setDetectedDevice] = useState<InputDeviceMode>(getInitialInputDevice);
  const [telemetry, setTelemetry] = useState<PlayerTelemetry>(INITIAL_TELEMETRY);
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [requestedActionAnimation, setRequestedActionAnimation] = useState<{
    name: AnimationName;
    timestamp: number;
  } | null>(null);
  const [cameraDeltaSignal, setCameraDeltaSignal] = useState<{
    dx: number;
    dy: number;
    timestamp: number;
  } | null>(null);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const lastTelemetryTickRef = useRef(0);
  const touchInputRef = useRef<TouchInputState>({
    moveX: 0,
    moveY: 0,
    isSprintActive: false,
    jumpRequested: false,
    angleDeg: 0,
    force: 0,
  });

  useEffect(() => savePersistedParams(params), [params]);

  const effectiveInputDevice =
    params.inputPreference === 'auto' ? detectedDevice : params.inputPreference;

  const handleInputDeviceDetected = useCallback((device: InputDeviceMode) => {
    setDetectedDevice((current) => (current === device ? current : device));
  }, []);

  const handleTelemetryUpdate = useCallback((next: PlayerTelemetry) => {
    const now = performance.now();
    if (now - lastTelemetryTickRef.current >= 80) {
      lastTelemetryTickRef.current = now;
      setTelemetry(next);
    }
  }, []);

  const handleCameraTouchDelta = useCallback((dx: number, dy: number) => {
    setCameraDeltaSignal({ dx, dy, timestamp: performance.now() });
  }, []);

  const handleTriggerAnimation = useCallback((name: AnimationName) => {
    setRequestedActionAnimation({ name, timestamp: performance.now() });
  }, []);

  const handleResetPlayer = useCallback(() => {
    setResetSignal((current) => current + 1);
    audioManager.unlock();
  }, []);

  const handleToggleMute = useCallback(() => {
    setParams((current) => {
      const audioMuted = !current.audioMuted;
      if (!audioMuted) audioManager.unlock();
      return { ...current, audioMuted };
    });
  }, []);

  const handleCycleCameraPreset = useCallback(() => {
    setParams((current) => {
      const index = CAMERA_ORDER.indexOf(current.cameraPreset);
      const nextId = CAMERA_ORDER[(index + 1) % CAMERA_ORDER.length];
      const preset = CAMERA_PRESETS[nextId];
      return {
        ...current,
        cameraPreset: nextId,
        cameraMountY: preset.mountY,
        cameraOffsetX: preset.offsetX,
        cameraOffsetY: preset.offsetY,
        cameraOffsetZ: preset.offsetZ,
      };
    });
  }, []);

  const handlePointerCapture = useCallback(() => {
    audioManager.unlock();
    const canvas = canvasContainerRef.current?.querySelector('canvas');
    if (!canvas) return;
    if (document.pointerLockElement === canvas) {
      document.exitPointerLock?.();
    } else {
      canvas.requestPointerLock?.();
    }
  }, []);

  const deviceLabel = effectiveInputDevice === 'keyboard'
    ? 'KEYBOARD'
    : effectiveInputDevice === 'touch'
      ? 'TOUCH'
      : 'GAMEPAD';

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#090d16] text-slate-100 select-none touch-none">
      <main className="absolute inset-0">
        <ThirdPersonViewport
          params={params}
          boxes={INITIAL_WORLD_BOXES}
          activeInputDevice={effectiveInputDevice}
          onInputDeviceDetected={handleInputDeviceDetected}
          onTelemetryUpdate={handleTelemetryUpdate}
          onPointerLockChange={setIsPointerLocked}
          resetSignal={resetSignal}
          requestedActionAnimation={requestedActionAnimation}
          canvasContainerRef={canvasContainerRef}
          touchInputRef={touchInputRef}
          cameraDeltaSignal={cameraDeltaSignal}
        />
      </main>

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-5">
        <div className="pointer-events-auto rounded-xl border border-white/10 bg-slate-950/65 px-3.5 py-2.5 shadow-lg backdrop-blur-xl">
          <div className="font-display text-sm font-bold tracking-[0.16em] text-white sm:text-base">PLAYTEST</div>
          <div className="mt-0.5 text-[10px] font-medium tracking-[0.18em] text-slate-400">THIRD PERSON SANDBOX</div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/65 p-1.5 shadow-lg backdrop-blur-xl">
          <button
            type="button"
            onClick={handleToggleMute}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-200 transition hover:bg-white/10"
            title={params.audioMuted ? 'Enable sound' : 'Mute sound'}
            aria-label={params.audioMuted ? 'Enable sound' : 'Mute sound'}
          >
            {params.audioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={handleCycleCameraPreset}
            className="hidden h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-medium text-slate-200 transition hover:bg-white/10 sm:flex"
            title="Change camera preset"
          >
            <Camera className="h-4 w-4 text-amber-300" />
            {CAMERA_PRESETS[params.cameraPreset].label.split(' ')[0]}
          </button>

          {effectiveInputDevice === 'keyboard' && (
            <button
              type="button"
              onClick={handlePointerCapture}
              className={`hidden h-9 items-center rounded-lg px-3 text-xs font-semibold transition sm:flex ${
                isPointerLocked
                  ? 'bg-emerald-400/15 text-emerald-200 hover:bg-emerald-400/20'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              }`}
              title="Capture or release the mouse"
            >
              {isPointerLocked ? 'MOUSE CAPTURED · ESC' : 'CAPTURE MOUSE'}
            </button>
          )}

          <button
            type="button"
            onClick={handleResetPlayer}
            className="grid h-9 w-9 place-items-center rounded-lg bg-white/8 text-slate-100 transition hover:bg-white/15"
            title="Reset player to start"
            aria-label="Reset player"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </header>

      <aside className="pointer-events-none absolute left-3 top-[5.25rem] z-10 flex flex-wrap gap-1.5 sm:left-5 sm:top-[5.75rem]" aria-live="polite">
        <div className="rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-2 backdrop-blur-lg">
          <div className="text-[9px] font-semibold tracking-[0.15em] text-slate-500">STATE</div>
          <div className="mt-0.5 font-mono text-xs font-semibold uppercase text-amber-200">{telemetry.fsmState}</div>
        </div>
        <div className="rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-2 backdrop-blur-lg">
          <div className="text-[9px] font-semibold tracking-[0.15em] text-slate-500">SPEED</div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-white">
            {telemetry.horizontalSpeed.toFixed(1)} <span className="text-slate-400">m/s</span>
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-2 backdrop-blur-lg">
          <div className="text-[9px] font-semibold tracking-[0.15em] text-slate-500">FPS</div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-white">{telemetry.fps}</div>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-2 text-[10px] font-semibold tracking-wide text-emerald-200 backdrop-blur-lg">
          <DeviceIcon device={effectiveInputDevice} />
          {deviceLabel}
        </div>
      </aside>

      {effectiveInputDevice !== 'touch' && (
        <div className="pointer-events-none absolute bottom-4 left-3 right-3 z-10 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-white/10 bg-slate-950/65 px-3 py-2.5 text-[10px] text-slate-300 shadow-lg backdrop-blur-xl sm:bottom-5 sm:left-5 sm:right-auto sm:max-w-[min(760px,calc(100vw-2.5rem))] sm:px-4 sm:text-xs">
          {effectiveInputDevice === 'keyboard' ? (
            <>
              <span><kbd>W A S D</kbd> Move</span>
              <span><kbd>SHIFT</kbd> Run</span>
              <span><kbd>SPACE</kbd> Jump</span>
              <span><kbd>F</kbd> Kick</span>
              <span><kbd>K</kbd> Fall</span>
              <span><kbd>G</kbd> Get up</span>
              <span><kbd>MOUSE</kbd> Orbit</span>
            </>
          ) : (
            <>
              <span><kbd>LEFT STICK</kbd> Move</span>
              <span><kbd>RIGHT STICK</kbd> Camera</span>
              <span><kbd>A / CROSS</kbd> Jump</span>
              <span><kbd>RT / LB</kbd> Run</span>
              <span><kbd>X / B</kbd> Kick / Fall</span>
            </>
          )}
        </div>
      )}

      <MobileTouchControls
        touchInputRef={touchInputRef}
        onCameraTouchDelta={handleCameraTouchDelta}
        onTriggerAnimation={handleTriggerAnimation}
        onTouchActivity={() => handleInputDeviceDetected('touch')}
        joystickMode={params.joystickMode}
        visible={effectiveInputDevice === 'touch'}
      />
    </div>
  );
}
