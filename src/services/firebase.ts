import { initializeApp, getApps, getApp } from 'firebase/app';
import Config from "react-native-config";
import { 
  getAuth, 
  initializeAuth,
  // @ts-ignore
  getReactNativePersistence,
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as fbSignOut, 
  onAuthStateChanged,
  updateProfile,
  User as FirebaseUser 
} from 'firebase/auth';
import { initializeFirestore, getFirestore, doc, setDoc } from 'firebase/firestore';
import { retry } from '../utils/retry';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Standard Firebase credentials extracted from android/google-services.json
const firebaseConfig = {
  apiKey: Config.REACT_NATIVE_FIREBASE_API_KEY || 'PLACEHOLDER_API_KEY',
  authDomain: "expensetracker-387a2.firebaseapp.com",
  projectId: "expensetracker-387a2",
  storageBucket: "expensetracker-387a2.firebasestorage.app",
  messagingSenderId: "755555204988",
  appId: "1:755555204988:android:851121d506fffb930daef9"
};

const SIMULATED_USERS_KEY = '@expense_tracker:simulated_users';
const CURRENT_SIMULATED_USER_KEY = '@expense_tracker:current_simulated_user';

let app;
let auth: any;
let db: any;
let isFirebaseEnabled = false;

// Attempt standard Firebase setup
try {
  if (firebaseConfig.apiKey && firebaseConfig.apiKey !== 'PLACEHOLDER_API_KEY') {
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    } else {
      app = getApp();
      try {
        auth = getAuth(app);
      } catch {
        auth = initializeAuth(app, {
          persistence: getReactNativePersistence(AsyncStorage),
        });
      }
    }
    
    // Optimize Firestore connection for React Native (fixes network hangs and streaming issues)
    // Use try-catch to handle hot-reload where Firestore was already initialized
    try {
      db = initializeFirestore(app, {
        experimentalAutoDetectLongPolling: true
      });
    } catch {
      // Firestore already initialized (hot-reload), get existing instance
      db = getFirestore(app);
    }
    
    isFirebaseEnabled = true;
    console.log('Firebase successfully configured and active.');
  } else {
    console.log('Using simulated authentication sandboxed mode (Offline-first AsyncStorage fallback)');
  }
} catch (e) {
  console.log('Firebase config parsing skipped. Falling back to Simulated Sandbox:', e);
}

// Custom User Type for our Expense Tracker
export interface TrackerUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  isSimulated?: boolean;
}

// Local simulation variables for sandbox mode
let simulatedUser: TrackerUser | null = null;
const authListeners: Set<(user: TrackerUser | null) => void> = new Set();

const triggerListeners = (user: TrackerUser | null) => {
  authListeners.forEach(listener => listener(user));
};

const REGISTERED_EMAILS_KEY = '@expense_tracker:registered_emails';

// Seed simulated users with a demo account on startup so that default credentials work instantly
const seedDemoUser = async () => {
  try {
    const usersStr = await AsyncStorage.getItem(SIMULATED_USERS_KEY);
    if (!usersStr) {
      const demoUser = {
        uid: 'simulated-demo-uid',
        email: 'demo@example.com',
        displayName: 'Demo Explorer',
        password: 'Password@123',
        isSimulated: true,
      };
      await AsyncStorage.setItem(SIMULATED_USERS_KEY, JSON.stringify([demoUser]));
      await AsyncStorage.setItem(REGISTERED_EMAILS_KEY, JSON.stringify(['demo@example.com']));
    }
  } catch (e) {
    console.warn('Failed to seed demo user:', e);
  }
};
seedDemoUser();

/**
 * Persist registered emails locally to distinguish between
 * "User not found" and "Invalid username or password" for security-hardened Firebase.
 */
export async function markEmailAsRegistered(email: string) {
  try {
    const normalized = email.trim().toLowerCase();
    const listStr = await AsyncStorage.getItem(REGISTERED_EMAILS_KEY);
    const list: string[] = listStr ? JSON.parse(listStr) : [];
    if (!list.includes(normalized)) {
      list.push(normalized);
      await AsyncStorage.setItem(REGISTERED_EMAILS_KEY, JSON.stringify(list));
    }
  } catch (e) {
    console.error('Failed to mark email as registered:', e);
  }
}

