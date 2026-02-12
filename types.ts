export interface GreetingData {
  message: string;
  language: string;
  translation: string;
}

export interface LoadingState {
  isLoading: boolean;
  error: string | null;
}
