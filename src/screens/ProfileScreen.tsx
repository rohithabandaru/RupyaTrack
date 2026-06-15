// src/screens/ProfileScreen.tsx

import React, { useState, useCallback } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  Switch, 
  ScrollView, 
  Alert,
  Platform,
  TextInput,
  Image,
  Modal
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeBiometrics from 'react-native-biometrics';
import { MotiView, AnimatePresence } from 'moti';

import { useTrackerStore } from '../store/trackerStore';
import { authService } from '../services/firebase';
import { spacing, fontSizes } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import GradientBackground from '../components/GradientBackground';
import { CustomIcon } from '../components/CustomIcon';
import { exportService } from '../utils/exportUtils';
export const ProfileScreen: React.FC = () => {
  const { isDarkMode, theme, toggleTheme } = useTheme();

  // Zustand Store integrations
  const {
    user,
    setUser,
    transactions,
    clearLocalCache,
    fetchAndUpdateUserProfile,
  } = useTrackerStore();

  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [syncEnabled, setSyncEnabled] = useState(true);
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  const handleExportCSV = async () => {
    await exportService.shareCSV(transactions);
  };

  const handleExportStatement = async () => {
    const displayName = user?.displayName || 'Fintech Explorer';
    const email = user?.email || 'simulated.offline@rupyatrack.com';
    await exportService.shareHTMLStatement(transactions, displayName, email);
  };

  // Profile editing states
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);

  // Profile picture customization states
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);

  // Safe preset list of beautiful premium avatars
  const PRESET_AVATARS = [
    { id: 'av1', url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80', label: 'Tech Pro' },
    { id: 'av2', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80', label: 'Creative Designer' },
    { id: 'av3', url: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&h=150&q=80', label: 'Financial Advisor' },
    { id: 'av4', url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&h=150&q=80', label: 'Manager' },
    { id: 'av5', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&h=150&q=80', label: 'Neon Robot' },
    { id: 'av6', url: 'https://images.unsplash.com/photo-1628157582853-a796fa650a6a?auto=format&fit=crop&w=150&h=150&q=80', label: 'Abstract Gamer' },
  ];

  const handleSelectAvatar = async (url: string | null) => {
    if (!user) return;
    const originalPhotoURL = user.photoURL;
    setIsSavingAvatar(true);
    setAvatarLoadError(false); 
    // Optimistically update the avatar and close modal immediately
    setUser({ ...user, photoURL: url || undefined });
    setAvatarModalVisible(false);
    try {
      await authService.updateProfilePicture(url);
      Alert.alert('Success', url ? 'Profile picture updated successfully.' : 'Profile picture reset to initials.');
    } catch (err: any) {
      // Revert if the write failed
      setUser({ ...user, photoURL: originalPhotoURL });
      Alert.alert('Error', err.message || 'Failed to update profile picture.');
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const handleLaunchGallery = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 300,
        maxHeight: 300,
        includeBase64: false,
      },
      async (response) => {
        if (response.didCancel) {
          console.log('User cancelled image picker');
        } else if (response.errorCode) {
          Alert.alert('Error', response.errorMessage || 'Failed to pick image');
        } else if (response.assets && response.assets[0].uri) {
          const selectedUri = response.assets[0].uri;
          await handleSelectAvatar(selectedUri);
        }
      }
    );
  };

  const handleSaveName = async () => {
    if (!newName.trim()) {
      Alert.alert('Invalid Name', 'Please enter a valid full name.');
      return;
    }
    if (!user) return;
    const originalName = user.displayName;
    setIsSavingName(true);
    // Optimistically update full name and hide editor immediately
    setUser({ ...user, displayName: newName.trim() });
    setIsEditingName(false);
    try {
      await authService.updateProfileName(newName.trim());
      Alert.alert('Success', 'Display name successfully updated.');
    } catch (err: any) {
      // Revert if the write failed
      setUser({ ...user, displayName: originalName });
      Alert.alert('Error', err.message || 'Failed to update name.');
    } finally {
      setIsSavingName(false);
    }
  };

  const handleToggleBiometric = async (value: boolean) => {
    if (value) {
      try {
        const rnBiometrics = new ReactNativeBiometrics({ allowDeviceCredentials: true });
        const { available, biometryType } = await rnBiometrics.isSensorAvailable();

        if (!available) {
          Alert.alert(
            'Biometrics Unavailable',
            'Your device does not have fingerprint or face recognition set up. Please configure biometrics in your device settings first.'
          );
          setBiometricEnabled(false);
          return;
        }

        const { success } = await rnBiometrics.simplePrompt({
          promptMessage: 'Verify your identity to enable biometric lock',
          cancelButtonText: 'Cancel',
        });

        if (success) {
          await AsyncStorage.setItem('@expense_tracker:biometric_lock', 'true');
          setBiometricEnabled(true);
          const biometricName = biometryType === 'FaceID' ? 'Face ID' : biometryType === 'Biometrics' ? 'Fingerprint' : 'Biometric';
          Alert.alert('Security Configured', `${biometricName} lock successfully enabled. Your app is now protected.`);
        } else {
          setBiometricEnabled(false);
        }
      } catch (error) {
        console.warn('Biometric enrollment error:', error);
        Alert.alert('Error', 'Failed to configure biometric security. Please try again.');
        setBiometricEnabled(false);
      }
    } else {
      try {
        const rnBiometrics = new ReactNativeBiometrics({ allowDeviceCredentials: true });
        const { success } = await rnBiometrics.simplePrompt({
          promptMessage: 'Verify your identity to disable biometric lock',
          cancelButtonText: 'Cancel',
        });

        if (success) {
          await AsyncStorage.setItem('@expense_tracker:biometric_lock', 'false');
          setBiometricEnabled(false);
          Alert.alert('Security Disabled', 'Biometric login lock has been deactivated.');
        } else {
          setBiometricEnabled(true);
        }
      } catch {
        Alert.alert('Error', 'Failed to disable biometric preferences.');
        setBiometricEnabled(true);
      }
    }
  };

  const userUid = user?.uid;

  useFocusEffect(
    useCallback(() => {
      const loadSettings = async () => {
        try {
          const val = await AsyncStorage.getItem('@expense_tracker:biometric_lock');
          setBiometricEnabled(val === 'true');
        } catch (e) {
          console.warn('Failed to load biometric lock:', e);
        }
      };
      loadSettings();
      
      if (userUid) {
        fetchAndUpdateUserProfile(userUid);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fetchAndUpdateUserProfile, userUid])
  );

  const handleSignOut = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'CANCEL', style: 'cancel' },
        { 
          text: 'LOG OUT', 
          style: 'destructive',
          onPress: async () => {
            await authService.signOut();
            setUser(null);
          }
        }
      ]
    );
  };

  const handleResetCache = () => {
    Alert.alert(
      'Clear Transaction Cache',
      'This will remove all records and reset the ledger. Continue?',
      [
        { text: 'CANCEL', style: 'cancel' },
        { 
          text: 'RESET', 
          style: 'destructive',
          onPress: async () => {
            await clearLocalCache();
            Alert.alert('Cache Reset', 'Ledger successfully wiped. Returning to default mocks.');
          }
        }
      ]
    );
  };

  return (
    <GradientBackground theme={theme} isDark={isDarkMode}>
      <View style={styles.container}>
        
        {/* Navigation Header */}
        <MotiView
          from={{ opacity: 0, translateY: -15 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', damping: 15 }}
          style={styles.headerRow}
        >
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            USER PROFILE & SETTINGS
          </Text>
        </MotiView>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          
          {/* Avatar Profile Board with Moti Spring Scale */}
          <MotiView 
            from={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', damping: 20 }}
            style={[styles.avatarBoard, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}
          >
            <TouchableOpacity 
              activeOpacity={0.8} 
              onPress={() => { setCustomAvatarUrl(user?.photoURL || ''); setAvatarModalVisible(true); }}
              style={styles.avatarContainer}
              accessibilityLabel="Change avatar image"
              accessibilityRole="imagebutton"
            >
              {user?.photoURL && !avatarLoadError ? (
                <Image 
                  source={{ uri: user.photoURL }} 
                  style={styles.avatarImage} 
                  onError={() => setAvatarLoadError(true)}
                />
              ) : (
                <View style={[styles.avatarCircle, { backgroundColor: theme.primaryGradient[0] }]}>
                  <Text style={styles.avatarLetter}>
                    {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'F'}
                  </Text>
                </View>
              )}
              <View style={[styles.cameraBadge, { backgroundColor: theme.primary }]}>
                <CustomIcon name="plus" color="#FFFFFF" size={10} />
              </View>
            </TouchableOpacity>

            <AnimatePresence>
              {isEditingName ? (
                <MotiView 
                  from={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: 'spring', damping: 15 }}
                  style={styles.editNameContainer}
                >
                  <TextInput
                    style={[styles.editNameInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }]}
                    value={newName}
                    onChangeText={setNewName}
                    placeholder="Enter Full Name"
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="words"
                    accessibilityLabel="Edit display name"
                  />
                  <View style={styles.editBtnRow}>
                    <TouchableOpacity 
                      onPress={handleSaveName} 
                      disabled={isSavingName}
                      style={[styles.editActionBtn, { backgroundColor: theme.primary }]}
                    >
                      <Text style={styles.editActionText}>{isSavingName ? 'SAVING...' : 'SAVE'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      onPress={() => setIsEditingName(false)} 
                       
                      style={[styles.editActionBtn, styles.cancelActionBtn, { borderColor: theme.border }]}
                    >
                      <Text style={[styles.editActionText, { color: theme.text }]}>CANCEL</Text>
                    </TouchableOpacity>
                  </View>
                </MotiView>
              ) : (
                <MotiView 
                  from={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={styles.nameRow}
                >
                  <Text style={[styles.userName, { color: theme.text }]}>
                    {user?.displayName || 'Fintech Elite User'}
                  </Text>
                  <TouchableOpacity 
                    onPress={() => { setNewName(user?.displayName || ''); setIsEditingName(true); }}
                    style={styles.editNameBtn}
                    accessibilityLabel="Edit name button"
                    accessibilityRole="button"
                  >
                    <CustomIcon name="note" color={theme.primary} size={15} />
                  </TouchableOpacity>
                </MotiView>
              )}
            </AnimatePresence>

            <Text style={[styles.userEmail, { color: theme.textMuted }]}>
              {user?.email || 'simulated.offline@rupyatrack.com'}
            </Text>
            <View style={[styles.badgeContainer, { backgroundColor: theme.primary + '18' }]}>
              <Text style={[styles.badgeLabel, { color: theme.primary }]}>
                {user?.isSimulated ? 'LOCAL SANDBOX MODE' : 'FIREBASE CONNECTED'}
              </Text>
            </View>
          </MotiView>

          {/* Configuration Sections */}
          <View style={styles.settingsSection}>
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>THEMING & SECURITY</Text>
            
            {/* Dark Mode Switch */}
            <MotiView 
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 400, delay: 100 }}
              style={[styles.settingRow, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}
            >
              <View style={styles.rowLeft}>
                <CustomIcon name="chart-bar" color={theme.primary} size={20} />
                <Text style={[styles.rowLabel, { color: theme.text }]}>Dark Theme</Text>
              </View>
              <Switch
                value={isDarkMode}
                onValueChange={toggleTheme}
                trackColor={{ false: theme.border, true: theme.primary + '80' }}
                thumbColor={isDarkMode ? theme.primary : '#FFFFFF'}
                accessibilityLabel="Dark Theme toggle"
              />
            </MotiView>

            {/* Biometric Switch */}
            <MotiView 
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 400, delay: 150 }}
              style={[styles.settingRow, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}
            >
              <View style={styles.rowLeft}>
                <CustomIcon name="account" color={theme.primary} size={20} />
                <Text style={[styles.rowLabel, { color: theme.text }]}>Biometric Lock (FaceID/Fingerprint)</Text>
              </View>
              <Switch
                value={biometricEnabled}
                onValueChange={handleToggleBiometric}
                trackColor={{ false: theme.border, true: theme.primary + '80' }}
                thumbColor={biometricEnabled ? theme.primary : '#FFFFFF'}
                accessibilityLabel="Biometric securing toggle"
              />
            </MotiView>
          </View>

          {/* Operational actions */}
          <View style={styles.settingsSection}>
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>DATA UTILITIES</Text>
            
            {/* Sync Status Info */}
            <MotiView 
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 400, delay: 200 }}
              style={[styles.settingRow, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}
            >
              <View style={styles.rowLeft}>
                <CustomIcon name="calendar" color={theme.secondary} size={20} />
                <Text style={[styles.rowLabel, { color: theme.text }]}>Continuous Cloud Syncing</Text>
              </View>
              <Switch
                value={syncEnabled}
                onValueChange={setSyncEnabled}
                trackColor={{ false: theme.border, true: theme.secondary + '80' }}
                thumbColor={syncEnabled ? theme.secondary : '#FFFFFF'}
                accessibilityLabel="Continuous Syncing toggle"
              />
            </MotiView>

            {/* Reset Cache action */}
            <MotiView 
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 400, delay: 250 }}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleResetCache}
                style={[styles.settingRow, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}
                accessibilityLabel="Reset ledger data cache"
                accessibilityRole="button"
              >
                <View style={styles.rowLeft}>
                  <CustomIcon name="trash" color={theme.expense} size={20} />
                  <Text style={[styles.rowLabel, { color: theme.text }]}>Reset Transaction Cache</Text>
                </View>
                <CustomIcon name="chevron-right" color={theme.textMuted} size={16} />
              </TouchableOpacity>
            </MotiView>
          </View>

          {/* Reports & Exports Actions */}
          <View style={styles.settingsSection}>
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>REPORTS & EXPORTS</Text>
            
            {/* Export CSV action */}
            <MotiView 
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 400, delay: 200 }}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleExportCSV}
                style={[styles.settingRow, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}
                accessibilityLabel="Export transactions to CSV spreadsheet"
                accessibilityRole="button"
              >
                <View style={styles.rowLeft}>
                  <CustomIcon name="file-document" color={theme.primary} size={20} />
                  <Text style={[styles.rowLabel, { color: theme.text }]}>Export Transactions to CSV</Text>
                </View>
                <CustomIcon name="chevron-right" color={theme.textMuted} size={16} />
              </TouchableOpacity>
            </MotiView>

            {/* Export HTML Statement action */}
            <MotiView 
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 400, delay: 250 }}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleExportStatement}
                style={[styles.settingRow, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}
                accessibilityLabel="Generate monthly financial statement sheet"
                accessibilityRole="button"
              >
                <View style={styles.rowLeft}>
                  <CustomIcon name="chart-bar" color={theme.primary} size={20} />
                  <Text style={[styles.rowLabel, { color: theme.text }]}>Generate Financial Statement</Text>
                </View>
                <CustomIcon name="chevron-right" color={theme.textMuted} size={16} />
              </TouchableOpacity>
            </MotiView>
          </View>

          {/* Logout Action */}
          <MotiView
            from={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'timing', duration: 400, delay: 300 }}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleSignOut}
              style={[styles.logoutBtn, { borderColor: theme.expense, backgroundColor: theme.expense + '12' }]}
              accessibilityLabel="Log out of application"
              accessibilityRole="button"
            >
              <Text style={[styles.logoutBtnText, { color: theme.expense }]}>LOGOUT</Text>
            </TouchableOpacity>
          </MotiView>

          <View style={styles.bottomSpacer} />

        </ScrollView>

        {/* Profile Picture Selector Modal */}
        <Modal
          visible={avatarModalVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setAvatarModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            {/* Sliding animation on modal card container */}
            <MotiView 
              from={{ opacity: 0, scale: 0.9, translateY: 30 }}
              animate={{ opacity: 1, scale: 1, translateY: 0 }}
              transition={{ type: 'spring', damping: 15 }}
              style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>CHOOSE PROFILE PICTURE</Text>
                <TouchableOpacity onPress={() => setAvatarModalVisible(false)} style={styles.modalCloseBtn}>
                  { }
                  <Text style={[styles.modalCloseIcon, { color: theme.textMuted }]}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Avatar Preset Grid */}
              <Text style={[styles.modalSubtitle, { color: theme.textMuted }]}>SELECT A PREMIUM AVATAR</Text>
              <View style={styles.avatarGrid}>
                {PRESET_AVATARS.map((av) => {
                  const isSelected = user?.photoURL === av.url;
                  return (
                    <TouchableOpacity
                      key={av.id}
                      activeOpacity={0.8}
                      onPress={() => handleSelectAvatar(av.url)}
                      style={[
                        styles.avatarItem,
                         
                        isSelected && [styles.avatarItemSelected, { borderColor: theme.primary }]
                      ]}
                      accessibilityLabel={`Avatar preset ${av.label}`}
                    >
                      <Image source={{ uri: av.url }} style={styles.avatarItemImage} />
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Gallery Picker Section */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleLaunchGallery}
                style={[styles.galleryActionBtn, { backgroundColor: theme.primary }]}
                accessibilityLabel="Choose from device library"
                accessibilityRole="button"
              >
                <Text style={styles.galleryActionText}>SELECT FROM DEVICE GALLERY</Text>
              </TouchableOpacity>

              {/* Custom URL Input Section */}
              <Text style={[styles.modalSubtitle, { color: theme.textMuted, marginTop: spacing.xs }]}>
                OR PASTE A CUSTOM IMAGE URL
              </Text>
              <View style={[styles.customUrlRow, { borderColor: theme.border, backgroundColor: theme.background }]}>
                <TextInput
                  style={[styles.customUrlInput, { color: theme.text }]}
                  placeholder="https://example.com/avatar.jpg"
                  placeholderTextColor={theme.textMuted}
                  value={customAvatarUrl}
                  onChangeText={setCustomAvatarUrl}
                  autoCapitalize="none"
                  keyboardType="url"
                  accessibilityLabel="Custom avatar image url input"
                />
              </View>

              <View style={styles.modalActionButtons}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleSelectAvatar(customAvatarUrl)}
                  disabled={isSavingAvatar || !customAvatarUrl.trim()}
                  style={[styles.modalActionBtn, { backgroundColor: theme.primary }]}
                  accessibilityLabel="Apply custom URL"
                  accessibilityRole="button"
                >
                  <Text style={styles.modalActionText}>APPLY URL</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleSelectAvatar(null)}
                  disabled={isSavingAvatar || !user?.photoURL}
                   
                  style={[styles.modalActionBtn, styles.resetActionBtn, { borderColor: theme.expense }]}
                  accessibilityLabel="Reset to initials"
                  accessibilityRole="button"
                >
                  <Text style={[styles.modalActionText, { color: theme.expense }]}>RESET TO INITIALS</Text>
                </TouchableOpacity>
              </View>

            </MotiView>
          </View>
        </Modal>

      </View>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? spacing.sm : spacing.md + 10,
    paddingBottom: spacing.sm,
  },
  headerTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  avatarBoard: {
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: spacing.xl,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarLetter: {
    color: '#FFFFFF',
    fontSize: fontSizes.xxl - 6,
    fontWeight: '800',
  },
  userName: {
    fontSize: fontSizes.lg,
    fontWeight: '800',
  },
  userEmail: {
    fontSize: fontSizes.sm,
    marginTop: 4,
    fontWeight: '500',
  },
  badgeContainer: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: spacing.md,
  },
  badgeLabel: {
    fontSize: fontSizes.xs - 3,
    fontWeight: '800',
    letterSpacing: 1,
  },
  settingsSection: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: spacing.sm,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 20,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.sm,
    height: 60,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowLabel: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    marginLeft: spacing.md,
  },
  logoutBtn: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    height: 56,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtnText: {
    fontSize: fontSizes.sm,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  editNameBtn: {
    marginLeft: spacing.sm,
    padding: spacing.xs,
  },
  editNameContainer: {
    width: '85%',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  editNameInput: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: fontSizes.sm,
    fontWeight: '600',
    textAlign: 'center',
  },
  editBtnRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    justifyContent: 'center',
    gap: spacing.sm,
  },
  editActionBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editActionText: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: spacing.md,
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    elevation: 3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    borderWidth: 1,
    padding: spacing.lg,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  modalCloseBtn: {
    padding: spacing.xs,
  },
  modalSubtitle: {
    fontSize: fontSizes.xs - 3,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: spacing.sm,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  avatarItem: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarItemImage: {
    width: '100%',
    height: '100%',
  },
  customUrlRow: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  customUrlInput: {
    fontSize: fontSizes.xs,
    fontWeight: '600',
  },
  modalActionButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modalActionBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActionText: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  galleryActionBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    elevation: 2,
  },
  galleryActionText: {
    color: '#FFFFFF',
    fontSize: fontSizes.xs - 1,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  bottomSpacer: {
    height: 60,
  },
  cancelActionBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
  },
  modalCloseIcon: {
    fontSize: 15,
    fontWeight: '800',
  },
  avatarItemSelected: {
    borderWidth: 2,
  },
  resetActionBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
  },
});

export default ProfileScreen;
