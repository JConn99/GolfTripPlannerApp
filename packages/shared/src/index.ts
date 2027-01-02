// Shared types and utilities for web and mobile apps

export type {
  Database,
  Json,
  Tables,
  TablesInsert,
  TablesUpdate,
  Enums,
} from './database.types';
export { Constants } from './database.types';
export * from './auth';
export * from './tournament';
export * from './itinerary';

import type { Enums, Tables } from './database.types';

/** A member's role within one tournament. Guests are participants signed in anonymously. */
export type TournamentRole = Enums<'tournament_role'>;

export type Profile = Tables<'profiles'>;
export type Tournament = Tables<'tournaments'>;
export type Team = Tables<'teams'>;
export type TournamentMember = Tables<'tournament_members'>;
