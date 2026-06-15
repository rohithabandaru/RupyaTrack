// App.tsx

import React, { useEffect, useCallback } from 'react';
import { StatusBar, StyleSheet, View, Text, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { Provider as PaperProvider } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeBiometrics from 'react-native-biometrics';
import Svg, { Path } from 'react-native-svg';
import { MotiView } from 'moti';

import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { authService } from './src/services/firebase';
import { CustomIcon } from './src/components/CustomIcon';
import { useTrackerStore } from './src/store/trackerStore';
import { notificationManager } from './src/utils/notificationManager';
import NotificationBanner from './src/components/NotificationBanner';

const rnBiometrics = new ReactNativeBiometrics({ allowDeviceCredentials: true });

function AppContent() {
    const { isDarkMode, theme, paperTheme } = useTheme();

    // Zustand Store integrations
    const {
        user,
        isAppLocked,
        isLoading,
        setUser,
        setAppLocked,
        setLoading,
        toggleTheme,
    } = useTrackerStore();

    const [activeNotif, setActiveNotif] = React.useState<import('./src/utils/notificationManager').AppNotification | null>(null);
    const startupChecksRun = React.useRef(false);
    const activeTimeoutRef = React.useRef<any>(null);
    const hasInitialAuthResolved = React.useRef(false);

    // Subscribe to notification alerts
    useEffect(() => {
        const unsubscribe = notificationManager.subscribe((newNotif) => {
            if (activeTimeoutRef.current) {
                clearTimeout(activeTimeoutRef.current);
            }
            setActiveNotif(newNotif);
            // Dismiss after 4.5 seconds
            activeTimeoutRef.current = setTimeout(() => {
                setActiveNotif(prev => prev?.id === newNotif.id ? null : prev);
                activeTimeoutRef.current = null;
            }, 4500);
        });
        return () => {
            unsubscribe();
            if (activeTimeoutRef.current) {
                clearTimeout(activeTimeoutRef.current);
            }
        };
    }, []);

    // Perform daily logging and bill alerts on startup
    useEffect(() => {
        if (!user) {
            startupChecksRun.current = false;
            return;
        }

        if (!isLoading && !startupChecksRun.current) {
            startupChecksRun.current = true;

            let t1: any = null;
            let t2: any = null;
            let t3: any = null;

            const setupTimers = (txs: any[]) => {
                t1 = setTimeout(() => {
                    notificationManager.checkDailyLoggingReminder(txs);
                }, 3000);

                t2 = setTimeout(() => {
                    notificationManager.checkPlannedTransactions(txs);
                }, 6000);

                if (new Date().getDate() === 1) {
                    t3 = setTimeout(() => {
                        notificationManager.checkMonthlySummary(txs);
                    }, 9000);
                }
            };

            const store = useTrackerStore.getState();
            if (store.transactions.length === 0) {
                store.loadTransactions().then(() => {
                    setupTimers(useTrackerStore.getState().transactions);
                }).catch((err) => {
                    console.warn('Failed to load transactions on startup checks:', err);
                });
            } else {
                setupTimers(store.transactions);
            }

            return () => {
                if (t1) clearTimeout(t1);
                if (t2) clearTimeout(t2);
                if (t3) clearTimeout(t3);
            };
        }
    }, [isLoading, user]);

    const triggerBiometricAuth = useCallback(async () => {
        try {
            const { success } = await rnBiometrics.simplePrompt({
                promptMessage: 'Verify your identity to access RupyaTrack',
                cancelButtonText: 'Cancel',
            });

            if (success) {
                setAppLocked(false);
            } else {
                // User cancelled native prompt
                Alert.alert(
                    'Authentication Required',
                    'You must verify your identity to access your financial data.',
                    [
                        { text: 'TRY AGAIN', onPress: () => triggerBiometricAuth() },
                        { text: 'LOG OUT', style: 'destructive', onPress: async () => { await authService.signOut(); setAppLocked(false); setUser(null); } },
                    ],
                    { cancelable: false }
                );
            }
        } catch (error) {
            console.warn('Biometric auth error:', error);
            Alert.alert(
                'Biometric Unavailable',
                'Your device does not support biometrics or none are enrolled. Unlock secure entry?',
                [
                    { text: 'UNLOCK', onPress: () => setAppLocked(false) },
                    { text: 'LOG OUT', style: 'destructive', onPress: async () => { await authService.signOut(); setAppLocked(false); setUser(null); } },
                ],
                { cancelable: false }
            );
        }
    }, [setAppLocked, setUser]);

    // Sync themeContext to store theme initially
    useEffect(() => {
        toggleTheme(isDarkMode);
    }, [isDarkMode, toggleTheme]);

    // Load cached user profile on mount to prevent layout flicker/profile picture disappear
    useEffect(() => {
        const loadCachedUser = async () => {
            try {
                const cached = await AsyncStorage.getItem('@expense_tracker:cached_user');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    // Only load cached if there's no current user in memory
                    if (!useTrackerStore.getState().user) {
                        setUser(parsed);
                    }
                }
            } catch (err) {
                console.warn('Failed to load cached user profile:', err);
            }
        };
        loadCachedUser();
    }, [setUser]);

    // Auto-trigger biometric prompt when lock screen mounts
    useEffect(() => {
        if (isAppLocked) {
            const t = setTimeout(() => {
                triggerBiometricAuth();
            }, 600);
            return () => clearTimeout(t);
        }
    }, [isAppLocked, triggerBiometricAuth]);

    useEffect(() => {
        let authResolved = false;
        let timerDone = false;

        const tryFinish = () => {
            if (authResolved && timerDone) {
                setLoading(false);
            }
        };

        // 1. Wait minimum 2.2 seconds for splash screen display
        const timer = setTimeout(() => {
            timerDone = true;
            tryFinish();
        }, 2200);

        // 2. Listen for auth state resolution and pipe to Zustand
        const unsubscribeAuth = authService.onAuthStateChanged(async (currentUser) => {
            const isFirstResolve = !hasInitialAuthResolved.current;
            hasInitialAuthResolved.current = true;

            setUser(currentUser);
            authResolved = true;

            if (currentUser && isFirstResolve) {
                try {
                    const isBioEnabled = await AsyncStorage.getItem('@expense_tracker:biometric_lock');
                    if (isBioEnabled === 'true') {
                        setAppLocked(true);
                    }
                } catch (e) {
                    console.warn('Failed to load biometric lock preference:', e);
                }
            }
            tryFinish();
        });

        return () => {
            clearTimeout(timer);
            unsubscribeAuth();
        };
    }, [setUser, setAppLocked, setLoading]);

    if (isAppLocked) {
        return (
            <PaperProvider theme={paperTheme}>
                <StatusBar barStyle="light-content" backgroundColor="#0D0E12" translucent />
                <View style={lockStyles.lockContainer}>
                    {/* Header */}
                    <MotiView
                        from={{ opacity: 0, translateY: -20 }}
                        animate={{ opacity: 1, translateY: 0 }}
                        transition={{ type: 'spring', damping: 15 }}
                        style={lockStyles.lockHeader}
                    >
                        <View style={lockStyles.logoCircle}>
                            <CustomIcon name="cash" color="#45AAF2" size={32} />
                        </View>
                        <Text style={lockStyles.lockTitle}>RUPYATRACK</Text>
                        <Text style={lockStyles.lockSubtitle}>FINANCIAL SECURE ENTRY</Text>
                    </MotiView>

                    {/* Secure Biometric Scanner Trigger */}
                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={triggerBiometricAuth}
                        style={lockStyles.fingerprintButton}
                        accessibilityLabel="Scan fingerprint or face to unlock app"
                        accessibilityRole="button"
                    >
                        {/* Glowing outer pulse rings */}
                        <View style={lockStyles.scannerOuterWrapper}>
                            <MotiView
                                from={{ scale: 0.9, opacity: 0.6 }}
                                animate={{ scale: 1.35, opacity: 0 }}
                                transition={{
                                    type: 'timing',
                                    duration: 2000,
                                    loop: true,
                                }}
                                style={lockStyles.pulsingGlow}
                            />
                            <MotiView
                                from={{ scale: 0.9, opacity: 0.4 }}
                                animate={{ scale: 1.6, opacity: 0 }}
                                transition={{
                                    type: 'timing',
                                    duration: 2000,
                                    delay: 800,
                                    loop: true,
                                }}
                                style={lockStyles.pulsingGlow}
                            />
                            <View style={lockStyles.glowingCircle}>
                                {/* Custom Fingerprint vector paths */}
                                <Svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round">
                                    <Path d="M12 2a10 10 0 0 0-8 4" />
                                    <Path d="M19.5 9.5a8 8 0 0 0-15 0" />
                                    <Path d="M12 15a3 3 0 0 1-3-3" />
                                    <Path d="M15.5 12.5a5 5 0 0 0-7 0" />
                                    <Path d="M12 18.5a6.5 6.5 0 0 0 4.5-4.5" />
                                    <Path d="M9.5 21a9 9 0 0 1 5-15" />
                                    <Path d="M7 17.5A6.5 6.5 0 0 1 12 8.5a6.5 6.5 0 0 1 5 2" />
                                    <Path d="M12 22v-3.5" />
                                </Svg>
                            </View>
                        </View>
                        <MotiView
                            from={{ opacity: 0.6 }}
                            animate={{ opacity: 1 }}
                            transition={{ type: 'timing', duration: 1000, loop: true, repeatReverse: true }}
                        >
                            <Text style={lockStyles.tapText}>TAP TO UNLOCK SECURE ENTRY</Text>
                        </MotiView>
                    </TouchableOpacity>

                    {/* Switch/Logout action */}
                    <MotiView
                        from={{ opacity: 0, translateY: 15 }}
                        animate={{ opacity: 1, translateY: 0 }}
                        transition={{ type: 'timing', duration: 400, delay: 300 }}
                        style={lockStyles.switchUserBtnWrapper}
                    >
                        <TouchableOpacity
                            onPress={async () => {
                                await authService.signOut();
                                setAppLocked(false);
                                setUser(null);
                            }}
                            style={lockStyles.switchUserBtn}
                            accessibilityLabel="Log out or switch user account"
                            accessibilityRole="button"
                        >
                            <Text style={lockStyles.switchUserText}>SWITCH ACCOUNT / LOGOUT</Text>
                        </TouchableOpacity>
                    </MotiView>
                </View>
            </PaperProvider>
        );
    }

    return (
        <PaperProvider theme={paperTheme}>
            <NavigationContainer key={isLoading ? 'loading' : user ? 'auth-success' : 'auth-failed'}>
                <StatusBar
                    barStyle={isDarkMode ? 'light-content' : 'dark-content'}
                    backgroundColor="transparent"
                    translucent
                />
                <AppNavigator theme={theme} user={user} isLoading={isLoading} />
            </NavigationContainer>
            
            <NotificationBanner
                notification={activeNotif}
                onDismiss={() => setActiveNotif(null)}
                theme={theme}
            />
        </PaperProvider>
    );
}

