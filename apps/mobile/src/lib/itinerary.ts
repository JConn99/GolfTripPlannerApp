import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { errorMessage, isUuid, type ItineraryKind, type TournamentRole } from '@repo/shared';
import { supabase } from './supabase';
import { useAuth } from './auth';

export type Player = { id: string; name: string };

export type ItineraryEntry = {
  id: string;
  kind: ItineraryKind;
  title: string;
  day: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  notes: string | null;
  /** Tee groups in order (empty until decided). */
  groups: Player[][];
};

export type ItineraryData = {
  trip: { id: string; name: string; start_date: string | null; end_date: string | null; location: string | null };
  role: TournamentRole | null;
  canManage: boolean;
  roster: Player[];
  entries: ItineraryEntry[];
};

/** Loads a trip's itinerary (events + tee groups) and roster names; reloads whenever the screen is focused. */
export function useItinerary(id: string | undefined) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [data, setData] = useState<ItineraryData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id || !isUuid(id) || !userId) {
      setNotFound(true);
      return;
    }
    const [tripResult, membersResult, itemsResult] = await Promise.all([
      supabase.from('tournaments').select('id, name, start_date, end_date, location').eq('id', id).maybeSingle(),
      supabase.from('tournament_members').select('id, user_id, display_name, role').eq('tournament_id', id).order('display_name'),
      supabase
        .from('itinerary_items')
        .select('id, kind, title, day, start_time, end_time, location, notes, tee_time_players(member_id, group_no)')
        .eq('tournament_id', id),
    ]);
    const loadError = tripResult.error ?? membersResult.error ?? itemsResult.error;
    if (loadError) {
      setError(errorMessage(loadError));
      return;
    }
    if (!tripResult.data) {
      setNotFound(true);
      return;
    }
    const members = membersResult.data ?? [];
    const me = members.find((m) => m.user_id === userId);
    const roster = members.map((m) => ({ id: m.id, name: m.display_name }));
    const names = new Map(roster.map((m) => [m.id, m.name]));
    const entries: ItineraryEntry[] = (itemsResult.data ?? []).map((item) => {
      const groups: Player[][] = [];
      for (const p of [...item.tee_time_players].sort((a, b) => a.group_no - b.group_no)) {
        (groups[p.group_no - 1] ??= []).push({ id: p.member_id, name: names.get(p.member_id) ?? 'Player' });
      }
      return {
        id: item.id,
        kind: item.kind,
        title: item.title,
        day: item.day,
        start_time: item.start_time,
        end_time: item.end_time,
        location: item.location,
        notes: item.notes,
        groups: groups.filter(Boolean),
      };
    });
    setError(null);
    setNotFound(false);
    setData({
      trip: tripResult.data,
      role: me?.role ?? null,
      canManage: me?.role === 'organizer' || me?.role === 'admin',
      roster,
      entries,
    });
  }, [id, userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { data, notFound, error, reload: load };
}
