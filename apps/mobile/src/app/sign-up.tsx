import { useState } from 'react';
import { router } from 'expo-router';
import { DISPLAY_NAME_MAX, PASSWORD_MIN, validateSignUp } from '@repo/shared';
import { BackLink, Body, Button, ErrorText, Field, PasswordField, Screen, Title, Wordmark } from '@/components/ui';
import { errorMessage, useAuth } from '@/lib/auth';

export default function SignUp() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checkEmail, setCheckEmail] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    const problem = validateSignUp({ name, email, password });
    if (problem) return setError(problem);
    setError(null);
    setLoading(true);
    try {
      const { needsConfirmation } = await signUp(name, email, password);
      // Otherwise there's a session now and the layout moves the user into the app.
      if (needsConfirmation) {
        setCheckEmail(true);
        setLoading(false);
      }
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  if (checkEmail) {
    return (
      <Screen>
        <Wordmark />
        <Title>Check your email</Title>
        <Body muted>We sent a link to {email.trim()}. Open it to confirm your address, then log in.</Body>
        <Button title="Log in" onPress={() => router.replace('/sign-in')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <BackLink fallback="/welcome" />
      <Title>Create an account</Title>
      <Field
        label="Your name"
        value={name}
        onChangeText={setName}
        placeholder="How the group knows you"
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        maxLength={DISPLAY_NAME_MAX}
      />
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
      <PasswordField
        value={password}
        onChangeText={setPassword}
        newPassword
        hint={`At least ${PASSWORD_MIN} characters.`}
        onSubmitEditing={onSubmit}
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Create account" onPress={onSubmit} loading={loading} />
      <Button title="Already have an account? Log in" variant="link" onPress={() => router.replace('/sign-in')} />
    </Screen>
  );
}
