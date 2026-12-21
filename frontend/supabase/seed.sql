-- Jalankan schema.sql dahulu, kemudian skrip ini dalam Supabase SQL Editor.
-- Gantikan alamat e-mel di bawah dengan akaun Studyflow yang sudah didaftarkan.
-- Tutup tab aplikasi sebelum menjalankan seed, kemudian buka semula selepas selesai.
do $seed$
declare
  target_email text := 'GANTI_EMAIL_ANDA';
  target_user_id uuid;
  base_date date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
  seed_tasks jsonb;
  seed_sessions jsonb;
  seed_suggestions jsonb;
begin
  select id into target_user_id
  from auth.users
  where lower(email) = lower(target_email);

  if target_user_id is null then
    raise exception 'Akaun % tidak ditemui. Daftar akaun Studyflow dan tetapkan target_email dahulu.', target_email;
  end if;

  select jsonb_agg(jsonb_build_object(
    'id', id, 'title', title, 'course', course,
    'deadline', to_char(base_date + day_offset, 'YYYY-MM-DD'),
    'priority', priority, 'estimatedHours', hours, 'status', status
  ) order by day_offset, id) into seed_tasks
  from (values
    ('seed-task-fyp-proposal', 'Siapkan proposal projek tahun akhir', 'FYP301', 2, 'high', 6, 'active'),
    ('seed-task-database', 'Reka bentuk ERD sistem perpustakaan', 'CSC204', 4, 'high', 4, 'active'),
    ('seed-task-algorithms', 'Latihan algoritma carian dan pengisihan', 'CSC210', 6, 'medium', 3, 'active'),
    ('seed-task-web', 'Bangunkan halaman dashboard responsif', 'WEB202', 8, 'high', 5, 'active'),
    ('seed-task-statistics', 'Ulang kaji taburan kebarangkalian', 'STA201', 10, 'medium', 2, 'active'),
    ('seed-task-presentation', 'Sediakan slaid pembentangan kumpulan', 'COM203', 12, 'low', 2, 'active'),
    ('seed-task-network', 'Hantar laporan makmal rangkaian', 'NET201', -2, 'medium', 3, 'completed'),
    ('seed-task-literature', 'Ringkaskan artikel kajian berkaitan', 'FYP301', -1, 'high', 4, 'completed')
  ) as task(id, title, course, day_offset, priority, hours, status);

  select jsonb_agg(jsonb_build_object(
    'id', id, 'taskId', task_id,
    'date', to_char(base_date + day_offset, 'YYYY-MM-DD'),
    'duration', duration, 'completed', completed, 'note', note,
    'createdAt', (extract(epoch from (
      (base_date + day_offset + time '20:00') at time zone 'Asia/Kuala_Lumpur'
    )) * 1000)::bigint
  ) order by day_offset desc, id) into seed_sessions
  from (values
    ('seed-session-01', 'seed-task-literature', -6, 45, true, 'Mengenal pasti tiga artikel berkaitan sistem pembelajaran.'),
    ('seed-session-02', 'seed-task-network', -5, 60, true, 'Menyiapkan konfigurasi rangkaian dan tangkapan skrin.'),
    ('seed-session-03', 'seed-task-fyp-proposal', -4, 45, true, 'Merangka pernyataan masalah dan objektif projek.'),
    ('seed-session-04', 'seed-task-database', -3, 30, false, 'Perlu menyemak semula hubungan antara entiti.'),
    ('seed-session-05', 'seed-task-network', -2, 45, true, 'Menyemak laporan makmal sebelum dihantar.'),
    ('seed-session-06', 'seed-task-literature', -1, 60, true, 'Melengkapkan ringkasan dan perbandingan artikel.'),
    ('seed-session-07', 'seed-task-fyp-proposal', -1, 45, true, 'Menyediakan skop projek dan carta perancangan.'),
    ('seed-session-08', 'seed-task-algorithms', -1, 25, false, 'Latihan binary search memerlukan sesi susulan.')
  ) as session(id, task_id, day_offset, duration, completed, note);

  select jsonb_agg(jsonb_build_object(
    'id', id, 'taskId', task_id,
    'date', to_char(base_date + day_offset, 'YYYY-MM-DD'),
    'time', start_time, 'duration', 45, 'status', status, 'reason', reason
  ) || case when status = 'accepted'
    then jsonb_build_object('calendarSync', 'pending') else '{}'::jsonb end
    order by day_offset, start_time) into seed_suggestions
  from (values
    ('seed-plan-01', 'seed-task-fyp-proposal', 0, '18:00', 'accepted', 'Keutamaan tinggi dan deadline hampir tiba'),
    ('seed-plan-02', 'seed-task-database', 1, '18:00', 'accepted', 'Persediaan reka bentuk pangkalan data'),
    ('seed-plan-03', 'seed-task-algorithms', 2, '18:00', 'suggested', 'Sambungan latihan daripada sesi terdahulu'),
    ('seed-plan-04', 'seed-task-web', 3, '18:00', 'suggested', 'Keutamaan tinggi'),
    ('seed-plan-05', 'seed-task-statistics', 4, '18:00', 'suggested', 'Ruang dalam jadual')
  ) as suggestion(id, task_id, day_offset, start_time, status, reason);

  -- Cipta rekod pengguna jika belum ada. Profil dan tetapan sedia ada dikekalkan.
  insert into public.studyflow_data(user_id, payload)
  values (target_user_id, jsonb_build_object(
    'schemaVersion', 2,
    'profile', jsonb_build_object('name', split_part(target_email, '@', 1)),
    'availability', jsonb_build_object(
      'days', jsonb_build_array(0, 1, 2, 3, 4, 5, 6),
      'start', '18:00', 'end', '21:00', 'length', 45
    ),
    'tasks', '[]'::jsonb, 'sessions', '[]'::jsonb, 'suggestions', '[]'::jsonb
  )) on conflict (user_id) do nothing;

  -- Kunci rekod semasa menggabungkan supaya data tidak ditulis daripada salinan lama.
  perform 1 from public.studyflow_data where user_id = target_user_id for update;

  update public.studyflow_data as stored
  set payload = stored.payload || jsonb_build_object(
    'schemaVersion', 2,
    'tasks', coalesce(stored.payload->'tasks', '[]'::jsonb) || coalesce((
      select jsonb_agg(item) from jsonb_array_elements(seed_tasks) as seed(item)
      where not exists (
        select 1 from jsonb_array_elements(coalesce(stored.payload->'tasks', '[]'::jsonb)) as existing(item)
        where existing.item->>'id' = seed.item->>'id'
      )
    ), '[]'::jsonb),
    'sessions', coalesce(stored.payload->'sessions', '[]'::jsonb) || coalesce((
      select jsonb_agg(item) from jsonb_array_elements(seed_sessions) as seed(item)
      where not exists (
        select 1 from jsonb_array_elements(coalesce(stored.payload->'sessions', '[]'::jsonb)) as existing(item)
        where existing.item->>'id' = seed.item->>'id'
      )
    ), '[]'::jsonb),
    'suggestions', coalesce(stored.payload->'suggestions', '[]'::jsonb) || coalesce((
      select jsonb_agg(item) from jsonb_array_elements(seed_suggestions) as seed(item)
      where not exists (
        select 1 from jsonb_array_elements(coalesce(stored.payload->'suggestions', '[]'::jsonb)) as existing(item)
        where existing.item->>'id' = seed.item->>'id'
      )
    ), '[]'::jsonb)
  ), updated_at = now()
  where stored.user_id = target_user_id;

  raise notice 'Seed selesai untuk %. Jumlah data: 8 tugasan, 8 sesi dan 5 cadangan (rekod seed sedia ada dilangkau).', target_email;
end;
$seed$;
