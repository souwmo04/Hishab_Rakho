import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Switch, TextInput, View, type TextInputProps } from 'react-native';

import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { fonts, radius, space } from '@/theme/tokens';
import { minorToInput, parseMoney } from '@/utils/money';

import { Icon } from './icon';
import { Press } from './press';
import { Txt } from './txt';

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | null; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="label" tone="inkMuted">{label}</Txt>
      {children}
      {error ? <Txt variant="meta" tone="danger" accessibilityLiveRegion="polite">{error}</Txt> : hint ? <Txt variant="meta" tone="inkMuted">{hint}</Txt> : null}
    </View>
  );
}

export function Input({ style, prefix, autoFocus, ...props }: TextInputProps & { prefix?: string }) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  // Android ignores the keyboard request of a field focused before its sheet's window is ready, so wait a moment.
  useEffect(() => {
    if (!autoFocus) return;
    const timer = setTimeout(() => field.current?.focus(), 250);
    return () => clearTimeout(timer);
  }, [autoFocus]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, borderRadius: radius.md, backgroundColor: colors.sunken, borderWidth: 1.5, borderColor: focused ? colors.accent : colors.sunken, paddingHorizontal: space.md }}>
      {prefix ? <Txt variant="amount" tone="inkMuted" style={{ marginRight: 4 }}>{prefix}</Txt> : null}
      <TextInput
        ref={field}
        placeholderTextColor={colors.inkMuted}
        cursorColor={colors.accent}
        selectionColor={colors.accent}
        maxFontSizeMultiplier={1.4}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[{ flex: 1, color: colors.ink, fontFamily: fonts.medium, fontSize: 16, paddingVertical: 10 }, style]}
      />
    </View>
  );
}

/**
 * Uncontrolled on purpose: writing the value back on every key can reorder characters during fast typing,
 * and behind the dots nobody would notice. Starts empty; remount it to clear it.
 */
export function PasswordInput(props: Omit<TextInputProps, 'value' | 'defaultValue' | 'secureTextEntry'>) {
  const { t } = useI18n();
  const colors = useColors();
  const [visible, setVisible] = useState(false);
  return (
    <View>
      <Input {...props} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} autoComplete="off" style={{ paddingRight: 44 }} />
      <Press
        accessibilityLabel={t(visible ? 'hide_password' : 'show_password')}
        onPress={() => setVisible(!visible)}
        style={{ position: 'absolute', right: 2, top: 2, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={visible ? 'eye_off' : 'eye'} size={22} color={colors.inkMuted} />
      </Press>
    </View>
  );
}

/** Text amount entry for forms. Reports integer minor units, or null while empty or invalid. */
export function MoneyInput({ initial, onChange, placeholder, autoFocus, label }: { initial: number | null; onChange: (minor: number | null) => void; placeholder?: string; autoFocus?: boolean; label: string }) {
  const { num } = useI18n();
  const [text, setText] = useState(initial ? num(minorToInput(initial)) : '');
  return (
    <Input
      prefix="৳"
      accessibilityLabel={label}
      value={text}
      autoFocus={autoFocus}
      keyboardType="decimal-pad"
      placeholder={placeholder ?? num('0')}
      onChangeText={(next) => {
        const minor = parseMoney(next);
        if (next !== '' && minor === null) return;
        setText(num(next));
        onChange(minor);
      }}
    />
  );
}

/** A form control that opens a picker. */
export function PickerField({ value, icon, iconColor, onPress, muted }: { value: string; icon?: string; iconColor?: string; onPress: () => void; muted?: boolean }) {
  const colors = useColors();
  return (
    <Press onPress={onPress} shrink={0.99} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.md, backgroundColor: colors.sunken, paddingHorizontal: space.md }}>
      {icon ? <Icon name={icon} size={20} color={iconColor ?? colors.inkMuted} /> : null}
      <Txt tone={muted ? 'inkMuted' : 'ink'} numberOfLines={1} style={{ flex: 1 }}>{value}</Txt>
      <Icon name="down" size={18} color={colors.inkMuted} />
    </Press>
  );
}

/** The whole row toggles, and screen readers meet it as one switch. */
export function ToggleRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (value: boolean) => void }) {
  const colors = useColors();
  return (
    <Press
      shrink={1}
      accessibilityRole="switch"
      accessibilityLabel={hint ? `${label}, ${hint}` : label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        haptic.tap();
        onChange(!value);
      }}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: space.md, paddingVertical: space.sm }}>
      <View style={{ flex: 1 }}>
        <Txt>{label}</Txt>
        {hint ? <Txt variant="meta" tone="inkMuted">{hint}</Txt> : null}
      </View>
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Switch value={value} trackColor={{ true: colors.accent, false: colors.stitchOff }} thumbColor={value ? colors.onAccent : colors.sheet} />
      </View>
    </Press>
  );
}

/** One choice in a list. */
export function OptionRow({ label, detail, icon, iconColor, selected, onPress }: { label: string; detail?: string; icon?: string; iconColor?: string; selected?: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Press shrink={0.99} accessibilityState={{ selected }} onPress={() => { haptic.tap(); onPress(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 54 }}>
      {icon ? <Icon name={icon} color={iconColor ?? colors.inkMuted} /> : null}
      <Txt numberOfLines={1} style={{ flex: 1 }}>{label}</Txt>
      {detail ? <Txt variant="meta" tone="inkMuted" tabular>{detail}</Txt> : null}
      <View style={{ width: 22 }}>{selected ? <Icon name="check" color={colors.accent} /> : null}</View>
    </Press>
  );
}

export function Chip({ label, icon, iconColor, selected, onPress }: { label: string; icon?: string; iconColor?: string; selected?: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Press
      accessibilityState={{ selected }}
      onPress={() => { haptic.tap(); onPress(); }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: selected ? colors.ink : colors.sheet, borderWidth: 1, borderColor: selected ? colors.ink : colors.rule }}>
      {icon ? <Icon name={icon} size={18} color={selected ? colors.sheet : (iconColor ?? colors.inkMuted)} /> : null}
      <Txt variant="label" tone={selected ? 'sheet' : 'ink'} numberOfLines={1}>{label}</Txt>
    </Press>
  );
}
