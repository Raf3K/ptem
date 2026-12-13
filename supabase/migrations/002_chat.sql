-- Jalankan jika database sudah dibuat dari schema.sql versi lama (sudah termasuk di schema.sql terbaru).
create or replace function public.bump_conversation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.chat_conversations
     set last_message_at = now(), status = case when new.is_from_admin then status else 'open' end
   where id = new.conversation_id;
  return new;
end $$;
drop trigger if exists trg_bump_conversation on public.chat_messages;
create trigger trg_bump_conversation after insert on public.chat_messages for each row execute function public.bump_conversation();
