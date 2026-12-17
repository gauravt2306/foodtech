import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography } from '@/constants/colors';

export type DietType = 'veg' | 'non-veg' | 'vegan' | 'gluten-free' | string;

interface DietaryIndicatorProps {
  dietType: DietType;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}

export function DietaryIndicator({ dietType, showLabel = true, size = 'sm' }: DietaryIndicatorProps) {
  const normalized = dietType?.toLowerCase();
  const isVeg = normalized === 'veg';
  const isNonVeg = normalized === 'non-veg' || normalized === 'nonveg';
  const isVegan = normalized === 'vegan';

  const boxSize = size === 'sm' ? 14 : 16;
  const dotSize = size === 'sm' ? 7 : 8;

  if (isVeg || isNonVeg) {
    const strokeColor = isVeg ? colors.diet.veg : colors.diet.nonveg;
    const label = isVeg ? 'Veg' : 'Non-Veg';

    return (
      <View style={styles.row}>
        <View
          style={[
            styles.fssaiBox,
            { width: boxSize, height: boxSize, borderColor: strokeColor },
          ]}
        >
          {isVeg ? (
            <View
              style={{
                width: dotSize,
                height: dotSize,
                borderRadius: dotSize / 2,
                backgroundColor: strokeColor,
              }}
            />
          ) : (
            <View
              style={{
                width: 0,
                height: 0,
                borderLeftWidth: dotSize / 2,
                borderRightWidth: dotSize / 2,
                borderBottomWidth: dotSize,
                borderLeftColor: 'transparent',
                borderRightColor: 'transparent',
                borderBottomColor: strokeColor,
              }}
            />
          )}
        </View>
        {showLabel && (
          <Text style={[styles.label, { color: strokeColor }]}>{label}</Text>
        )}
      </View>
    );
  }

  const pillColor = isVegan ? colors.diet.vegan : colors.diet.gf;
  const pillBg = isVegan ? colors.info.bg : colors.warning.bg;
  const pillBorder = isVegan ? colors.info.border : colors.warning.border;
  const pillLabel = isVegan ? 'Vegan' : 'Gluten-Free';

  return (
    <View style={[styles.pill, { backgroundColor: pillBg, borderColor: pillBorder }]}>
      <View style={[styles.pillDot, { backgroundColor: pillColor }]} />
      <Text style={[styles.pillText, { color: pillColor }]}>{pillLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  fssaiBox: {
    borderWidth: 1.5,
    borderRadius: 3,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface.DEFAULT,
  },
  label: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
  },
});

