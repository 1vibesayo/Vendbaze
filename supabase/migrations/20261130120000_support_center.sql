-- Vendbaze merchant support center: tickets, conversation messages and attachments.

create sequence if not exists public.support_ticket_number_seq start 1001;

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number bigint not null unique default nextval('public.support_ticket_number_seq'),
  merchant_id uuid not null references public.profiles(id) on delete cascade,
  store_id uuid references public.stores(id) on delete set null,
  subject text not null check (char_length(trim(subject)) between 3 and 160),
  category text not null check (category in (
    'store_setup', 'products', 'orders', 'store_design', 'billing',
    'domains', 'account', 'technical', 'vendtag', 'other'
  )),
  status text not null default 'open' check (status in (
    'open', 'in_progress', 'awaiting_reply', 'resolved', 'closed'
  )),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists support_tickets_merchant_updated_idx
  on public.support_tickets (merchant_id, last_message_at desc);
create index if not exists support_tickets_store_idx
  on public.support_tickets (store_id, last_message_at desc);

alter table public.support_tickets enable row level security;

create policy "Merchants can read their support tickets"
  on public.support_tickets for select to authenticated
  using (merchant_id = (select auth.uid()));
create policy "Merchants can create their support tickets"
  on public.support_tickets for insert to authenticated
  with check (
    merchant_id = (select auth.uid())
    and (store_id is null or exists (
      select 1 from public.stores s
      where s.id = store_id and s.merchant_id = (select auth.uid())
    ))
  );
create policy "Merchants can update status on their support tickets"
  on public.support_tickets for update to authenticated
  using (merchant_id = (select auth.uid()))
  with check (merchant_id = (select auth.uid()));
create policy "Merchants can delete their own tickets"
  on public.support_tickets for delete to authenticated
  using (merchant_id = (select auth.uid()));

revoke all on public.support_tickets from anon;
grant select, insert, delete on public.support_tickets to authenticated;
grant update (status) on public.support_tickets to authenticated;
grant usage, select on sequence public.support_ticket_number_seq to authenticated;

create table if not exists public.support_ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_type text not null check (sender_type in ('merchant', 'support')),
  message text not null check (char_length(trim(message)) between 1 and 10000),
  created_at timestamptz not null default now()
);

create index if not exists support_ticket_messages_ticket_created_idx
  on public.support_ticket_messages (ticket_id, created_at asc);

alter table public.support_ticket_messages enable row level security;

create policy "Merchants can read messages on their tickets"
  on public.support_ticket_messages for select to authenticated
  using (exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id and t.merchant_id = (select auth.uid())
  ));
create policy "Merchants can add messages to their tickets"
  on public.support_ticket_messages for insert to authenticated
  with check (
    sender_type = 'merchant'
    and sender_id = (select auth.uid())
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.merchant_id = (select auth.uid())
    )
  );
revoke all on public.support_ticket_messages from anon;
grant select, insert, delete on public.support_ticket_messages to authenticated;
create policy "Merchants can delete messages on their own tickets"
  on public.support_ticket_messages for delete to authenticated
  using (exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id and t.merchant_id = (select auth.uid())
  ));

create table if not exists public.support_ticket_attachments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  message_id uuid not null references public.support_ticket_messages(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 10485760),
  created_at timestamptz not null default now()
);

create index if not exists support_ticket_attachments_ticket_idx
  on public.support_ticket_attachments (ticket_id, created_at);

alter table public.support_ticket_attachments enable row level security;

create policy "Merchants can read their ticket attachments"
  on public.support_ticket_attachments for select to authenticated
  using (exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id and t.merchant_id = (select auth.uid())
  ));
create policy "Merchants can add attachments to their tickets"
  on public.support_ticket_attachments for insert to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.merchant_id = (select auth.uid())
    )
    and exists (
      select 1 from public.support_ticket_messages m
      where m.id = message_id and m.ticket_id = ticket_id and m.sender_id = (select auth.uid())
    )
  );
revoke all on public.support_ticket_attachments from anon;
grant select, insert, delete on public.support_ticket_attachments to authenticated;
create policy "Merchants can delete their ticket attachment metadata"
  on public.support_ticket_attachments for delete to authenticated
  using (exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id and t.merchant_id = (select auth.uid())
  ));

-- Update ticket activity and set the merchant-facing status when a merchant replies.
create or replace function public.touch_support_ticket_from_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.support_tickets
  set last_message_at = new.created_at,
      updated_at = new.created_at,
      status = case when new.sender_type = 'merchant' then 'open' else 'awaiting_reply' end
  where id = new.ticket_id;
  return new;
end;
$$;
revoke all on function public.touch_support_ticket_from_message() from public, anon, authenticated;
create trigger support_ticket_message_touch
  after insert on public.support_ticket_messages
  for each row execute function public.touch_support_ticket_from_message();

-- Private bucket. Merchant files are scoped by user/ticket/message folder paths.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'support-attachments', 'support-attachments', false, 10485760,
  array['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','application/zip']
)
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = excluded.allowed_mime_types;

create policy "Merchants upload support attachments to own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'support-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.support_tickets t
      where t.id::text = (storage.foldername(name))[2]
        and t.merchant_id = (select auth.uid())
    )
  );
create policy "Merchants read own support attachments"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'support-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.support_tickets t
      where t.id::text = (storage.foldername(name))[2]
        and t.merchant_id = (select auth.uid())
    )
  );
create policy "Merchants delete own support attachments"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'support-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.support_tickets t
      where t.id::text = (storage.foldername(name))[2]
        and t.merchant_id = (select auth.uid())
    )
  );
