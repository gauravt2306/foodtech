import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Rect, Path, Circle, Line as SvgLine, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, typography } from '@/constants/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DEFAULT_CHART_WIDTH = Math.max(260, SCREEN_WIDTH - 64);
const CHART_HEIGHT = 200;

interface ChartDataPoint {
  label: string;
  value: number;
  date?: string;
}

interface BarChartProps {
  data: ChartDataPoint[];
  title: string;
  color: string;
  formatValue: (v: number) => string;
  animate?: boolean;
}

export function BarChart({ data, title, color, formatValue }: BarChartProps) {
  const safeData = data.length > 0 ? data : [{ label: '—', value: 0 }];
  const maxValue = Math.max(...safeData.map((d) => d.value), 1);
  const padLeft = 48;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 28;
  const plotWidth = DEFAULT_CHART_WIDTH - padLeft - padRight;
  const plotHeight = CHART_HEIGHT - padTop - padBottom;
  const step = plotWidth / safeData.length;
  const barWidth = Math.min(28, Math.max(12, step * 0.52));

  return (
    <View style={styles.chartContainer}>
      {title ? <Text style={styles.chartTitle}>{title}</Text> : null}
      <Svg width={DEFAULT_CHART_WIDTH} height={CHART_HEIGHT}>
        {[0, 0.5, 1].map((t, idx) => {
          const y = padTop + plotHeight * (1 - t);
          return (
            <React.Fragment key={idx}>
              <SvgLine
                x1={padLeft}
                y1={y}
                x2={DEFAULT_CHART_WIDTH - padRight}
                y2={y}
                stroke={colors.border.subtle}
                strokeWidth={1}
                strokeDasharray={t === 0 ? undefined : '4,4'}
              />
              <SvgText
                x={padLeft - 6}
                y={y + 4}
                fontSize={10}
                fill={colors.text.tertiary}
                textAnchor="end"
              >
                {formatValue(Math.round(maxValue * t))}
              </SvgText>
            </React.Fragment>
          );
        })}

        {safeData.map((d, i) => {
          const barHeight = Math.max(2, (d.value / maxValue) * plotHeight);
          const x = padLeft + i * step + (step - barWidth) / 2;
          const y = padTop + plotHeight - barHeight;
          return (
            <React.Fragment key={`${d.label}-${i}`}>
              <Rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={4}
                fill={color}
              />
              <SvgText
                x={x + barWidth / 2}
                y={CHART_HEIGHT - 8}
                fontSize={10}
                fill={colors.text.tertiary}
                textAnchor="middle"
              >
                {d.label.slice(0, 6)}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

interface LineChartProps {
  data: ChartDataPoint[];
  title: string;
  color: string;
  formatValue: (v: number) => string;
  fillColor?: string;
  animate?: boolean;
}

export function LineChart({ data, title, color, formatValue, fillColor }: LineChartProps) {
  const safeData = data.length > 0 ? data : [{ label: '—', value: 0 }];
  const maxValue = Math.max(...safeData.map((d) => d.value), 1);
  const padLeft = 48;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 28;
  const plotWidth = DEFAULT_CHART_WIDTH - padLeft - padRight;
  const plotHeight = CHART_HEIGHT - padTop - padBottom;

  const coords = safeData.map((d, i) => {
    const x =
      safeData.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (i / (safeData.length - 1)) * plotWidth;
    const y = padTop + plotHeight - (d.value / maxValue) * plotHeight;
    return { x, y, label: d.label };
  });

  const linePath = coords
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`
      : '';

  return (
    <View style={styles.chartContainer}>
      {title ? <Text style={styles.chartTitle}>{title}</Text> : null}
      <Svg width={DEFAULT_CHART_WIDTH} height={CHART_HEIGHT}>
        {[0, 0.5, 1].map((t, idx) => {
          const y = padTop + plotHeight * (1 - t);
          return (
            <React.Fragment key={idx}>
              <SvgLine
                x1={padLeft}
                y1={y}
                x2={DEFAULT_CHART_WIDTH - padRight}
                y2={y}
                stroke={colors.border.subtle}
                strokeWidth={1}
                strokeDasharray={t === 0 ? undefined : '4,4'}
              />
              <SvgText
                x={padLeft - 6}
                y={y + 4}
                fontSize={10}
                fill={colors.text.tertiary}
                textAnchor="end"
              >
                {formatValue(Math.round(maxValue * t))}
              </SvgText>
            </React.Fragment>
          );
        })}

        {fillColor && areaPath ? <Path d={areaPath} fill={fillColor} fillOpacity={0.12} /> : null}
        {coords.length > 1 ? (
          <Path d={linePath} stroke={color} strokeWidth={2.5} fill="none" />
        ) : null}

        {coords.map((p, i) => (
          <React.Fragment key={`${p.label}-${i}`}>
            <Circle cx={p.x} cy={p.y} r={4} fill={color} stroke={colors.surface.DEFAULT} strokeWidth={1.5} />
            <SvgText
              x={p.x}
              y={CHART_HEIGHT - 8}
              fontSize={10}
              fill={colors.text.tertiary}
              textAnchor="middle"
            >
              {p.label.slice(0, 6)}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
}

interface PieChartProps {
  data: { label: string; value: number; color: string }[];
  title: string;
  formatValue: (v: number) => string;
}

export function PieChart({ data, title, formatValue }: PieChartProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <View style={styles.pieContainer}>
      {title ? <Text style={styles.chartTitle}>{title}</Text> : null}
      <View style={styles.pieLegend}>
        {data.map((item, index) => (
          <View key={index} style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: item.color }]} />
            <Text style={styles.legendLabel}>{item.label}</Text>
            <Text style={styles.legendValue}>{formatValue(item.value)}</Text>
            <Text style={styles.legendPercent}>
              {total > 0 ? `${((item.value / total) * 100).toFixed(1)}%` : '0%'}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  color: string;
  bgColor: string;
  trend?: { value: number; isPositive: boolean };
}

export function StatCard({ label, value, icon, color, bgColor, trend }: StatCardProps) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconContainer, { backgroundColor: bgColor }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <View style={styles.statContent}>
        <Text style={styles.statLabel}>{label}</Text>
        <Text style={styles.statValue}>{value}</Text>
        {trend && (
          <View style={styles.trendContainer}>
            <Ionicons
              name={trend.isPositive ? 'trending-up' : 'trending-down'}
              size={13}
              color={trend.isPositive ? colors.success.DEFAULT : colors.error.DEFAULT}
            />
            <Text
              style={[
                styles.trendValue,
                { color: trend.isPositive ? colors.success.DEFAULT : colors.error.DEFAULT },
              ]}
            >
              {trend.isPositive ? '+' : ''}
              {trend.value.toFixed(1)}%
            </Text>
            <Text style={styles.trendLabel}>vs prev</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chartContainer: {
    alignItems: 'center',
  },
  chartTitle: {
    fontFamily: typography.sansBold,
    fontSize: 15,
    color: colors.text.primary,
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  pieContainer: {
    backgroundColor: colors.surface.DEFAULT,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: 16,
  },
  pieLegend: {
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendColor: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    flex: 1,
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.text.primary,
  },
  legendValue: {
    fontFamily: typography.sansBold,
    fontSize: 13,
    color: colors.primary.DEFAULT,
  },
  legendPercent: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  statCard: {
    backgroundColor: colors.surface.DEFAULT,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: 14,
    width: '48.2%',
    gap: 8,
    ...shadows.xs,
  },
  statIconContainer: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statContent: {
    gap: 2,
  },
  statLabel: {
    fontFamily: typography.sansSemiBold,
    fontSize: 11,
    color: colors.text.tertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: {
    fontFamily: typography.sansBold,
    fontSize: 20,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  trendValue: {
    fontFamily: typography.sansSemiBold,
    fontSize: 12,
  },
  trendLabel: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.text.tertiary,
  },
});