
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://wmieaqmwdneeqciacrmk.supabase.co';
const supabaseKey = 'sb_publishable_9BMcyqoLlBv42D8or7HdeA_Tbc6wSWz';

export const supabase = createClient(supabaseUrl, supabaseKey);

/* 
  SQL Schema for Supabase:
  
  create table game_records (
    id uuid default gen_random_uuid() primary key,
    player_name text not null,
    attempts integer not null,
    time_seconds integer not null,
    created_at timestamp with time zone default now()
  );

  -- RLS for public access (optional for demo)
  alter table game_records enable row level security;
  create policy "Enable insert for everyone" on public.game_records for insert with check (true);
  create policy "Enable select for everyone" on public.game_records for select using (true);
*/
