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