const lockStyles = StyleSheet.create({
    lockContainer: {
        flex: 1,
        backgroundColor: '#0D0E12',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 30,
    },
    lockHeader: {
        alignItems: 'center',
        marginBottom: 50,
    },
    logoCircle: {
        width: 72,
        height: 72,
        borderRadius: 24,
        backgroundColor: '#1E202C',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
        borderWidth: 1.5,
        borderColor: '#45AAF230',
    },
    lockTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: '#FFFFFF',
        letterSpacing: 2,
    },
    lockSubtitle: {
        fontSize: 10,
        fontWeight: '800',
        color: '#45AAF2',
        letterSpacing: 3,
        marginTop: 6,
        textTransform: 'uppercase',
    },
    fingerprintButton: {
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 40,
    },
    scannerOuterWrapper: {
        position: 'relative',
        width: 110,
        height: 110,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pulsingGlow: {
        position: 'absolute',
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: '#45AAF2',
    },
    glowingCircle: {
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: '#1A1A22',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#45AAF2',
        shadowColor: '#45AAF2',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 15,
        elevation: 8,
        zIndex: 1,
    },
    tapText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1.5,
        marginTop: 20,
        textTransform: 'uppercase',
    },
    switchUserBtnWrapper: {
        position: 'absolute',
        bottom: 50,
    },
    switchUserBtn: {
        padding: 10,
    },
    switchUserText: {
        color: '#FF4757',
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1.5,
        textTransform: 'uppercase',
    },
});

export const App = () => {
    return (
        <SafeAreaProvider>
            <ThemeProvider>
                <AppContent />
            </ThemeProvider>
        </SafeAreaProvider>
    );
};

export default App;
