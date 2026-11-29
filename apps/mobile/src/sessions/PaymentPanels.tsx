import type { PaymentMethod } from '@el-captain/rules/payment-rules';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { BottomSheet } from '@/ui/BottomSheet';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';

/**
 * Card or cash, asked after the member taps Book (the web's PaySheet). `hold` says a card booking keeps the spot
 * for a while (a new booking), rather than paying for one already held.
 */
export function PaySheet({
  visible,
  methods,
  price,
  hold,
  onClose,
  onConfirm,
}: Readonly<{
  visible: boolean;
  methods: PaymentMethod[];
  price: string;
  hold: boolean;
  onClose: () => void;
  onConfirm: (m: PaymentMethod) => void;
}>) {
  const t = useTranslations('session');
  const { colors } = useTheme();
  const [method, setMethod] = useState<PaymentMethod>(methods[0] ?? 'card');
  const note = { card: hold ? 'payByCard' : 'payByCardNow', cash: 'payAtSession' } as const;
  return (
    <BottomSheet visible={visible} title={t('howToPay')} onClose={onClose}>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {methods.map((m) => {
          const on = m === method;
          return (
            <Pressable
              key={m}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => setMethod(m)}
              style={[styles.option, { borderColor: on ? colors.focus : colors.border, backgroundColor: on ? colors.accentTint : colors.surface }]}>
              <View style={[styles.radio, { borderColor: on ? colors.focus : colors.border }]}>
                {on && <View style={[styles.dot, { backgroundColor: colors.focus }]} />}
              </View>
              <View style={styles.grow}>
                <Text weight="bold">{t(`method.${m}`)}</Text>
                <Text variant="label">{t(note[m])}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Button label={`${t('continue')} · ${price}`} onPress={() => onConfirm(method)} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  options: { gap: 10 },
  option: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderWidth: 1.5, borderRadius: radius.row, padding: 14 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  grow: { flex: 1, gap: 2 },
});
