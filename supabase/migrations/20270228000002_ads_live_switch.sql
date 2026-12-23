-- Ad settings reach the phones at once (owner, 2026-12-23: switching ads off in the admin site did not
-- stop them): any change to ad_settings sends the same tiny public "changed" message as the Store
-- (topic store, payload { table: 'ad_settings' }); the app then reloads its ad settings.
create trigger ad_settings_changed after insert or update or delete on public.ad_settings
  for each statement execute function public._store_changed();
