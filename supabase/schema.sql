-- ================================================
-- 개신클럽 Supabase 스키마
-- Supabase Dashboard > SQL Editor에서 실행하세요
-- ================================================

-- 1. profiles
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  student_id text unique not null,
  department text not null,
  status text not null check (status in ('enrolled', 'leave', 'graduated')),
  contact text not null,
  point integer not null default 0,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. clubs
create table if not exists public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('교양', '학술', '문화', '봉사', '체육', '종교')),
  tagline text not null,
  description text not null,
  recruit_status text not null default 'open' check (recruit_status in ('open', 'closed')),
  president_id uuid references public.profiles(id),
  member_count integer not null default 0,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. club_members
create table if not exists public.club_members (
  club_id uuid references public.clubs(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'staff', 'president')),
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

-- 4. join_requests
create table if not exists public.join_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  club_id uuid references public.clubs(id) on delete cascade,
  message text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  requested_at timestamptz not null default now(),
  unique (user_id, club_id, status)
);

-- 5. posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references public.clubs(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  title text not null,
  content text not null,
  is_pinned boolean not null default false,
  like_count integer not null default 0,
  image_urls text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. comments
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  parent_id uuid references public.comments(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

-- 7. likes
create table if not exists public.likes (
  user_id uuid references public.profiles(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

-- 8. messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  channel text not null,
  sender_id uuid references public.profiles(id) on delete set null,
  content text not null,
  type text not null default 'text' check (type in ('text', 'image')),
  image_url text,
  created_at timestamptz not null default now()
);
create index if not exists messages_channel_idx on public.messages(channel, created_at desc);

-- 9. notice_reads
create table if not exists public.notice_reads (
  notice_id uuid references public.posts(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notice_id, user_id)
);

-- 10. activity_logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  club_id uuid references public.clubs(id) on delete set null,
  type text not null check (type in ('post', 'comment', 'event_vote', 'join')),
  point integer not null,
  created_at timestamptz not null default now()
);

-- 11. events
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references public.clubs(id) on delete cascade,
  title text not null,
  description text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  location text,
  is_recurring boolean not null default false,
  created_at timestamptz not null default now()
);

-- 12. event_votes
create table if not exists public.event_votes (
  event_id uuid references public.events(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  vote text not null check (vote in ('attend', 'absent', 'undecided')),
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

-- 13. gallery_items
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references public.clubs(id) on delete cascade,
  uploader_id uuid references public.profiles(id) on delete set null,
  album_id uuid,
  storage_path text not null,
  caption text,
  type text not null default 'image' check (type in ('image', 'video')),
  created_at timestamptz not null default now()
);

-- 14. albums
create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references public.clubs(id) on delete cascade,
  title text not null,
  cover_path text,
  created_at timestamptz not null default now()
);

-- 15. dues_income
create table if not exists public.dues_income (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references public.clubs(id) on delete cascade,
  payer_id uuid references public.profiles(id) on delete set null,
  amount integer not null check (amount > 0),
  paid_at date not null,
  note text
);

-- 16. dues_expense
create table if not exists public.dues_expense (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references public.clubs(id) on delete cascade,
  item text not null,
  amount integer not null check (amount > 0),
  spent_at date not null,
  receipt_url text
);

-- ================================================
-- 트리거: likes 변경 시 like_count 자동 업데이트
-- ================================================
create or replace function update_like_count()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set like_count = like_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set like_count = like_count - 1 where id = old.post_id;
  end if;
  return null;
end;
$$;

drop trigger if exists on_like_change on public.likes;
create trigger on_like_change
after insert or delete on public.likes
for each row execute function update_like_count();

-- ================================================
-- 트리거: club_members 변경 시 member_count 자동 업데이트
-- ================================================
create or replace function update_member_count()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    update public.clubs set member_count = member_count + 1 where id = new.club_id;
  elsif tg_op = 'DELETE' then
    update public.clubs set member_count = member_count - 1 where id = old.club_id;
  end if;
  return null;
end;
$$;

drop trigger if exists on_member_change on public.club_members;
create trigger on_member_change
after insert or delete on public.club_members
for each row execute function update_member_count();

-- ================================================
-- RLS 활성화
-- ================================================
alter table public.profiles enable row level security;
alter table public.clubs enable row level security;
alter table public.club_members enable row level security;
alter table public.join_requests enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.messages enable row level security;
alter table public.notice_reads enable row level security;
alter table public.activity_logs enable row level security;
alter table public.events enable row level security;
alter table public.event_votes enable row level security;
alter table public.gallery_items enable row level security;
alter table public.albums enable row level security;
alter table public.dues_income enable row level security;
alter table public.dues_expense enable row level security;

-- ================================================
-- RLS 정책
-- ================================================

-- profiles
create policy "profiles: authenticated users can select" on public.profiles for select to authenticated using (true);
create policy "profiles: users can update own" on public.profiles for update to authenticated using (auth.uid() = id);
create policy "profiles: users can insert own" on public.profiles for insert to authenticated with check (auth.uid() = id);

-- clubs
create policy "clubs: authenticated users can select" on public.clubs for select to authenticated using (true);
create policy "clubs: authenticated users can insert" on public.clubs for insert to authenticated with check (auth.uid() = president_id);
create policy "clubs: president can update" on public.clubs for update to authenticated
  using (auth.uid() = president_id);
create policy "clubs: president can delete" on public.clubs for delete to authenticated
  using (auth.uid() = president_id);

-- club_members
create policy "club_members: members can select" on public.club_members for select to authenticated using (true);
create policy "club_members: insert via approved request or self" on public.club_members for insert to authenticated with check (true);
create policy "club_members: president can update role" on public.club_members for update to authenticated
  using (exists (select 1 from public.club_members cm where cm.club_id = club_members.club_id and cm.user_id = auth.uid() and cm.role = 'president'));
create policy "club_members: president can delete" on public.club_members for delete to authenticated
  using (exists (select 1 from public.club_members cm where cm.club_id = club_members.club_id and cm.user_id = auth.uid() and cm.role = 'president'));

-- join_requests
create policy "join_requests: user can insert own" on public.join_requests for insert to authenticated with check (auth.uid() = user_id);
create policy "join_requests: owner or staff can select" on public.join_requests for select to authenticated
  using (auth.uid() = user_id or exists (
    select 1 from public.club_members cm where cm.club_id = join_requests.club_id and cm.user_id = auth.uid() and cm.role in ('staff', 'president')
  ));
create policy "join_requests: staff can update status" on public.join_requests for update to authenticated
  using (exists (select 1 from public.club_members cm where cm.club_id = join_requests.club_id and cm.user_id = auth.uid() and cm.role in ('staff', 'president')));

-- posts
create policy "posts: club members can select" on public.posts for select to authenticated
  using (exists (select 1 from public.club_members cm where cm.club_id = posts.club_id and cm.user_id = auth.uid()));
create policy "posts: club members can insert" on public.posts for insert to authenticated
  with check (exists (select 1 from public.club_members cm where cm.club_id = posts.club_id and cm.user_id = auth.uid()));
create policy "posts: author or staff can delete" on public.posts for delete to authenticated
  using (auth.uid() = author_id or exists (
    select 1 from public.club_members cm where cm.club_id = posts.club_id and cm.user_id = auth.uid() and cm.role in ('staff', 'president')
  ));
create policy "posts: author or staff can update" on public.posts for update to authenticated
  using (auth.uid() = author_id or exists (
    select 1 from public.club_members cm where cm.club_id = posts.club_id and cm.user_id = auth.uid() and cm.role in ('staff', 'president')
  ));

-- comments
create policy "comments: club members can select" on public.comments for select to authenticated using (true);
create policy "comments: authenticated can insert" on public.comments for insert to authenticated with check (auth.uid() = author_id);
create policy "comments: author can delete" on public.comments for delete to authenticated using (auth.uid() = author_id);

-- likes
create policy "likes: authenticated can select" on public.likes for select to authenticated using (true);
create policy "likes: authenticated can insert" on public.likes for insert to authenticated with check (auth.uid() = user_id);
create policy "likes: user can delete own" on public.likes for delete to authenticated using (auth.uid() = user_id);

-- messages
create policy "messages: club members can select" on public.messages for select to authenticated
  using (exists (
    select 1 from public.club_members cm
    where channel = 'club:' || cm.club_id::text and cm.user_id = auth.uid()
  ));
create policy "messages: club members can insert" on public.messages for insert to authenticated
  with check (auth.uid() = sender_id);

-- notice_reads
create policy "notice_reads: user can manage own" on public.notice_reads for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- activity_logs
create policy "activity_logs: user can select own" on public.activity_logs for select to authenticated using (auth.uid() = user_id);
create policy "activity_logs: service role can insert" on public.activity_logs for insert to authenticated with check (true);

-- events
create policy "events: club members can select" on public.events for select to authenticated
  using (exists (select 1 from public.club_members cm where cm.club_id = events.club_id and cm.user_id = auth.uid()));
create policy "events: staff can insert" on public.events for insert to authenticated
  with check (exists (select 1 from public.club_members cm where cm.club_id = events.club_id and cm.user_id = auth.uid() and cm.role in ('staff', 'president')));
create policy "events: staff can update" on public.events for update to authenticated
  using (exists (select 1 from public.club_members cm where cm.club_id = events.club_id and cm.user_id = auth.uid() and cm.role in ('staff', 'president')));
create policy "events: staff can delete" on public.events for delete to authenticated
  using (exists (select 1 from public.club_members cm where cm.club_id = events.club_id and cm.user_id = auth.uid() and cm.role in ('staff', 'president')));

-- event_votes
create policy "event_votes: club members can select" on public.event_votes for select to authenticated using (true);
create policy "event_votes: members can upsert own" on public.event_votes for insert to authenticated with check (auth.uid() = user_id);
create policy "event_votes: members can update own" on public.event_votes for update to authenticated using (auth.uid() = user_id);

-- gallery_items
create policy "gallery_items: club members or graduated can select" on public.gallery_items for select to authenticated using (true);
create policy "gallery_items: club members can insert" on public.gallery_items for insert to authenticated
  with check (exists (select 1 from public.club_members cm where cm.club_id = gallery_items.club_id and cm.user_id = auth.uid()));

-- albums
create policy "albums: anyone can select" on public.albums for select to authenticated using (true);
create policy "albums: club members can insert" on public.albums for insert to authenticated with check (true);

-- dues
create policy "dues_income: club members can select" on public.dues_income for select to authenticated
  using (exists (select 1 from public.club_members cm where cm.club_id = dues_income.club_id and cm.user_id = auth.uid()));
create policy "dues_income: staff can insert" on public.dues_income for insert to authenticated
  with check (exists (select 1 from public.club_members cm where cm.club_id = dues_income.club_id and cm.user_id = auth.uid() and cm.role in ('staff', 'president')));

create policy "dues_expense: club members can select" on public.dues_expense for select to authenticated
  using (exists (select 1 from public.club_members cm where cm.club_id = dues_expense.club_id and cm.user_id = auth.uid()));
create policy "dues_expense: staff can insert" on public.dues_expense for insert to authenticated
  with check (exists (select 1 from public.club_members cm where cm.club_id = dues_expense.club_id and cm.user_id = auth.uid() and cm.role in ('staff', 'president')));

-- ================================================
-- Realtime 활성화
-- ================================================
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.posts;
alter publication supabase_realtime add table public.join_requests;
alter publication supabase_realtime add table public.event_votes;
