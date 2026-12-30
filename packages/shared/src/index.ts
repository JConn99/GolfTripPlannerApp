// Shared types and utilities for web and mobile apps

export type UserRole = 'organizer' | 'admin' | 'participant' | 'guest';

export type Tournament = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};
