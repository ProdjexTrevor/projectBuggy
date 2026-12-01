import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import {
  useMetaWearables,
  type Device,
  type PermissionStatus,
  type RegistrationState,
  type StreamSessionState,
} from "expo-meta-wearables-dat";
import { persistPhoto } from "@/lib/photos";

interface GlassesContext {
  isConfigured: boolean;
  configError: Error | null;
  registrationState: RegistrationState;
  permissionStatus: PermissionStatus;
  devices: Device[];
  connectedDevice: Device | undefined;
  streamState: StreamSessionState;
  isStreaming: boolean;
  lastError: string | null;
  isMock: boolean;

  register: () => Promise<void>;
  unregister: () => Promise<void>;
  requestCamera: () => Promise<PermissionStatus>;
  startStream: () => Promise<void>;
  stopStream: () => Promise<void>;
  /** grabs a still from the glasses (stream must be running); resolves to a stored photo file name */
  snap: () => Promise<string>;
  startMock: () => Promise<void>;
  stopMock: () => Promise<void>;
}

const Ctx = createContext<GlassesContext | null>(null);

export function GlassesProvider({ children }: { children: ReactNode }) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(false);
  const mockDeviceId = useRef<string | null>(null);
  const pendingSnap = useRef<{ resolve: (n: string) => void; reject: (e: Error) => void } | null>(null);

  const mw = useMetaWearables({
    logLevel: "info",
    onPhotoCaptured: async (photo) => {
      const pending = pendingSnap.current;
      pendingSnap.current = null;
      try {
        const name = await persistPhoto(photo.filePath);
        pending?.resolve(name);
      } catch (e) {
        pending?.reject(e as Error);
      }
    },
    onStreamError: (err) => setLastError(streamErrorText(err.type)),
    onDeviceSessionError: (_id, error, message) => setLastError(message ?? error),
    onDeviceSessionStateChange: (id, state) => {
      if (state === "stopped") setSessionId((cur) => (cur === id ? null : cur));
    },
  });

  const connectedDevice = mw.devices.find((d) => d.linkState === "connected");

  const startStream = useCallback(async () => {
    setLastError(null);
    try {
      if (mw.permissionStatus !== "granted") {
        const status = await mw.requestPermission("camera");
        if (status !== "granted") throw new Error("Camera permission was not granted in the Meta AI app.");
      }
      const id = await mw.createSession(connectedDevice?.identifier);
      setSessionId(id);
      await mw.startSession(id);
      // Medium resolution at 24fps is a good balance of quality and battery/thermal load.
      await mw.addStreamToSession(id, { resolution: "medium", frameRate: 24 });
    } catch (e) {
      setLastError((e as Error).message);
      throw e;
    }
  }, [mw, connectedDevice]);

  const stopStream = useCallback(async () => {
    if (!sessionId) return;
    try {
      await mw.stopSession(sessionId);
    } finally {
      setSessionId(null);
    }
  }, [mw, sessionId]);

  const snap = useCallback(() => {
    return new Promise<string>((resolve, reject) => {
      if (mw.streamState !== "streaming") {
        reject(new Error("Start the glasses camera first."));
        return;
      }
      pendingSnap.current = { resolve, reject };
      const timer = setTimeout(() => {
        if (pendingSnap.current?.resolve === resolve) {
          pendingSnap.current = null;
          reject(new Error("The glasses didn't return a photo. Try again."));
        }
      }, 10000);
      mw.capturePhoto("jpeg").catch((e: Error) => {
        clearTimeout(timer);
        pendingSnap.current = null;
        reject(e);
      });
    });
  }, [mw]);

  // Mock mode: lets you test the whole flow using the iPhone's own camera
  // as fake glasses. Only works in development builds.
  const startMock = useCallback(async () => {
    await mw.enableMockDeviceKit({ initiallyRegistered: true, initialPermissionsGranted: true });
    const id = await mw.pairMockDevice();
    mockDeviceId.current = id;
    await mw.mockDeviceSetCameraFeedFromCamera(id, "back");
    await mw.refreshDevices();
    setIsMock(true);
  }, [mw]);

  const stopMock = useCallback(async () => {
    await stopStream().catch(() => {});
    if (mockDeviceId.current) await mw.unpairMockDevice(mockDeviceId.current).catch(() => {});
    mockDeviceId.current = null;
    await mw.disableMockDeviceKit();
    await mw.refreshDevices();
    setIsMock(false);
  }, [mw, stopStream]);

  const value = useMemo<GlassesContext>(
    () => ({
      isConfigured: mw.isConfigured,
      configError: mw.configError,
      registrationState: mw.registrationState,
      permissionStatus: mw.permissionStatus,
      devices: mw.devices,
      connectedDevice,
      streamState: mw.streamState,
      isStreaming: mw.streamState === "streaming",
      lastError,
      isMock,
      register: mw.startRegistration,
      unregister: mw.startUnregistration,
      requestCamera: () => mw.requestPermission("camera"),
      startStream,
      stopStream,
      snap,
      startMock,
      stopMock,
    }),
    [mw, connectedDevice, lastError, isMock, startStream, stopStream, snap, startMock, stopMock]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useGlasses() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useGlasses must be used inside GlassesProvider");
  return v;
}

function streamErrorText(type: string) {
  switch (type) {
    case "hingesClosed":
      return "Glasses are folded — open the arms to stream.";
    case "thermalCritical":
      return "Glasses are too hot. Let them cool down, then restart the camera.";
    case "permissionDenied":
      return "Camera permission denied. Allow it in the Meta AI app.";
    case "deviceNotConnected":
    case "deviceNotFound":
      return "Glasses aren't connected. Check Bluetooth and the Meta AI app.";
    case "timeout":
      return "Timed out connecting to the glasses.";
    default:
      return "Video stream error. Try stopping and restarting the camera.";
  }
}
