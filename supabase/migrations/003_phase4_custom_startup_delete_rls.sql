-- FoundrReach Phase 4: Allow creators to update or delete their own custom startups & founders
drop policy if exists "Users can update custom startups" on public.startups;
create policy "Users can update custom startups" on public.startups
  for update using (auth.uid() = created_by and is_sample_seed = false)
  with check (auth.uid() = created_by and is_sample_seed = false);

drop policy if exists "Users can update custom founders" on public.founders;
create policy "Users can update custom founders" on public.founders
  for update using (auth.uid() = created_by and is_custom = true)
  with check (auth.uid() = created_by and is_custom = true);

drop policy if exists "Users can delete custom startups" on public.startups;
create policy "Users can delete custom startups" on public.startups
  for delete using (auth.uid() = created_by and is_sample_seed = false);

drop policy if exists "Users can delete custom founders" on public.founders;
create policy "Users can delete custom founders" on public.founders
  for delete using (auth.uid() = created_by and is_custom = true);
