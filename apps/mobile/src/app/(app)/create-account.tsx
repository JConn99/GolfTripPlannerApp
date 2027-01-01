import { useState } from 'react';
import { router } from 'expo-router';
import { PASSWORD_MIN, validateSignUp } from '@repo/shared';
import { BackLink, Body, Button, ErrorText, Field, PasswordField, Screen, Title } from '@/components/ui';
import { errorMessage, useAuth } from '@/lib/auth';

/** Guest → full account. */
export default function CreateAccount() {
  const { isGuest, linkGuestEmail, setAccountPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Step 1 (email) makes the user permanent at once, so isGuest can flip before step 2 (password) runs.
  // Track progress here so a failed password step can be retried instead of showing "You have an account".
  const [emailLinked, setEmailLinked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    const problem = validateSignUp({ email, password });
    if (problem) return setError(problem);
    setError(null);
    setLoading(true);
    try {
      if (!emailLinked) {
        await linkGuestEmail(email);
        setEmailLinked(true);
      }
      await setAccountPassword(password);
      router.replace('/');
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  if (!isGuest && !emailLinked) {
    return (
      <Screen>
        <BackLink title="Your trips" />
        <Title>You have an account</Title>
        <Body muted>You're signed in with your email, so your trips are saved to your account.</Body>
      </Screen>
    );
  }

  return (
    <Screen>
      <BackLink title="Your trips" />
      <Title>Create an account</Title>
      <Body muted>
        Keep your trips and your spot on the roster, and log in on any device. Guest access only works on this phone.
      </Body>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        editable={!emailLinked}
      />
      {emailLinked ? <Body muted>Your email is saved. Set a password to finish.</Body> : null}
      <PasswordField
        value={password}
        onChangeText={setPassword}
        newPassword
        hint={`At least ${PASSWORD_MIN} characters.`}
        onSubmitEditing={onSubmit}
      />
      <ErrorText>{error}</ErrorText>
      <Button title={emailLinked ? 'Set password' : 'Create account'} onPress={onSubmit} loading={loading} />
    </Screen>
  );
}
