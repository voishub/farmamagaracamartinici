create policy "Anyone reads button documents"
on storage.objects for select to anon, authenticated
using (bucket_id = 'documents');

create policy "Admins upload button documents"
on storage.objects for insert to authenticated
with check (bucket_id = 'documents' and public.has_role(auth.uid(), 'admin'));

create policy "Admins update button documents"
on storage.objects for update to authenticated
using (bucket_id = 'documents' and public.has_role(auth.uid(), 'admin'))
with check (bucket_id = 'documents' and public.has_role(auth.uid(), 'admin'));

create policy "Admins delete button documents"
on storage.objects for delete to authenticated
using (bucket_id = 'documents' and public.has_role(auth.uid(), 'admin'));