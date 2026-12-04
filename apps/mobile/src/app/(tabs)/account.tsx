import Constants from 'expo-constants';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Avatar, Button, Card, Chip, Icon, Row, Screen, T, colors } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { radius, space } from '@/theme';

const RESEND_SECONDS = 60;
const CODE_LENGTH = 6;

export default function Account() {
  const { session } = useAuth();
  const { m, locale, setLocale } = useI18n();

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.xl }} keyboardShouldPersistTaps="handled">
          {session ? (
            <Card>
              <Row gap={space.lg}>
                <Avatar name={session.user.email ?? '?'} size={56} />
                <View style={{ flex: 1 }}>
                  <T v="caption" color={colors.muted}>{m.account.signedInAs}</T>
                  <T v="bodyStrong" numberOfLines={1}>{session.user.email}</T>
                </View>
              </Row>
              <Button variant="secondary" icon="log-out-outline" label={m.account.signOut} onPress={() => supabase.auth.signOut()} style={{ marginTop: space.lg }} />
            </Card>
          ) : (
            <SignIn />
          )}

          <View style={{ gap: space.md }}>
            <T v="heading">{m.account.language}</T>
            <Row>
              <Chip label="Türkçe" active={locale === 'tr'} onPress={() => setLocale('tr')} />
              <Chip label="English" active={locale === 'en'} onPress={() => setLocale('en')} />
            </Row>
          </View>
          <T v="caption" color={colors.muted}>Wavely {Constants.expoConfig?.version ?? ''}</T>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

/** E-posta + 6 haneli kodla giriş; yeniden gönderme geri sayımlı */
function SignIn() {
  const { m, locale, fill } = useI18n();
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [cooldown, setCooldown] = useState(0);
  const codeInput = useRef<TextInput>(null);

  // Geri sayım
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  const sendCode = async (isResend = false) => {
    if (!validEmail) {
      setError(m.account.invalidEmail);
      return;
    }
    setBusy(true);
    setError(undefined);
    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: true, data: { locale } },
    });
    setBusy(false);
    if (err) {
      // Supabase sık istekleri sınırlar: "For security purposes, you can only request this after N seconds."
      const wait = /after (\d+) seconds/.exec(err.message)?.[1];
      if (wait) {
        setCooldown(Number(wait));
        setError(m.account.tooSoon);
        if (!isResend) setStep('code');
      } else {
        setError(err.message);
      }
      return;
    }
    setStep('code');
    setCode('');
    setCooldown(RESEND_SECONDS);
    if (isResend) Alert.alert(m.account.codeResent);
    setTimeout(() => codeInput.current?.focus(), 300);
  };

  const verify = async (value: string) => {
    setBusy(true);
    setError(undefined);
    const { error: err } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: value, type: 'email' });
    setBusy(false);
    if (err) {
      setError(m.account.invalidCode);
      setCode('');
    }
  };

  const onCodeChange = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(digits);
    if (digits.length === CODE_LENGTH) verify(digits);
  };

  // Geliştirme sırasında e-postaların nereye gittiğini göster (Mailpit)
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
  const mailpitUrl = supabaseUrl.replace(/:54321\/?$/, ':54324');
  const showDevHint = __DEV__ && /:54321\/?$/.test(supabaseUrl);

  if (step === 'email') {
    return (
      <View style={{ gap: space.lg }}>
        <View style={st.hero}>
          <Icon name="mail-outline" size={28} color={colors.sea} />
        </View>
        <T v="title">{m.account.signIn}</T>
        <T color={colors.muted}>{m.account.signInBody}</T>
        <View style={{ gap: space.sm }}>
          <T v="caption" color={colors.inkSoft}>{m.account.emailLabel}</T>
          <TextInput
            style={[st.input, !!error && { borderColor: colors.bad }]}
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              setError(undefined);
            }}
            placeholder="ornek@eposta.com"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={() => sendCode()}
          />
          {error && <T v="caption" color={colors.bad}>{error}</T>}
        </View>
        <Button label={m.account.sendCode} onPress={() => sendCode()} disabled={!email.trim()} loading={busy} />
        {showDevHint && <DevHint text={fill(m.account.devMailHint, { url: mailpitUrl })} />}
      </View>
    );
  }

  return (
    <View style={{ gap: space.lg }}>
      <View style={st.hero}>
        <Icon name="keypad-outline" size={28} color={colors.sea} />
      </View>
      <T v="title">{m.account.codeTitle}</T>
      <T color={colors.inkSoft}>{fill(m.account.codeSentTo, { email: email.trim() })}</T>

      {/* 6 kutu; tek gizli giriş alanı (iOS'ta SMS/e-posta kodu otomatik doldurmayı destekler) */}
      <Pressable onPress={() => codeInput.current?.focus()} style={st.codeRow} accessibilityLabel={m.account.codePlaceholder}>
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          const filled = i < code.length;
          const current = i === code.length;
          return (
            <View key={i} style={[st.codeBox, current && st.codeBoxCurrent, !!error && st.codeBoxError]}>
              <T v="title">{filled ? code[i] : ''}</T>
            </View>
          );
        })}
        <TextInput
          ref={codeInput}
          value={code}
          onChangeText={onCodeChange}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={CODE_LENGTH}
          autoFocus
          style={st.hiddenInput}
        />
      </Pressable>
      {error && <T v="caption" color={colors.bad}>{error}</T>}

      <Button label={m.account.verifyCode} onPress={() => verify(code)} disabled={code.length < CODE_LENGTH} loading={busy} />

      <Row style={{ justifyContent: 'space-between' }}>
        <Button
          size="md"
          variant="ghost"
          icon="refresh"
          label={cooldown > 0 ? fill(m.account.resendIn, { seconds: cooldown }) : m.account.resend}
          disabled={cooldown > 0 || busy}
          onPress={() => sendCode(true)}
          style={{ paddingHorizontal: 0 }}
        />
        <Button
          size="md"
          variant="ghost"
          label={m.account.changeEmail}
          onPress={() => {
            setStep('email');
            setCode('');
            setError(undefined);
          }}
          style={{ paddingHorizontal: 0 }}
        />
      </Row>

      <Row gap={space.sm} style={{ alignItems: 'flex-start' }}>
        <Icon name="information-circle-outline" size={16} color={colors.muted} />
        <T v="caption" color={colors.muted} style={{ flex: 1 }}>{m.account.checkSpam}</T>
      </Row>
      {showDevHint && <DevHint text={fill(m.account.devMailHint, { url: mailpitUrl })} />}
    </View>
  );
}

function DevHint({ text }: { text: string }) {
  return (
    <View style={st.devHint}>
      <Icon name="construct-outline" size={16} color={colors.warn} />
      <T v="caption" color={colors.inkSoft} style={{ flex: 1 }}>{text}</T>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.seaSoft, alignItems: 'center', justifyContent: 'center' },
  input: {
    height: 52, borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface,
    paddingHorizontal: space.lg, fontSize: 16, color: colors.ink,
  },
  codeRow: { flexDirection: 'row', gap: space.sm, justifyContent: 'space-between' },
  codeBox: {
    flex: 1, height: 58, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
  },
  codeBoxCurrent: { borderColor: colors.sea },
  codeBoxError: { borderColor: colors.bad },
  hiddenInput: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  devHint: {
    flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: colors.warnSoft, alignItems: 'flex-start',
  },
});
