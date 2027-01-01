import { useState } from 'react';
import {
  DESCRIPTION_MAX,
  errorMessage,
  LOCATION_MAX,
  TOURNAMENT_NAME_MAX,
  tournamentDetailsToRow,
  validateTournamentDetails,
  type TournamentDetails,
  type TournamentDetailsInput,
} from '@repo/shared';
import { supabase } from '@/lib/supabase';
import { DateField } from './date-field';
import { Button, ErrorText, Field, Small } from './ui';

type Props =
  | { mode: 'create'; onCreated: (id: string) => void; onCancel: () => void }
  | { mode: 'edit'; tournament: TournamentDetails; onDone: () => void };

/** Name, dates, location and notes. Creates a tournament, or edits one. */
export function TournamentForm(props: Props) {
  const initial = props.mode === 'edit' ? props.tournament : null;
  const [values, setValues] = useState<TournamentDetailsInput>({
    name: initial?.name ?? '',
    location: initial?.location ?? '',
    startDate: initial?.start_date ?? '',
    endDate: initial?.end_date ?? '',
    description: initial?.description ?? '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof TournamentDetailsInput) => (value: string) => setValues((v) => ({ ...v, [key]: value }));

  function setStart(value: string) {
    // Keep the range valid: moving the start past the end moves the end too.
    setValues((v) => ({ ...v, startDate: value, endDate: value && v.endDate && v.endDate < value ? value : v.endDate }));
  }

  async function onSubmit() {
    const problem = validateTournamentDetails(values);
    if (problem) return setError(problem);
    setError(null);
    setLoading(true);
    try {
      const row = tournamentDetailsToRow(values);
      if (props.mode === 'create') {
        const { data, error } = await supabase.from('tournaments').insert(row).select('id').single();
        if (error) throw error;
        props.onCreated(data.id);
        return; // stay in the loading state while the screen changes
      }
      const { error } = await supabase.from('tournaments').update(row).eq('id', props.tournament.id);
      if (error) throw error;
      props.onDone();
      return;
    } catch (e) {
      setError(errorMessage(e));
    }
    setLoading(false);
  }

  return (
    <>
      <Field
        label="Tournament name"
        value={values.name}
        onChangeText={set('name')}
        placeholder="e.g. The 2027 Invitational"
        maxLength={TOURNAMENT_NAME_MAX}
        returnKeyType="next"
      />
      <DateField label="Starts" accessibilityName="start date" value={values.startDate} onChange={setStart} />
      <DateField
        label="Ends"
        accessibilityName="end date"
        value={values.endDate}
        onChange={set('endDate')}
        minimum={values.startDate || undefined}
        suggested={values.startDate || undefined}
      />
      <Field
        label="Location"
        value={values.location}
        onChangeText={set('location')}
        placeholder="e.g. Pinehurst, NC"
        maxLength={LOCATION_MAX}
      />
      <Field
        label="Notes"
        value={values.description}
        onChangeText={set('description')}
        placeholder="Anything the group should know"
        maxLength={DESCRIPTION_MAX}
        multiline
      />
      {props.mode === 'create' ? <Small>Only the name is needed now. You can fill in the rest later.</Small> : null}
      <ErrorText>{error}</ErrorText>
      <Button
        title={props.mode === 'create' ? 'Create tournament' : 'Save changes'}
        onPress={onSubmit}
        loading={loading}
        disabled={!values.name.trim()}
      />
      <Button
        title="Cancel"
        variant="link"
        onPress={props.mode === 'create' ? props.onCancel : props.onDone}
        disabled={loading}
      />
    </>
  );
}
