-- =====================================================================
-- 04_imagens_exercicios.sql: imagens dos exercícios (bonequinho 3D).
-- Bucket público (qualquer pessoa vê a imagem pelo link); só a
-- administradora envia, troca ou apaga. Pode rodar de novo.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bib-imagens', 'bib-imagens', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists bib_imagens_admin_insere on storage.objects;
create policy bib_imagens_admin_insere on storage.objects for insert to authenticated
  with check (bucket_id = 'bib-imagens' and public.ctl_eh_admin());
drop policy if exists bib_imagens_admin_atualiza on storage.objects;
create policy bib_imagens_admin_atualiza on storage.objects for update to authenticated
  using (bucket_id = 'bib-imagens' and public.ctl_eh_admin());
drop policy if exists bib_imagens_admin_apaga on storage.objects;
create policy bib_imagens_admin_apaga on storage.objects for delete to authenticated
  using (bucket_id = 'bib-imagens' and public.ctl_eh_admin());
drop policy if exists bib_imagens_admin_le on storage.objects;
create policy bib_imagens_admin_le on storage.objects for select to authenticated
  using (bucket_id = 'bib-imagens' and public.ctl_eh_admin());
