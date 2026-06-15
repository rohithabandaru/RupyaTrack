// react-native-config.d.ts
declare module "react-native-config" {
  interface ConfigVars {
    REACT_NATIVE_FIREBASE_API_KEY: string;
    // Add other env vars here if needed, e.g. SOME_OTHER_KEY: string;
  }

  const Config: ConfigVars;
  export default Config;
}
