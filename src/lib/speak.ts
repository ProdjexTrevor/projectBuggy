import * as Speech from "expo-speech";

/**
 * Reads text aloud. iOS sends speech to the current audio route, so when the
 * Meta glasses are connected as Bluetooth audio the wearer hears it in the
 * glasses' open-ear speakers; otherwise it plays on the phone.
 */
export function speak(text: string) {
  Speech.stop();
  Speech.speak(text, { rate: 1.0, pitch: 1.0, language: "en-US" });
}

export const stopSpeaking = () => Speech.stop();
