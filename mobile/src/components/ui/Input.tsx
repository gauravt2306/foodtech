import { TextInput, View, Text, ViewStyle, TextStyle } from 'react-native';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { colors, radius, typography } from '@/constants/colors';

interface InputProps extends React.ComponentPropsWithoutRef<typeof TextInput> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

interface InputRef {
  focus: () => void;
  blur: () => void;
  clear: () => void;
}

const Input = forwardRef<InputRef, InputProps>(({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  style,
  className,
  onFocus,
  onBlur,
  ...props
}, ref) => {
  const inputRef = useRef<TextInput>(null);
  const [isFocused, setIsFocused] = useState(false);

  useImperativeHandle(ref, () => ({
    focus: () => { (inputRef.current as any)?.focus(); },
    blur: () => { (inputRef.current as any)?.blur(); },
    clear: () => { (inputRef.current as any)?.clear(); },
  }), []);

  const inputContainerStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface.DEFAULT,
    borderWidth: isFocused ? 1.5 : 1,
    borderColor: error
      ? colors.error.DEFAULT
      : isFocused
      ? colors.primary.DEFAULT
      : colors.border.strong,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    gap: 10,
    minHeight: 48,
  };

  const inputStyle: TextStyle = {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 15,
    color: colors.text.primary,
    paddingVertical: 12,
  };

  const labelStyle: TextStyle = {
    fontFamily: typography.sansSemiBold,
    fontSize: 13,
    color: colors.text.primary,
  };

  const errorStyle: TextStyle = {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.error.DEFAULT,
  };

  const helperStyle: TextStyle = {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.text.tertiary,
  };

  return (
    <View style={[{ gap: 6 }, style as ViewStyle]}>
      {label && <Text style={labelStyle}>{label}</Text>}
      <View style={inputContainerStyle}>
        {leftIcon && <View>{leftIcon}</View>}
        <TextInput
          ref={inputRef as any}
          style={inputStyle}
          placeholderTextColor={colors.text.muted}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {rightIcon && <View>{rightIcon}</View>}
      </View>
      {error && <Text style={errorStyle}>{error}</Text>}
      {!error && helperText && <Text style={helperStyle}>{helperText}</Text>}
    </View>
  );
});

Input.displayName = 'Input';

export { Input };
