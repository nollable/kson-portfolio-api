-- The engine sounds become a library with music, effects and ambience too. Those that exist are engines.
-- The same rules are checked in domain/motorcycle/SoundClip, which gives the readable errors.
alter table engine_recording rename to sound_clip;

alter table sound_clip
    add column category varchar(10) not null default 'ENGINE'
        constraint sound_clip_category_known check (category in ('ENGINE', 'MUSIC', 'EFFECT', 'AMBIENCE')),
    -- Where in the garage it is heard. Null: only saved, or an engine, which a motorcycle chooses.
    add column placement varchar(12)
        constraint sound_clip_placement_fits check (
            (category = 'MUSIC' and placement = 'SPEAKERS')
            or (category = 'AMBIENCE' and placement = 'BACKGROUND')
            or (category = 'EFFECT' and placement in ('LAMP', 'POOL'))
            or placement is null);

alter table sound_clip alter column category drop default;
