import { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { Body, Button, Chip, H2, Row, Screen, Section, colors } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

// E-posta ile tek kullanımlık kod girişi. Google/Apple girişi Faz 0 sonunda eklenecek.
export default function Account() {
  const { session } = useAuth();
  const { m, locale, setLocale } = useI18n();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const sendCode = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { data: { locale } } });
    setBusy(false);
    if (error) Alert.alert(error.message);
    else setSent(true);
  };

  const verify = async () => {
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    setBusy(false);
    if (error) Alert.alert(error.message);
  };

  return (
    <Screen>
      <View style={{ padding: 20, gap: 12 }}>
        {session ? (
          <>
            <H2>{session.user.email}</H2>
            <Button variant="secondary" label={m.account.signOut} onPress={() => supabase.auth.signOut()} />
          </>
        ) : (
          <>
            <H2>{m.account.signIn}</H2>
            <TextInput
              style={st.input}
              value={email}
              onChangeText={setEmail}
              placeholder="ornek@eposta.com"
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
            />
            {sent && (
              <TextInput
                style={st.input}
                value={code}
                onChangeText={setCode}
                placeholder={m.account.codePlaceholder}
                keyboardType="number-pad"
                autoComplete="one-time-code"
              />
            )}
            <Button
              label={sent ? m.account.verifyCode : m.account.sendCode}
              onPress={sent ? verify : sendCode}
              disabled={!email.includes('@') || (sent && code.trim().length < 6)}
              loading={busy}
            />
          </>
        )}

        <Section title={m.account.language}>
          <Row>
            <Chip label="Türkçe" active={locale === 'tr'} onPress={() => setLocale('tr')} />
            <Chip label="English" active={locale === 'en'} onPress={() => setLocale('en')} />
          </Row>
        </Section>
        <Body muted>Wavely 0.1.0</Body>
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    fontSize: 16,
  },
});
