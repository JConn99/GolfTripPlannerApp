import { useState } from 'react';
import { router } from 'expo-router';
import { BackLink, Button, ErrorText, Field, PasswordField, Screen, Title } from '@/components/ui';
import { errorMessage, useAuth } from '@/lib/auth';

export default function LogIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      await signIn(email, password);
      // Success: the auth state changes and the layout moves the user into the app.
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  return (
    <Screen>
      <BackLink fallback="/welcome" />
      <Title>Log in</Title>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <PasswordField value={password} onChangeText={setPassword} onSubmitEditing={onSubmit} />
      <Button title="Forgot password?" variant="link" onPress={() => router.push('/forgot-password')} />
      <ErrorText>{error}</ErrorText>
      <Button title="Log in" onPress={onSubmit} loading={loading} disabled={!email.trim() || !password} />
      <Button title="New here? Create an account" variant="link" onPress={() => router.replace('/sign-up')} />
    </Screen>
  );
}
