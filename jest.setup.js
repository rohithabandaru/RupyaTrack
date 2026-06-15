/* eslint-env jest */
// jest.setup.js

// Mock react-native-config
jest.mock('react-native-config', () => ({
  REACT_NATIVE_FIREBASE_API_KEY: 'mock-key',
  FIREBASE_API_KEY: 'mock-key',
  FIREBASE_AUTH_DOMAIN: 'mock-domain',
  FIREBASE_PROJECT_ID: 'mock-id',
  FIREBASE_STORAGE_BUCKET: 'mock-bucket',
  FIREBASE_MESSAGING_SENDER_ID: 'mock-sender',
  FIREBASE_APP_ID: 'mock-app-id',
}));

// Mock firebase/app
jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(() => ({})),
  getApps: jest.fn(() => []),
  getApp: jest.fn(() => ({})),
}));

// Mock firebase/firestore
jest.mock('firebase/firestore', () => ({
  initializeFirestore: jest.fn(() => ({})),
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn(() => ({})),
  setDoc: jest.fn(),
  getDoc: jest.fn(() => ({
    exists: () => false,
  })),
}));

// Mock firebase/auth
jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(() => ({})),
  initializeAuth: jest.fn(() => ({})),
  getReactNativePersistence: jest.fn(() => ({})),
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  onAuthStateChanged: jest.fn(() => jest.fn()),
  updateProfile: jest.fn(),
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');
  Reanimated.default.call = () => {};
  return Reanimated;
});

// Mock react-native-worklets using a Proxy to handle arbitrary utility exports like createSerializable
jest.mock('react-native-worklets', () => {
  const mockWorklets = {
    createRunInJS: (fn) => fn,
    createRunInWorklet: (fn) => fn,
  };
  const createMock = () => {
    const fn = jest.fn();
    fn.set = jest.fn();
    fn.get = jest.fn();
    return fn;
  };
  return new Proxy({ Worklets: mockWorklets }, {
    get: (target, prop) => {
      if (prop in target) return target[prop];
      return createMock();
    }
  });
});

// Mock react-native-biometrics
jest.mock('react-native-biometrics', () => {
  return jest.fn().mockImplementation(() => ({
    isSensorAvailable: jest.fn().mockResolvedValue({ available: true, biometryType: 'TouchID' }),
    simplePrompt: jest.fn().mockResolvedValue({ success: true }),
  }));
});

// Mock react-native-safe-area-context
jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  const SafeAreaInsetsContext = React.createContext(inset);
  const SafeAreaFrameContext = React.createContext({ x: 0, y: 0, width: 0, height: 0 });
  return {
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: ({ children }) => children,
    useSafeAreaInsets: () => inset,
    useSafeAreaFrame: () => ({ x: 0, y: 0, width: 0, height: 0 }),
    SafeAreaInsetsContext,
    SafeAreaFrameContext,
    initialWindowMetrics: {
      frame: { x: 0, y: 0, width: 0, height: 0 },
      insets: inset,
    },
  };
});

// Mock react-native-gesture-handler
require('react-native-gesture-handler/jestSetup');
