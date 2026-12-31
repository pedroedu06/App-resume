import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { INK } from './data';

export const DISPLAY = 'DelaGothicOne_400Regular';
export const BODY = 'FamiljenGrotesk_500Medium';
export const BOLD = 'FamiljenGrotesk_700Bold';

type ButtonProps = { label: string; onPress: () => void; kind?: 'solid' | 'outline' | 'plain' | 'soft'; color?: string; disabled?: boolean; style?: StyleProp<ViewStyle>; hint?: string; selected?: boolean };
export function Button({ label, onPress, kind = 'solid', color, disabled, style, hint, selected }: ButtonProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={hint ?? label} accessibilityState={{ disabled: !!disabled, selected }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, s[kind], style, pressed && s.pressed]}>
      <Text style={[s.label, { color: color ?? (kind === 'solid' ? '#fff' : INK) }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor="#756c5f" {...input} style={[s.input, input.multiline && s.tall]} />
    </View>
  );
}

export const Note = ({ children, error }: { children: ReactNode; error?: boolean }) =>
  children ? <Text accessibilityRole={error ? 'alert' : undefined} style={[s.note, error && s.error]}>{children}</Text> : null;

const s = StyleSheet.create({
  button: { minHeight: 48, borderRadius: 24, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  solid: { backgroundColor: INK }, outline: { borderWidth: 2, borderColor: INK }, soft: { backgroundColor: '#eee9df' }, plain: { paddingHorizontal: 8 },
  pressed: { opacity: 0.65 },
  label: { fontFamily: BOLD, fontSize: 17 },
  field: { gap: 6 }, fieldLabel: { fontFamily: BODY, fontSize: 15, color: INK },
  input: { minHeight: 54, borderWidth: 2, borderColor: INK, borderRadius: 14, paddingHorizontal: 14, fontFamily: BODY, fontSize: 18, color: INK, backgroundColor: '#fff' },
  tall: { height: 120, paddingVertical: 12, textAlignVertical: 'top', fontSize: 14 },
  note: { fontFamily: BODY, fontSize: 15, lineHeight: 21, color: INK }, error: { fontFamily: BOLD, color: '#b3152b' },
});
