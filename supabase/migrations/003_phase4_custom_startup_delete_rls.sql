-- FoundrReach Phase 4: Allow creators to delete their own custom startups & founders
drop policy if exists "Users can delete custom startups" on public.startups;
create policy "Users can delete custom startups" on public.startups
  for delete using (auth.uid() = created_by and is_sample_seed = false);

drop policy if exists "Users can delete custom founders" on public.founders;
create policy "Users can delete custom founders" on public.founders
  for delete using (auth.uid() = created_by and is_custom = true);
