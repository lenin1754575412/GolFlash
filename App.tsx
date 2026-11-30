import React from "react";

import {
  SafeAreaProvider,
  initialWindowMetrics,
} from "react-native-safe-area-context";

import GolFlashOriginal from "./src/App";

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <GolFlashOriginal />
    </SafeAreaProvider>
  );
}