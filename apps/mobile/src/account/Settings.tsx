import { CHANGE_PASSWORD_ERRORS, DELETE_ACCOUNT_ERRORS, pickError } from '@el-captain/rules/error-codes';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';
import { api, ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthProvider';
import { useLocale } from '@/i18n/IntlProvider';
import { openLegal } from '@/nav/legal';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { LinkText } from '@/ui/LinkText';
import { Segmented } from '@/ui/Segmented';
import { SettingRow } from '@/ui/SettingRow';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';
import { changePassword } from './password';
import { confirmProblem, passwordProblems } from './rules';

const ltr = { writingDirection: 'ltr', textAlign: 'left' } as const;

/** Mirrors the web's PasswordSetting: current + new + confirm. Signs in again afterwards so this phone stays in. */
function PasswordSetting() {
  const t = useTranslations('profile');
  const tc = useTranslations('common');
  const tr = useTranslations('reset');
  const te = useTranslations('errors');
  const { colors } = useTheme();
  const { user, signIn, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const problems = passwordProblems(form.next, form.confirm);
  const confirmMsg = confirmProblem(problems.confirm, tried, form.confirm);
  const edit = (patch: Partial<typeof form>) => {
    setForm({ ...form, ...patch });
    setError(null);
  };

  async function submit() {
    setTried(true);
    if (!form.current || Object.keys(problems).length || !form.confirm) return;
    setBusy(true);
    try {
      if (!user) return;
      const result = await changePassword(user.email, form.current, form.next, signIn);
      if (result === 'changedSignInAgain') return await signOut('passwordChanged');
      setForm({ current: '', next: '', confirm: '' });
      setTried(false);
      setOpen(false);
      setDone(true);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : undefined;
      setError(code === 'network' ? 'network' : pickError(CHANGE_PASSWORD_ERRORS, code));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SettingRow label={tc('password')} hint={done ? t('passwordUpdated') : t('passwordHint')}>
      <LinkText
        label={open ? tc('cancel') : tc('change')}
        onPress={() => {
          setOpen(!open);
          setError(null);
          setDone(false);
        }}
      />
      {open && (
        <View style={styles.form}>
          <TextField
            label={t('currentPassword')}
            value={form.current}
            onChangeText={(current) => edit({ current })}
            secureTextEntry
            autoComplete="current-password"
            style={ltr}
            error={tried && !form.current ? te('passwordRequired') : null}
          />
          <TextField
            label={tr('newPassword')}
            value={form.next}
            onChangeText={(next) => edit({ next })}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            style={ltr}
            hint={te('weak_password')}
            error={(tried || form.next.length >= 8) && problems.password ? te(problems.password) : null}
          />
          <TextField
            label={tr('confirm')}
            value={form.confirm}
            onChangeText={(confirm) => edit({ confirm })}
            secureTextEntry
            autoComplete="new-password"
            style={ltr}
            error={confirmMsg && te(confirmMsg)}
          />
          {error && <Text style={{ color: colors.warn }}>{te(error)}</Text>}
          <Button label={t('updatePassword')} onPress={submit} busy={busy} />
        </View>
      )}
    </SettingRow>
  );
}

/** Apple requires in-app deletion. The server cancels and refunds what's upcoming, then wipes the account; signing out follows. */
function DeleteAccount() {
  const t = useTranslations('profile');
  const tc = useTranslations('common');
  const te = useTranslations('errors');
  const { colors } = useTheme();
  const { signOut } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    try {
      await api('/api/users/me', { method: 'DELETE' });
      await signOut();
    } catch (e) {
      const code = e instanceof ApiError ? e.code : undefined;
      setError(code === 'network' ? 'network' : pickError(DELETE_ACCOUNT_ERRORS, code));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SettingRow label={t('deleteAccount')} hint={t('deleteHint')}>
      {!confirming ? (
        <LinkText label={t('deleteAccount')} onPress={() => setConfirming(true)} />
      ) : (
        <View style={[styles.danger, { borderColor: colors.warn, backgroundColor: colors.warnTint }]}>
          <Text variant="title">{t('deleteConfirmTitle')}</Text>
          <Text muted>{t('deleteConfirmText')}</Text>
          {error && <Text style={{ color: colors.warn }}>{te(error)}</Text>}
          <Button label={t('deleteConfirm')} variant="danger" onPress={remove} busy={busy} />
          <Button
            label={tc('cancel')}
            variant="secondary"
            onPress={() => {
              setConfirming(false);
              setError(null);
            }}
          />
        </View>
      )}
    </SettingRow>
  );
}

/** Privacy, terms and refunds, which the stores want reachable from inside the app. */
function LegalLinks() {
  const t = useTranslations('profile');
  const { locale } = useLocale();
  return (
    <SettingRow label={t('legal')}>
      <View style={styles.legal}>
        <LinkText label={t('privacy')} onPress={() => openLegal('privacy', locale)} />
        <LinkText label={t('terms')} onPress={() => openLegal('terms', locale)} />
        <LinkText label={t('refunds')} onPress={() => openLegal('refunds', locale)} />
      </View>
    </SettingRow>
  );
}

/** The settings card on both profile tabs. A member logs out from their links card instead, so `logOut` is off there. */
export function Settings({ logOut = true }: Readonly<{ logOut?: boolean }>) {
  const tl = useTranslations('locale');
  const tp = useTranslations('profile');
  const tc = useTranslations('common');
  const { locale, setLocale } = useLocale();
  const { signOut } = useAuth();

  return (
    <>
      <Card>
        <Text variant="title">{tp('settings')}</Text>
        <SettingRow label={tl('setting')} hint={tl('settingHint')}>
          <Segmented
            label={tl('setting')}
            value={locale}
            onChange={setLocale}
            options={(['en', 'ar'] as const).map((l) => ({ value: l, label: tl(`name.${l}`) }))}
          />
        </SettingRow>
        <PasswordSetting />
        <LegalLinks />
        <DeleteAccount />
      </Card>
      {logOut && <Button label={tc('logOut')} variant="secondary" onPress={() => signOut()} />}
    </>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14, marginTop: 4 },
  danger: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 12 },
  legal: { gap: 10, alignItems: 'flex-start' },
});
