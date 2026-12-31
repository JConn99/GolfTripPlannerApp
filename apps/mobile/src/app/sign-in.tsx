import { useState } from 'react';
import { router } from 'expo-router';
import { Body, Button, ErrorText, Field, Screen, Title } from '@/components/ui';
import { errorMessage, useAuth } from '@/lib/auth';
import { EMAIL_PATTERN, normalizeEmailCode } from '@repo/shared';

export default function SignIn() {
  const { sendEmailCode, verifyEmailCode } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setError(null);
    setLoading(true);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  const onSendCode = () =>
    run(async () => {
      await sendEmailCode(email);
      setCodeSent(true);
    });

  // On success the auth state changes and the layout moves the user into the app.
  const onVerify = () => run(() => verifyEmailCode(email, code));

  return (
    <Screen>
      <Title>Golf Trip Planner</Title>
      <Body muted>Sign in to plan your trip, see your team and follow the scores.</Body>

      {!codeSent ? (
        <>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={onSendCode}
          />
          <ErrorText>{error}</ErrorText>
          <Button title="Email me a code" onPress={onSendCode} loading={loading} disabled={!EMAIL_PATTERN.test(email.trim())} />
          {/* Dev only: email delivery isn't set up yet, so codes for the seeded test account are issued by hand. */}
          {__DEV__ && (
            <Button
              title="I already have a code (dev only)"
              variant="link"
              disabled={!EMAIL_PATTERN.test(email.trim())}
              onPress={() => {
                setCodeSent(true);
                setError(null);
              }}
            />
          )}
        </>
      ) : (
        <>
          <Body>We sent a 6-digit code to {email.trim()}.</Body>
          <Field
            label="Code"
            value={code}
            onChangeText={(text) => setCode(normalizeEmailCode(text))}
            placeholder="123456"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            returnKeyType="done"
            onSubmitEditing={onVerify}
          />
          <ErrorText>{error}</ErrorText>
          <Button title="Sign in" onPress={onVerify} loading={loading} disabled={code.length !== 6} />
          <Button
            title="Use a different email"
            variant="link"
            onPress={() => {
              setCodeSent(false);
              setCode('');
              setError(null);
            }}
          />
        </>
      )}

      <Body muted>Got a join code from your organizer?</Body>
      <Button title="Join as a guest" variant="secondary" onPress={() => router.push('/join')} />
    </Screen>
  );
}
