-- Turnjoy Innovative Services — Supabase schema for Cloudflare Pages frontend.
-- Run this in the Supabase SQL editor, then set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Cloudflare Pages.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  email text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.profiles(id) on delete set null,
  name text not null,
  email text not null default '',
  phone text not null,
  location text not null default '',
  pillar text not null,
  title text not null,
  details text not null default '',
  fulfilment text not null default 'Delivery',
  status text not null default 'New' check (status in ('New', 'In review', 'Quoted', 'In progress', 'Ready', 'Completed', 'Declined')),
  source text not null default 'quote-modal' check (source in ('quote-modal', 'dashboard')),
  express boolean not null default false,
  service jsonb,
  estimated_total numeric(12,2),
  requires_quote boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  sender text not null check (sender in ('customer', 'admin', 'system')),
  body text not null,
  created_at timestamptz not null default now(),
  read_by_customer boolean not null default false,
  read_by_admin boolean not null default false
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_admin = true
  )
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, email, is_admin)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    new.email,
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.requests enable row level security;
alter table public.messages enable row level security;

create policy "Profiles view own" on public.profiles
  for select to authenticated
  using (id = auth.uid());

create policy "Requests view own or admin" on public.requests
  for select to authenticated
  using (customer_id = auth.uid() or public.is_admin());

create policy "Requests insert guest owner or admin" on public.requests
  for insert to anon, authenticated
  with check (
    (customer_id is null and auth.uid() is null)
    or customer_id = auth.uid()
    or public.is_admin()
  );

create policy "Requests update admin" on public.requests
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Requests delete admin" on public.requests
  for delete to authenticated
  using (public.is_admin());

create policy "Messages view request owner or admin" on public.messages
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.requests r
      where r.id = request_id
        and r.customer_id = auth.uid()
    )
  );

create policy "Messages insert customer on own request" on public.messages
  for insert to authenticated
  with check (
    sender = 'customer'
    and exists (
      select 1 from public.requests r
      where r.id = request_id
        and r.customer_id = auth.uid()
    )
  );

create policy "Messages insert admin" on public.messages
  for insert to authenticated
  with check (public.is_admin() and sender = 'admin');

create policy "Messages insert system for request creator" on public.messages
  for insert to anon, authenticated
  with check (
    sender = 'system'
    and exists (
      select 1 from public.requests r
      where r.id = request_id
        and (
          r.customer_id = auth.uid()
          or (r.customer_id is null and auth.uid() is null)
          or public.is_admin()
        )
    )
  );

create policy "Messages customer mark admin read" on public.messages
  for update to authenticated
  using (
    sender = 'admin'
    and exists (
      select 1 from public.requests r
      where r.id = request_id
        and r.customer_id = auth.uid()
    )
  )
  with check (
    sender = 'admin'
    and read_by_customer = true
    and exists (
      select 1 from public.requests r
      where r.id = request_id
        and r.customer_id = auth.uid()
    )
  );

create policy "Messages admin mark customer read" on public.messages
  for update to authenticated
  using (public.is_admin() and sender = 'customer')
  with check (public.is_admin() and sender = 'customer' and read_by_admin = true);

create index if not exists requests_customer_id_idx on public.requests(customer_id);
create index if not exists requests_created_at_idx on public.requests(created_at desc);
create index if not exists messages_request_id_idx on public.messages(request_id);
create index if not exists messages_created_at_idx on public.messages(created_at);

-- After running this script, create the first admin user in Supabase Auth, then run:
-- update public.profiles set is_admin = true where email = 'admin@yourdomain.com';


-- Private artwork and print files. Upload/read access requires the request owner or an admin account.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('request-files', 'request-files', false, 26214400, null)
on conflict (id) do update set public = false, file_size_limit = 26214400, allowed_mime_types = null;

create or replace function public.can_access_request_attachment(request_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.requests r
    where r.id::text = request_key
      and (r.customer_id = auth.uid() or public.is_admin())
  )
$$;

revoke all on function public.can_access_request_attachment(text) from public;
grant execute on function public.can_access_request_attachment(text) to authenticated;

drop policy if exists "Authenticated request owners upload request files" on storage.objects;
create policy "Authenticated request owners upload request files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'request-files'
    and split_part(name, '/', 1) = 'requests'
    and public.can_access_request_attachment(split_part(name, '/', 2))
  );

drop policy if exists "Authenticated request owners read request files" on storage.objects;
create policy "Authenticated request owners read request files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'request-files'
    and split_part(name, '/', 1) = 'requests'
    and public.can_access_request_attachment(split_part(name, '/', 2))
  );

create or replace function public.set_request_attachments(request_key uuid, attachment_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if attachment_data is null or jsonb_typeof(attachment_data) is distinct from 'array' then
    raise exception 'attachment_data must be an array';
  end if;
  update public.requests r
  set service = jsonb_set(coalesce(r.service, '{}'::jsonb), '{attachments}', attachment_data, true),
      updated_at = now()
  where r.id = request_key
    and (r.customer_id = auth.uid() or public.is_admin());
  if not found then
    raise exception 'Request not found or access denied';
  end if;
end;
$$;
revoke all on function public.set_request_attachments(uuid, jsonb) from public;
grant execute on function public.set_request_attachments(uuid, jsonb) to authenticated;

drop policy if exists "Authenticated request owners delete request files" on storage.objects;
create policy "Authenticated request owners delete request files" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'request-files'
    and split_part(name, '/', 1) = 'requests'
    and public.can_access_request_attachment(split_part(name, '/', 2))
  );
