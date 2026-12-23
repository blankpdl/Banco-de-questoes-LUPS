-- Torna um usuário existente (Authentication → Users) administrador.
-- Troque o e-mail e execute no SQL Editor do Supabase.
insert into public.admins (user_id)
select id from auth.users where email = 'ablankfreitas@gmail.com'
on conflict do nothing;
