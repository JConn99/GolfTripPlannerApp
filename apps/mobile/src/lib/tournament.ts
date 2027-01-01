import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { errorMessage, isUuid, type Tables, type TournamentRole } from '@repo/shared';
import { supabase } from './supabase';
import { useAuth } from './auth';

export type TeamInfo = { id: string; name: string; color: string | null };

export type RosterMember = {
  id: string;
  isSelf: boolean;
  hasJoined: boolean;
  display_name: string;
  role: TournamentRole;
  handicap: number | null;
  teamId: string | null;
  teamName: string | null;
  isCaptain: boolean;
};

export type TournamentData = {
  tournament: Tables<'tournaments'>;
  members: RosterMember[];
  teams: TeamInfo[];
  me: RosterMember | undefined;
  isOrganizer: boolean;
  canManage: boolean;
};

const ROLE_ORDER = { organizer: 0, admin: 1, participant: 2 } as const;

/** Organizer, then Admins, then everyone else, each by name. */
export function sortRoster(members: RosterMember[]): RosterMember[] {
  return [...members].sort(
    (a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.display_name.localeCompare(b.display_name),
  );
}

/**
 * Loads a tournament with its roster and teams, and reloads whenever the screen
 * comes into focus (so edits made on another screen show up on return).
 * RLS only returns tournaments the user belongs to: `notFound` covers both
 * "doesn't exist" and "not yours".
 */
export function useTournament(id: string | undefined) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [data, setData] = useState<TournamentData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id || !isUuid(id) || !userId) {
      setNotFound(true);
      return;
    }
    const [tournamentResult, membersResult, teamsResult] = await Promise.all([
      supabase.from('tournaments').select('*').eq('id', id).maybeSingle(),
      supabase
        .from('tournament_members')
        .select('id, user_id, display_name, role, handicap, team_id, is_captain, team:teams(name)')
        .eq('tournament_id', id)
        .order('display_name'),
      supabase.from('teams').select('id, name, color').eq('tournament_id', id).order('sort_order').order('name'),
    ]);
    const loadError = tournamentResult.error ?? membersResult.error ?? teamsResult.error;
    if (loadError) {
      setError(errorMessage(loadError));
      return;
    }
    if (!tournamentResult.data) {
      setNotFound(true);
      setData(null);
      return;
    }
    const members: RosterMember[] = (membersResult.data ?? []).map((m) => ({
      id: m.id,
      display_name: m.display_name,
      role: m.role,
      handicap: m.handicap,
      teamId: m.team_id,
      teamName: m.team?.name ?? null,
      isCaptain: m.is_captain,
      isSelf: m.user_id === userId,
      hasJoined: m.user_id !== null,
    }));
    const me = members.find((m) => m.isSelf);
    setError(null);
    setNotFound(false);
    setData({
      tournament: tournamentResult.data,
      members,
      teams: teamsResult.data ?? [],
      me,
      isOrganizer: me?.role === 'organizer',
      canManage: me?.role === 'organizer' || me?.role === 'admin',
    });
  }, [id, userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { data, notFound, error, reload: load };
}

/** A native confirm dialog; resolves true if the user picks the action. */
export function confirm(title: string, message: string, action: string, destructive = true): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: action, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}