async function isEmailRegistered(email: string): Promise<boolean> {
  try {
    const normalized = email.trim().toLowerCase();
    const listStr = await AsyncStorage.getItem(REGISTERED_EMAILS_KEY);
    const list: string[] = listStr ? JSON.parse(listStr) : [];
    return list.includes(normalized);
  } catch {
    return false;
  }
}

/**
 * Format raw Firebase errors into clear, descriptive, and user-friendly messages
 */
function formatFirebaseError(error: any): string {
  if (!error) return 'An unexpected authentication error occurred.';
  
  const errorCode = error.code || '';
  const errorMessage = error.message || '';
  
  if (errorCode.includes('invalid-credential') || errorMessage.includes('invalid-credential')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (errorCode.includes('user-not-found') || errorMessage.includes('user-not-found')) {
    return 'User not found, please sign up first';
  }
  if (errorCode.includes('wrong-password') || errorMessage.includes('wrong-password')) {
    return 'Incorrect password. Please try again.';
  }
  if (errorCode.includes('email-already-in-use') || errorMessage.includes('email-already-in-use')) {
    return 'This email address is already registered. Please sign in instead.';
  }
  if (errorCode.includes('invalid-email') || errorMessage.includes('invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (errorCode.includes('weak-password') || errorMessage.includes('weak-password')) {
    return 'Password is too weak. It must be at least 6 characters long.';
  }
  if (errorCode.includes('network-request-failed') || errorMessage.includes('network-request-failed')) {
    return 'Network error. Please check your internet connection and try again.';
  }
  if (errorCode.includes('too-many-requests') || errorMessage.includes('too-many-requests')) {
    return 'Too many login attempts. Access has been temporarily disabled. Please try again later.';
  }
  if (errorCode.includes('user-disabled') || errorMessage.includes('user-disabled')) {
    return 'This user account has been disabled. Please contact support.';
  }
  
  // Clean up generic firebase errors
  if (errorMessage.startsWith('Firebase:')) {
    return errorMessage
      .replace(/^Firebase:\s*/, '')
      .replace(/\s*\(auth\/[a-zA-Z-]+\)\.?$/, '')
      .trim();
  }
  
  return errorMessage || 'Authentication failed. Please try again.';
}

export const authService = {
  isFirebaseActive(): boolean {
    return isFirebaseEnabled;
  },

  /**
   * Listen to auth state transitions
   */
  onAuthStateChanged(callback: (user: TrackerUser | null) => void): () => void {
    if (isFirebaseEnabled && auth) {
      return onAuthStateChanged(auth, (user: FirebaseUser | null) => {
        if (user) {
          callback({
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || user.email?.split('@')[0] || 'User',
            photoURL: user.photoURL || undefined,
            isSimulated: false,
          });
        } else {
          callback(null);
        }
      });
    } else {
      // Simulation listener
      authListeners.add(callback);
      
      // Load current simulated user from AsyncStorage if not already loaded in memory
      AsyncStorage.getItem(CURRENT_SIMULATED_USER_KEY)
        .then(stored => {
          if (stored) {
            simulatedUser = JSON.parse(stored);
            callback(simulatedUser);
          } else {
            callback(simulatedUser);
          }
        })
        .catch(() => {
          callback(simulatedUser);
        });

      return () => {
        authListeners.delete(callback);
      };
    }
  },

  /**
   * Account Sign In
   */
  async signIn(email: string, password: string): Promise<TrackerUser> {
    const normalizedEmail = email.trim().toLowerCase();
    if (isFirebaseEnabled && auth) {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        // Successful login: mark email as registered
        await markEmailAsRegistered(email);

        // Store user profile details in Firestore (if enabled)
        if (db) {
          try {
            await retry(() => setDoc(doc(db, 'users', cred.user.uid), {
              uid: cred.user.uid,
              email: cred.user.email || '',
              displayName: cred.user.displayName || email.split('@')[0] || 'User',
              photoURL: cred.user.photoURL || '',
              updatedAt: new Date().toISOString(),
            }, { merge: true }));
          } catch (fsError: any) {
            console.error('Failed to save user profile to Firestore on sign-in:', fsError);
            throw new Error(`Signed in successfully, but failed to save profile details to Firestore: ${fsError.message}`);
          }
        }

        return {
          uid: cred.user.uid,
          email: cred.user.email || '',
          displayName: cred.user.displayName || email.split('@')[0] || 'User',
          isSimulated: false,
        };
      } catch (error: any) {
        const errorCode = error.code || '';
        const errorMessage = error.message || '';
        
        if (errorCode.includes('network-request-failed') || errorMessage.includes('network-request-failed')) {
          throw new Error('Network error. Please check your internet connection and try again.');
        }

        // Cross-reference local registered list to distinguish User Not Found vs Wrong Password
        const registered = await isEmailRegistered(normalizedEmail);
        if (registered) {
          throw new Error('Invalid username or password');
        } else {
          if (errorCode.includes('wrong-password') || errorMessage.includes('wrong-password')) {
            throw new Error('Invalid username or password');
          }
          throw new Error('User not found, please sign up first');
        }
      }
    } else {
      // Simulate account login locally by verifying against AsyncStorage
      if (!normalizedEmail || password.length < 6) {
        throw new Error('Invalid email or password (must be at least 6 characters).');
      }

      const usersStr = await AsyncStorage.getItem(SIMULATED_USERS_KEY);
      const users: Array<TrackerUser & { password?: string }> = usersStr ? JSON.parse(usersStr) : [];
      
      const emailExists = users.some(u => u.email.toLowerCase() === normalizedEmail);
      if (!emailExists) {
        throw new Error('User not found, please sign up first');
      }

      const foundUser = users.find(u => u.email.toLowerCase() === normalizedEmail && u.password === password);
      if (!foundUser) {
        throw new Error('Invalid username or password');
      }

      simulatedUser = {
        uid: foundUser.uid,
        email: foundUser.email,
        displayName: foundUser.displayName,
        isSimulated: true,
      };

      await AsyncStorage.setItem(CURRENT_SIMULATED_USER_KEY, JSON.stringify(simulatedUser));
      triggerListeners(simulatedUser);
      return simulatedUser;
    }
  },

  /**
   * Account Sign Up
   */
  async signUp(email: string, password: string, fullName: string): Promise<TrackerUser> {
    const normalizedEmail = email.trim().toLowerCase();
    if (isFirebaseEnabled && auth) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: fullName });
        await markEmailAsRegistered(email);

        // Store user record in Firebase Firestore database
        if (db) {
          try {
            await retry(() => setDoc(doc(db, 'users', cred.user.uid), {
              uid: cred.user.uid,
              email: normalizedEmail,
              displayName: fullName,
              createdAt: new Date().toISOString(),
            }));
            console.log('Successfully saved user details to Firestore.');
          } catch (fsError: any) {
            console.error('Failed to save user details to Firestore:', fsError);
            throw new Error(`Account created successfully, but user profile could not be saved to Firestore: ${fsError.message}. Make sure Cloud Firestore is enabled in your Firebase Console, and its Rules are set to test mode or allow authenticated writes!`);
          }
        }

        return {
          uid: cred.user.uid,
          email: cred.user.email || '',
          displayName: fullName,
          isSimulated: false,
        };
      } catch (error: any) {
        throw new Error(formatFirebaseError(error));
      }
    } else {
      // Simulate account signup locally using AsyncStorage
      if (!normalizedEmail || password.length < 6) {
        throw new Error('Could not create account. Verify parameters (password must be at least 6 characters).');
      }

      const usersStr = await AsyncStorage.getItem(SIMULATED_USERS_KEY);
      const users: Array<TrackerUser & { password?: string }> = usersStr ? JSON.parse(usersStr) : [];

      const exists = users.some(u => u.email.toLowerCase() === normalizedEmail);
      if (exists) {
        throw new Error('An account with this email already exists.');
      }

      const newUser = {
        uid: 'simulated-uid-' + Math.random().toString(36).substring(2, 9),
        email: normalizedEmail,
        displayName: fullName || email.split('@')[0],
        password: password,
        isSimulated: true,
      };

      users.push(newUser);
      await AsyncStorage.setItem(SIMULATED_USERS_KEY, JSON.stringify(users));

      // Mark email as registered locally
      await markEmailAsRegistered(normalizedEmail);

      simulatedUser = {
        uid: newUser.uid,
        email: newUser.email,
        displayName: newUser.displayName,
        isSimulated: true,
      };

      await AsyncStorage.setItem(CURRENT_SIMULATED_USER_KEY, JSON.stringify(simulatedUser));
      triggerListeners(simulatedUser);
      return simulatedUser;
    }
  },

  /**
   * Account Sign Out
   */
  async signOut(): Promise<void> {
    if (isFirebaseEnabled && auth) {
      await fbSignOut(auth);
    } else {
      simulatedUser = null;
      await AsyncStorage.removeItem(CURRENT_SIMULATED_USER_KEY);
      triggerListeners(null);
    }
  },

  /**
   * Update Profile Display Name in Auth and Firestore
   */
  async updateProfileName(fullName: string): Promise<void> {
    if (isFirebaseEnabled && auth && auth.currentUser) {
      // 1. Update Firebase Auth profile
      await updateProfile(auth.currentUser, { displayName: fullName });
      
      // 2. Update Firestore document
      if (db) {
        try {
          await setDoc(doc(db, 'users', auth.currentUser.uid), {
            uid: auth.currentUser.uid,
            email: auth.currentUser.email || '',
            displayName: fullName,
            updatedAt: new Date().toISOString()
          }, { merge: true });
          console.log('Successfully updated user display name in Firestore.');
        } catch (e) {
          console.error('Failed to update Firestore name:', e);
        }
      }
    } else {
      // Simulation mode
      if (simulatedUser) {
        simulatedUser.displayName = fullName;
        await AsyncStorage.setItem(CURRENT_SIMULATED_USER_KEY, JSON.stringify(simulatedUser));
        
        // Also update in simulated users database
        const usersStr = await AsyncStorage.getItem(SIMULATED_USERS_KEY);
        if (usersStr) {
          const users = JSON.parse(usersStr);
          const idx = users.findIndex((u: any) => u.uid === simulatedUser?.uid);
          if (idx !== -1) {
            users[idx].displayName = fullName;
            await AsyncStorage.setItem(SIMULATED_USERS_KEY, JSON.stringify(users));
          }
        }
        triggerListeners(simulatedUser);
      }
    }
  },

  /**
   * Update Profile Picture (photoURL) in Auth and Firestore
   */
  async updateProfilePicture(photoURL: string | null): Promise<void> {
    if (isFirebaseEnabled && auth && auth.currentUser) {
      // 1. Update Firebase Auth profile
      await updateProfile(auth.currentUser, { photoURL: photoURL || undefined });
      
      // 2. Update Firestore document
      if (db) {
        try {
          await setDoc(doc(db, 'users', auth.currentUser.uid), {
            uid: auth.currentUser.uid,
            email: auth.currentUser.email || '',
            photoURL: photoURL || '',
            updatedAt: new Date().toISOString()
          }, { merge: true });
          console.log('Successfully updated user photoURL in Firestore.');
        } catch (e) {
          console.error('Failed to update Firestore photoURL:', e);
        }
      }
    } else {
      // Simulation mode
      if (simulatedUser) {
        simulatedUser.photoURL = photoURL || undefined;
        await AsyncStorage.setItem(CURRENT_SIMULATED_USER_KEY, JSON.stringify(simulatedUser));
        
        // Also update in simulated users database
        const usersStr = await AsyncStorage.getItem(SIMULATED_USERS_KEY);
        if (usersStr) {
          const users = JSON.parse(usersStr);
          const idx = users.findIndex((u: any) => u.uid === simulatedUser?.uid);
          if (idx !== -1) {
            users[idx].photoURL = photoURL || undefined;
            await AsyncStorage.setItem(SIMULATED_USERS_KEY, JSON.stringify(users));
          }
        }
        triggerListeners(simulatedUser);
      }
    }
  },
};

export { db };

