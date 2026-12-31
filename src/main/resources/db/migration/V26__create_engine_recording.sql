-- Real engine sounds. Each is saved once and can be chosen for any number of motorcycles.
-- The same rules are checked in domain/motorcycle/EngineRecording, which gives the readable errors.
create table engine_recording (
    id          uuid primary key,
    name        varchar(80)              not null,
    -- Seconds into the file: where it starts, and the idle that is repeated until someone turns the engine off.
    audio_url   varchar(500)             not null,
    start_s     double precision         not null,
    loop_start  double precision         not null,
    loop_end    double precision         not null,
    volume      double precision         not null,
    -- Opening the throttle, in a file of its own. All three or none.
    rev_url     varchar(500),
    rev_start   double precision,
    rev_end     double precision,
    credit      varchar(200)             not null default '',
    source_url  varchar(500)             not null default '',
    version     bigint                   not null default 0,
    created_at  timestamp with time zone not null,
    updated_at  timestamp with time zone not null,
    constraint engine_recording_loop check (0 <= start_s and start_s <= loop_start and loop_start < loop_end),
    constraint engine_recording_rev check (num_nulls(rev_url, rev_start, rev_end) in (0, 3)),
    constraint engine_recording_rev_order check (0 <= rev_start and rev_start < rev_end),
    constraint engine_recording_volume check (volume between 0 and 2)
);

-- Null, or a recording that is deleted, means the simple sound in engine_sound.
alter table motorcycle
    add column engine_recording_id uuid
        constraint motorcycle_engine_recording_exists references engine_recording (id) on delete set null;

create index motorcycle_engine_recording on motorcycle (engine_recording_id);
