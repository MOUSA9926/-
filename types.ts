export interface GreetingData {
  message: string;
  language: string;
  translation: string;
}

export interface LoadingState {
  isLoading: boolean;
  error: string | null;
}

export type EventTypeId = 'bear_trap' | 'viking' | 'other';

export interface EventTypeConfig {
  id: EventTypeId;
  label: string;
  colorClass: string;
  icon?: any;
}

export interface Alarm {
  id: string;
  accountName: string;
  eventTypeId: EventTypeId;
  datetime: Date;
  isActive: boolean;
}

export interface TimeZoneConfig {
  label: string;
  timeZone: string;
}