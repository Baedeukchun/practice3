-- 새 Supabase 프로젝트의 SQL Editor에서 한 번 실행하세요.
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 20)
);
create table public.albums (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 300),
  invite_code text not null unique default upper(replace(gen_random_uuid()::text, '-', '')),
  deleting boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.album_members (
  album_id uuid not null references public.albums(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  primary key (album_id, user_id)
);
create index album_members_user on public.album_members(user_id);
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.albums(id) on delete cascade,
  uploader_id uuid not null references public.profiles(id),
  uploader_name text not null,
  path text not null unique,
  filename text not null check (char_length(filename) between 1 and 255),
  created_at timestamptz not null default now()
);
create index photos_album on public.photos(album_id, created_at desc);
create table public.join_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_start timestamptz not null default now(),
  attempts integer not null default 0
);

-- SECURITY DEFINER helpers avoid recursive member RLS. All identity comes from auth.uid().
create function public.is_album_member(p_album uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.album_members where album_id = p_album and user_id = auth.uid());
$$;
create function public.is_album_owner(p_album uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.albums where id = p_album and owner_id = auth.uid());
$$;
create function public.storage_permission(p_path text, p_action text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.albums a join public.album_members m on m.album_id = a.id
    where a.id::text = split_part(p_path, '/', 1) and m.user_id = auth.uid()
      and case when p_action = 'insert' then not a.deleting and p_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
               when p_action = 'delete' then a.owner_id = auth.uid() or exists (
                 select 1 from storage.objects o where o.bucket_id = 'album-photos' and o.name = p_path and o.owner_id = auth.uid()::text
               ) else true end
  );
$$;

alter table public.profiles enable row level security;
alter table public.albums enable row level security;
alter table public.album_members enable row level security;
alter table public.photos enable row level security;
alter table public.join_attempts enable row level security;
create policy profiles_self on public.profiles for select to authenticated using (id = auth.uid());
create policy albums_member_read on public.albums for select to authenticated using (public.is_album_member(id));
create policy members_read on public.album_members for select to authenticated using (public.is_album_member(album_id));
create policy photos_member_read on public.photos for select to authenticated using (public.is_album_member(album_id));

