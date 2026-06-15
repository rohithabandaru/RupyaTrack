// src/components/TransactionItem.tsx
/* eslint-disable react-native/no-inline-styles */

import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Transaction, CATEGORIES } from '../services/storage';
import { ThemeColors, spacing, fontSizes } from '../theme/theme';
import { CustomIcon } from './CustomIcon';
import { formatRupee } from './StatCard';

interface TransactionItemProps {
    transaction: Transaction;
    theme: ThemeColors;
    onPress?: () => void;
    onEdit?: () => void;
    onDelete?: () => void;
    isUpcoming?: boolean;
}

export const TransactionItem: React.FC<TransactionItemProps> = ({
    transaction,
    theme,
    onPress,
    onEdit,
    onDelete,
    isUpcoming = false,
}) => {
    const { amount, type, category, date, note } = transaction;
    const catInfo = CATEGORIES[category] || { name: category, color: '#999', icon: 'cash' };

    const isIncome = type === 'income';

    // Format date readable
    const formatTxDate = (isoString: string) => {
        const d = new Date(isoString);
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    };

    return (
        <TouchableOpacity
            activeOpacity={0.8}
            onPress={onPress}

            style={[
                styles.container,
                {
                    backgroundColor: theme.card,
                    borderColor: isUpcoming ? theme.primary + '60' : theme.border,
                    borderStyle: isUpcoming ? 'dashed' : 'solid',
                    borderWidth: isUpcoming ? 1.5 : 1,
                },
                theme.cardShadow,
            ]}
        >
            <View style={styles.leftWrapper}>
                {/* Category Circular Gradient Backdrop Icon */}
                <View style={[styles.iconContainer, { backgroundColor: catInfo.color + '15' }]}>
                    <CustomIcon name={catInfo.icon as any} color={catInfo.color} size={20} />
                </View>

                <View style={styles.textContainer}>
                    <Text style={[styles.noteText, { color: theme.text }]} numberOfLines={1}>
                        {note || catInfo.name}
                    </Text>
                    <View style={styles.metaRow}>
                        {isUpcoming ? (
                            <View style={[styles.plannedBadge, { backgroundColor: theme.primary + '15' }]}>
                                <CustomIcon name="calendar" color={theme.primary} size={11} />
                                <Text style={[styles.plannedText, { color: theme.primary }]}>
                                    PLANNED
                                </Text>
                            </View>
                        ) : (
                            <View style={[styles.categoryBadge, { backgroundColor: theme.border }]}>
                                <Text style={[styles.categoryText, { color: theme.textMuted }]}>
                                    {catInfo.name}
                                </Text>
                            </View>
                        )}
                        <Text style={[styles.dateText, { color: theme.textMuted }]}>
                            {formatTxDate(date)}
                        </Text>
                    </View>
                </View>
            </View>

            <View style={styles.rightWrapper}>
                <Text
                    style={[
                        styles.amountText,
                        { color: isIncome ? theme.income : theme.expense },
                    ]}
                >
                    {isIncome ? '+' : '-'}{formatRupee(amount).replace('₹', '')}
                </Text>
                {onEdit && (
                    <TouchableOpacity
                        onPress={onEdit}
                        style={styles.editButton}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        accessibilityLabel="Edit transaction"
                        accessibilityRole="button"
                    >
                        <CustomIcon name="pencil" color={theme.textMuted} size={14} />
                    </TouchableOpacity>
                )}
                {onDelete && (
                    <TouchableOpacity
                        onPress={onDelete}
                        style={styles.deleteButton}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        accessibilityLabel="Delete transaction"
                        accessibilityRole="button"
                    >
                        <CustomIcon name="trash" color={theme.textMuted} size={14} />
                    </TouchableOpacity>
                )}
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing.md,
        borderRadius: 20,
        marginVertical: spacing.xs,
        marginHorizontal: spacing.md,
        borderWidth: 1,
    },
    leftWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    textContainer: {
        marginLeft: spacing.md,
        flex: 1,
        paddingRight: spacing.sm,
    },
    noteText: {
        fontSize: fontSizes.md - 1,
        fontWeight: '700',
        letterSpacing: 0.2,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    categoryBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        marginRight: spacing.sm,
    },
    categoryText: {
        fontSize: fontSizes.xs - 2,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    plannedBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        marginRight: spacing.sm,
        flexDirection: 'row',
        alignItems: 'center',
    },
    plannedText: {
        fontSize: fontSizes.xs - 3,
        fontWeight: '800',
        marginLeft: 3,
        letterSpacing: 0.5,
    },
    dateText: {
        fontSize: fontSizes.xs - 1,
    },
    rightWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    amountText: {
        fontSize: fontSizes.md,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
    editButton: {
        marginLeft: spacing.sm,
        padding: 4,
    },
    deleteButton: {
        marginLeft: spacing.sm,
        padding: 4,
    },
});
export default TransactionItem;
