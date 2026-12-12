/// <reference types="node" />
import fs from "node:fs";
import path from "node:path";
import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * App configuration. All environment-specific values come from environment
 * variables (see .env.example), never from source code.
 *
 * APP_VARIANT selects the build flavour:
 *   development / staging -> installs next to production with a suffixed id and name
 *   production (default)  -> com.konkanicompanion.app
 */
const VARIANT = (process.env.APP_VARIANT ?? "production") as "development" | "staging" | "production";
const BASE_ID = "com.konkanicompanion.app";
const ID = VARIANT === "production" ? BASE_ID : `${BASE_ID}.${VARIANT === "development" ? "dev" : "staging"}`;
const NAME = VARIANT === "production" ? "Konkani Companion" : `Konkani Companion (${VARIANT === "development" ? "Dev" : "Staging"})`;

// Firebase native config files (download from Firebase console; not committed).
const androidServices = process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json";
const iosServices = process.env.GOOGLE_SERVICES_PLIST ?? "./GoogleService-Info.plist";
const hasAndroidServices = fs.existsSync(path.resolve(__dirname, androidServices));
const hasIosServices = fs.existsSync(path.resolve(__dirname, iosServices));

// Expo account + EAS project. Defaults are the team's; a contributor building
// under their own Expo account sets EXPO_OWNER and EAS_PROJECT_ID in .env.local.
// Read directly from .env.local because the EAS CLI doesn't load it.
function localEnv(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  try {
    const text = fs.readFileSync(path.resolve(__dirname, ".env.local"), "utf8");
    return text.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1]?.trim() || undefined;
  } catch {
    return undefined;
  }
}
const OWNER = localEnv("EXPO_OWNER") ?? "boybotherees-team";
const EAS_PROJECT_ID = localEnv("EAS_PROJECT_ID") ?? "";

// Google Sign-In: with GoogleService-Info.plist the plugin reads everything from it;
// otherwise iOS needs the reversed client id as a URL scheme.
const iosUrlScheme = process.env.GOOGLE_IOS_URL_SCHEME;
const googleSignInPlugin: [string, Record<string, string>] | string = hasIosServices
  ? "@react-native-google-signin/google-signin"
  : ["@react-native-google-signin/google-signin", { iosUrlScheme: iosUrlScheme || "com.googleusercontent.apps.REPLACE_ME" }];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: NAME,
  slug: "konkani-sangati",
  owner: OWNER,
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  scheme: "konkanicompanion",
  userInterfaceStyle: "dark",
  backgroundColor: "#111214",
  ios: {
    bundleIdentifier: ID,
    supportsTablet: true,
    ...(hasIosServices ? { googleServicesFile: iosServices } : {}),
    infoPlist: {
      NSMicrophoneUsageDescription: "Konkani Companion uses the microphone so you can ask questions by voice.",
      NSCameraUsageDescription: "Konkani Companion uses the camera to photograph documents for Document Lens.",
      NSPhotoLibraryUsageDescription: "Konkani Companion lets you choose a photo of a document for Document Lens.",
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: ID,
    adaptiveIcon: {
      backgroundColor: "#111214",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    ...(hasAndroidServices ? { googleServicesFile: androidServices } : {}),
    permissions: ["android.permission.RECORD_AUDIO", "android.permission.CAMERA"],
    predictiveBackGestureEnabled: false,
    softwareKeyboardLayoutMode: "resize",
  },
  plugins: [
    "expo-router",
    "expo-font",
    ["expo-splash-screen", { backgroundColor: "#111214", image: "./assets/splash-icon.png", imageWidth: 160 }],
    ["expo-audio", { microphonePermission: "Konkani Companion uses the microphone so you can ask questions by voice." }],
    ["expo-image-picker", {
      cameraPermission: "Konkani Companion uses the camera to photograph documents for Document Lens.",
      photosPermission: "Konkani Companion lets you choose a photo of a document for Document Lens.",
    }],
    "expo-sharing",
    googleSignInPlugin,
    ["expo-build-properties", { android: { minSdkVersion: 24 } }],
  ],
  experiments: { typedRoutes: true },
  extra: {
    eas: { projectId: EAS_PROJECT_ID },
    appVariant: VARIANT,
    googleServicesConfigured: { android: hasAndroidServices, ios: hasIosServices },
  },
});
