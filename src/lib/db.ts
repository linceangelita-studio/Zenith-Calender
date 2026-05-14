import Dexie, { type Table } from 'dexie';

export interface CalendarEvent {
  id?: number;
  title: string;
  description?: string;
  start: Date;
  end: Date;
  allDay: boolean;
  color: string;
  recurrence?: string; // RRULE string
  reminderMinutes?: number; // Minutes before start
  category?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class CalendarDB extends Dexie {
  events!: Table<CalendarEvent>;

  constructor() {
    super('ZenithCalendarDB');
    this.version(1).stores({
      events: '++id, title, start, end, recurrence, category'
    });

    // Handle date serialization automatically if needed, 
    // but Dexie handles Date objects well in modern browsers.
  }
}

export const db = new CalendarDB();
