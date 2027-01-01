import { useState } from 'react';
import { EMAIL_PATTERN } from '@repo/shared';
import { BackLink, Body, Button, ErrorText, Field, Screen, Title } from '@/components/ui';
import { errorMessage, useAuth } from '@/lib/auth';

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <BackLink title="Back to log in" fallback="/sign-in" />
      <Title>Reset your password</Title>
      {sent ? (
        // Same message whether or not the account exists, so this can't be used to check who has one.
        <Body muted>
          If there's an account for {email.trim()}, we've emailed it a link to set a new password. Then log in here with
          your new password.
        </Body>
      ) : (
        <>
          <Body muted>Enter your email and we'll send you a link to set a new password.</Body>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            onSubmitEditing={onSubmit}
          />
          <ErrorText>{error}</ErrorText>
          <Button
            title="Send reset link"
            onPress={onSubmit}
            loading={loading}
            disabled={!EMAIL_PATTERN.test(email.trim())}
          />
        </>
      )}
    </Screen>
  );
}
