import { Vibration } from "react-native";

export const Sounds = {
  tap: () => {
    // A light tap (10ms on Android is usually a light tick)
    Vibration.vibrate(10);
  },
  success: () => {
    // Two quick pulses
    Vibration.vibrate([0, 30, 100, 40]);
  },
  error: () => {
    // A longer buzz
    Vibration.vibrate([0, 150]);
  },
  stageClear: () => {
    // A longer pattern for completing a stage
    Vibration.vibrate([0, 40, 100, 40, 100, 80]);
  }
};
