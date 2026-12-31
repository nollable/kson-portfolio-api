-- An engine has four parts that can be anywhere in the file: start, idle, rev and leave. Only the idle is required.
-- The rev can be in the same file as the rest now, so its address may be the same as audio_url.
-- Never heard on anything but an engine.
update sound_clip set rev_url = null, rev_start = null, rev_end = null where category <> 'ENGINE';

alter table sound_clip
    -- Where the start ends. Null: it goes straight on into the loop, or there is none when start_s = loop_start.
    add column start_end   double precision,
    add column leave_url   varchar(500),
    add column leave_start double precision,
    add column leave_end   double precision,
    drop constraint engine_recording_loop,
    add constraint sound_clip_loop check (0 <= loop_start and loop_start < loop_end),
    add constraint sound_clip_start check (0 <= start_s and
        case when start_end is null then start_s <= loop_start else start_s < start_end end),
    add constraint sound_clip_leave check (num_nulls(leave_url, leave_start, leave_end) in (0, 3)),
    add constraint sound_clip_leave_order check (0 <= leave_start and leave_start < leave_end),
    add constraint sound_clip_parts check (category = 'ENGINE' or num_nonnulls(start_end, rev_url, leave_url) = 0);
