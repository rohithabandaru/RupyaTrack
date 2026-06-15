// src/components/NotificationBanner.tsx

import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Platform } from 'react-native';
import { MotiView, AnimatePresence } from 'moti';
import { ThemeColors, spacing, fontSizes } from '../theme/theme';
import { AppNotification } from '../utils/notificationManager';
import { CustomIcon } from './CustomIcon';

interface NotificationBannerProps {
  notification: AppNotification | null;
  onDismiss: () => void;
  theme: ThemeColors;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({
  notification,
  onDismiss,
  theme,
}) => {
  // If notification is null, we still keep details of the previous active alert
  // to let Moti play the exit animation before the node disappears
  const displayNotif = notification || { id: 'dismissed', type: 'info', title: '', message: '' };

  let borderColor = theme.border;
  let iconName: import('./CustomIcon').IconType = 'info';
  let iconColor = theme.primary;
  let iconBg = theme.glow;

  if (displayNotif.type === 'critical') {
    borderColor = theme.expense;
    iconName = 'alert-circle';
    iconColor = theme.expense;
    iconBg = theme.expenseLight;
  } else if (displayNotif.type === 'warning') {
    borderColor = '#FF9F43';
    iconName = 'alert-circle';
    iconColor = '#FF9F43';
    iconBg = 'rgba(255, 159, 67, 0.1)';
  } else if (displayNotif.type === 'success') {
    borderColor = theme.income;
    iconName = 'check';
    iconColor = theme.income;
    iconBg = theme.incomeLight;
  }

  return (
    <AnimatePresence>
      {notification && (
        <MotiView
          key={displayNotif.id}
          from={{ opacity: 0, translateY: -120 }}
          animate={{ opacity: 1, translateY: 0 }}
          exit={{ opacity: 0, translateY: -120 }}
          transition={{ type: 'spring', damping: 15 }}
          style={[
            styles.bannerContainer, 
            { 
              backgroundColor: theme.surface, 
              borderColor: borderColor,
            },
            theme.cardShadow
          ]}
        >
          <TouchableOpacity 
            activeOpacity={0.9} 
            onPress={onDismiss} 
            style={styles.contentRow}
            accessibilityLabel={`Notification: ${displayNotif.title}. ${displayNotif.message}. Double tap to dismiss.`}
            accessibilityRole="alert"
          >
            <View style={[styles.iconBg, { backgroundColor: iconBg }]}>
              <CustomIcon name={iconName} color={iconColor} size={20} />
            </View>
            <View style={styles.textColumn}>
              <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                {displayNotif.title}
              </Text>
              <Text style={[styles.message, { color: theme.textMuted }]} numberOfLines={2}>
                {displayNotif.message}
              </Text>
            </View>
            <TouchableOpacity onPress={onDismiss} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel="Dismiss notification">
              <CustomIcon name="close" color={theme.textMuted} size={14} />
            </TouchableOpacity>
          </TouchableOpacity>
        </MotiView>
      )}
    </AnimatePresence>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 55 : 35, // Below standard status bars
    left: spacing.md,
    right: spacing.md,
    zIndex: 99999,
    borderRadius: 20,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
    elevation: 10,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBg: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  textColumn: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  title: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  message: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '600',
    marginTop: 2,
    lineHeight: 14,
  },
  closeBtn: {
    padding: spacing.xs,
  },
});

export default NotificationBanner;
