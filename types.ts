
export interface GameRecord {
  id?: string;
  player_name: string;
  attempts: number;
  time_seconds: number;
  created_at?: string;
}

export interface GuessEntry {
  value: number;
  result: 'up' | 'down' | 'correct';
  timestamp: number;
}

export type GameStatus = 'idle' | 'playing' | 'won';
