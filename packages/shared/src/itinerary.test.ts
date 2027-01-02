import { describe, expect, it } from 'vitest';
import {
  formatTime,
  formatTimeRange,
  groupByDay,
  itineraryItemToRow,
  kindLabel,
  sortItinerary,
  tripDays,
  validateItineraryItem,
} from './itinerary';

const base = { kind: 'tee_time' as const, title: 'The North Course', day: '2027-04-10', startTime: '08:30', endTime: '', location: '', notes: '' };

describe('formatTime / formatTimeRange', () => {
  it('shows 12-hour times', () => {
    expect(formatTime('08:30:00')).toBe('8:30 AM');
    expect(formatTime('12:05')).toBe('12:05 PM');
    expect(formatTime('00:15')).toBe('12:15 AM');
    expect(formatTime('19:00:00')).toBe('7:00 PM');
    expect(formatTime(null)).toBeNull();
  });
  it('ranges need a start', () => {
    expect(formatTimeRange('08:30', '10:00')).toBe('8:30 AM – 10:00 AM');
    expect(formatTimeRange('08:30', null)).toBe('8:30 AM');
    expect(formatTimeRange(null, '10:00')).toBeNull();
  });
});

describe('sortItinerary / groupByDay', () => {
  const items = [
    { day: '2027-04-11', start_time: '09:00', title: 'B' },
    { day: '2027-04-10', start_time: '19:00', title: 'Dinner' },
    { day: '2027-04-10', start_time: null, title: 'Arrivals' },
    { day: '2027-04-10', start_time: '08:30', title: 'Tee' },
  ];
  it('orders by day, untimed first, then time', () => {
    expect(sortItinerary(items).map((i) => i.title)).toEqual(['Arrivals', 'Tee', 'Dinner', 'B']);
  });
  it('groups into days', () => {
    const days = groupByDay(items);
    expect(days.map((d) => d.day)).toEqual(['2027-04-10', '2027-04-11']);
    expect(days[0]?.items).toHaveLength(3);
  });
});

describe('validateItineraryItem', () => {
  it('names the missing field by event type', () => {
    expect(validateItineraryItem({ ...base, title: ' ' })).toBe('Add the course.');
    expect(validateItineraryItem({ ...base, kind: 'dinner', title: '' })).toBe('Add the restaurant.');
    expect(validateItineraryItem({ ...base, kind: 'event', title: '' })).toBe('Add the event name.');
  });
  it('checks day and times', () => {
    expect(validateItineraryItem({ ...base, day: '' })).toBe('Pick a day.');
    expect(validateItineraryItem({ ...base, startTime: '', endTime: '10:00' })).toBe('Add a start time too.');
    expect(validateItineraryItem({ ...base, endTime: '07:00' })).toBe('The end time is before the start time.');
    expect(validateItineraryItem(base)).toBeNull();
  });
  it('allows no time at all (to be decided)', () => {
    expect(validateItineraryItem({ ...base, startTime: '' })).toBeNull();
  });
});

describe('itineraryItemToRow', () => {
  it('trims and nulls empty fields', () => {
    expect(itineraryItemToRow({ ...base, title: ' Course ', location: '  ' })).toEqual({
      kind: 'tee_time',
      title: 'Course',
      day: '2027-04-10',
      start_time: '08:30',
      end_time: null,
      location: null,
      notes: null,
    });
  });
});

describe('kindLabel / tripDays', () => {
  it('labels kinds', () => {
    expect(kindLabel('dinner')).toBe('Dinner');
    expect(kindLabel('event')).toBe('Other event');
  });
  it('lists the trip days inclusive', () => {
    expect(tripDays('2027-04-10', '2027-04-12')).toEqual(['2027-04-10', '2027-04-11', '2027-04-12']);
    expect(tripDays('2027-04-10', null)).toEqual(['2027-04-10']);
    expect(tripDays(null, null)).toEqual([]);
  });
});
