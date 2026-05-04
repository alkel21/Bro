import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/context/ThemeContext';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress?: (event: GestureResponderEvent) => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
  style?: ViewStyle | ViewStyle[];
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  iconLeft,
  iconRight,
  fullWidth,
  style,
}) => {
  const { colors, radius, typography } = useTheme();
  const isDisabled = disabled || loading;

  const sizeMap: Record<Size, { paddingV: number; paddingH: number; font: number }> = {
    sm: { paddingV: 8, paddingH: 14, font: 13 },
    md: { paddingV: 12, paddingH: 18, font: 15 },
    lg: { paddingV: 16, paddingH: 22, font: 16 },
  };
  const sz = sizeMap[size];

  const variantStyles: Record<
    Variant,
    { bg: string; border: string; text: string; pressedBg: string }
  > = {
    primary: {
      bg: colors.primary,
      border: colors.primary,
      text: '#FFFFFF',
      pressedBg: colors.primaryHover,
    },
    secondary: {
      bg: colors.cardElevated,
      border: colors.borderStrong,
      text: colors.textPrimary,
      pressedBg: colors.card,
    },
    ghost: {
      bg: 'transparent',
      border: 'transparent',
      text: colors.textPrimary,
      pressedBg: colors.card,
    },
    danger: {
      bg: colors.danger,
      border: colors.danger,
      text: '#FFFFFF',
      pressedBg: '#D63B3B',
    },
  };
  const v = variantStyles[variant];

  const handlePress = (e: GestureResponderEvent) => {
    if (isDisabled) return;
    void Haptics.selectionAsync().catch(() => undefined);
    onPress?.(e);
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: pressed && !isDisabled ? v.pressedBg : v.bg,
          borderColor: v.border,
          borderRadius: radius.md,
          paddingVertical: sz.paddingV,
          paddingHorizontal: sz.paddingH,
          opacity: isDisabled ? 0.55 : 1,
          width: fullWidth ? '100%' : undefined,
          transform: [{ scale: pressed && !isDisabled ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? (
          <ActivityIndicator color={v.text} size="small" />
        ) : (
          <>
            {iconLeft ? <View style={{ marginRight: 8 }}>{iconLeft}</View> : null}
            <Text
              style={{
                color: v.text,
                fontSize: sz.font,
                fontWeight: typography.bodyStrong.fontWeight,
              }}
            >
              {title}
            </Text>
            {iconRight ? <View style={{ marginLeft: 8 }}>{iconRight}</View> : null}
          </>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