create function public.set_nickname(p_nickname text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception '먼저 닉네임으로 시작해 주세요.'; end if;
  insert into public.profiles(id, nickname) values (auth.uid(), btrim(p_nickname))
  on conflict (id) do update set nickname = excluded.nickname;
end;
$$;
create function public.create_album(p_title text, p_description text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.albums(owner_id, title, description) values (auth.uid(), btrim(p_title), btrim(p_description)) returning id into v_id;
  insert into public.album_members(album_id, user_id) values (v_id, auth.uid());
  return v_id;
end;
$$;
create function public.join_album(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_attempts integer;
begin
  if auth.uid() is null then raise exception '먼저 닉네임으로 시작해 주세요.'; end if;
  insert into public.join_attempts(user_id, attempts) values (auth.uid(), 1)
  on conflict (user_id) do update set
    attempts = case when public.join_attempts.window_start < now() - interval '1 minute' then 1 else public.join_attempts.attempts + 1 end,
    window_start = case when public.join_attempts.window_start < now() - interval '1 minute' then now() else public.join_attempts.window_start end
  returning attempts into v_attempts;
  -- Return rather than raise so failed attempts remain committed.
  if v_attempts > 8 then return jsonb_build_object('error', '시도가 많아요. 1분 후 다시 입력해 주세요.'); end if;
  select id into v_id from public.albums where invite_code = upper(btrim(p_code)) and not deleting for update;
  if v_id is null then return jsonb_build_object('error', '참여 코드가 올바르지 않거나 삭제 중인 앨범이에요.'); end if;
  insert into public.album_members(album_id, user_id) values (v_id, auth.uid()) on conflict do nothing;
  return jsonb_build_object('id', v_id);
end;
$$;
create function public.register_photo(p_album uuid, p_path text, p_filename text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_name text;
begin
  perform 1 from public.albums where id = p_album and not deleting for update;
  if not found or not public.is_album_member(p_album) then raise exception '업로드 권한이 없거나 삭제 중인 앨범이에요.'; end if;
  if split_part(p_path, '/', 1) <> p_album::text or not exists (
    select 1 from storage.objects where bucket_id = 'album-photos' and name = p_path and owner_id = auth.uid()::text
      and (metadata->>'size')::bigint between 1 and 10485760
      and metadata->>'mimetype' in ('image/jpeg', 'image/png', 'image/webp')
  ) then raise exception '파일 형식, 크기 또는 소유권을 확인할 수 없어요.'; end if;
  select nickname into v_name from public.profiles where id = auth.uid();
  insert into public.photos(album_id, uploader_id, uploader_name, path, filename)
    values (p_album, auth.uid(), v_name, p_path, p_filename);
end;
$$;
create function public.delete_photo(p_photo uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_photo public.photos;
begin
  select * into v_photo from public.photos where id = p_photo for update;
  if not found then return; end if;
  if not public.is_album_member(v_photo.album_id) or (v_photo.uploader_id <> auth.uid() and not public.is_album_owner(v_photo.album_id)) then raise exception '사진 삭제 권한이 없어요.'; end if;
  if exists(select 1 from storage.objects where bucket_id = 'album-photos' and name = v_photo.path) then raise exception '먼저 사진 파일 삭제를 완료해 주세요.'; end if;
  delete from public.photos where id = p_photo;
end;
$$;
create function public.edit_album(p_album uuid, p_title text, p_description text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_album_owner(p_album) then raise exception '앨범 생성자만 수정할 수 있어요.'; end if;
  update public.albums set title = btrim(p_title), description = btrim(p_description) where id = p_album;
end;
$$;
create function public.begin_album_delete(p_album uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_album_owner(p_album) then raise exception '앨범 생성자만 삭제할 수 있어요.'; end if;
  update public.albums set deleting = true where id = p_album;
end;
$$;
create function public.finish_album_delete(p_album uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_album_owner(p_album) then raise exception '앨범 생성자만 삭제할 수 있어요.'; end if;
  if exists(select 1 from storage.objects where bucket_id = 'album-photos' and split_part(name, '/', 1) = p_album::text) then
    raise exception '파일 정리가 아직 끝나지 않았어요. 앨범 삭제를 다시 시도해 주세요.';
  end if;
  delete from public.albums where id = p_album and deleting;
end;
$$;

-- No direct writes: RPC functions enforce field and identity rules.
revoke all on public.profiles, public.albums, public.album_members, public.photos, public.join_attempts from anon, authenticated;
grant select on public.profiles, public.albums, public.album_members, public.photos to authenticated;
revoke all on function public.is_album_member(uuid), public.is_album_owner(uuid), public.storage_permission(text,text),
  public.set_nickname(text), public.create_album(text,text), public.join_album(text), public.register_photo(uuid,text,text),
  public.delete_photo(uuid), public.edit_album(uuid,text,text), public.begin_album_delete(uuid), public.finish_album_delete(uuid) from public, anon;
grant execute on function public.is_album_member(uuid), public.is_album_owner(uuid), public.storage_permission(text,text),
  public.set_nickname(text), public.create_album(text,text), public.join_album(text), public.register_photo(uuid,text,text),
  public.delete_photo(uuid), public.edit_album(uuid,text,text), public.begin_album_delete(uuid), public.finish_album_delete(uuid) to authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('album-photos', 'album-photos', false, 10485760, array['image/jpeg','image/png','image/webp']);
create policy album_files_read on storage.objects for select to authenticated
  using (bucket_id = 'album-photos' and public.storage_permission(name, 'read'));
create policy album_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'album-photos' and public.storage_permission(name, 'insert'));
create policy album_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'album-photos' and public.storage_permission(name, 'delete'));
commit;
