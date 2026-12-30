-- Where the motorcycles from V20 stand, how they sound and where their wheels are. Later changes are made in admin.
-- One that has been deleted stays deleted, and what the owner has changed is left alone.

-- The lift is not here: V21 has already moved the one that was on it, which may be another one than in V20.
update motorcycle m set garage_spot = v.spot
from (values
    ('harley-chopper', 'LEFT_1'),
    ('suzuki-gs-550-1978', 'LEFT_2'),
    ('suzuki-gs-550-1980', 'RIGHT_1'),
    ('suzuki-bandit-1200s-2002', 'RIGHT_2')
) as v (slug, spot)
where m.slug = v.slug and m.garage_spot is null and m.status <> 'SOLD';

update motorcycle m set engine_sound = v.sound
from (values
    ('harley-chopper', 'V_TWIN'),
    ('suzuki-gs-1000-1982', 'FOUR'),
    ('suzuki-gs-550-1978', 'FOUR'),
    ('suzuki-gs-550-1980', 'FOUR'),
    ('suzuki-bandit-1200s-2002', 'FOUR')
) as v (slug, sound)
where m.slug = v.slug;

-- Only for the pictures from V20. The wheels are somewhere else in a picture that has been uploaded.
update motorcycle_sprite s
set rear_x = v.rear_x, rear_y = v.rear_y, front_x = v.front_x, front_y = v.front_y, wheel_r = v.r
from motorcycle m
join (values
    ('harley-chopper', 19, 47, 97, 47, 11),
    ('suzuki-gs-1000-1982', 22, 50, 90, 50, 9),
    ('suzuki-gs-550-1978', 22, 50, 90, 50, 9),
    ('suzuki-gs-550-1980', 22, 50, 90, 50, 9),
    ('suzuki-bandit-1200s-2002', 22, 50, 90, 50, 9)
) as v (slug, rear_x, rear_y, front_x, front_y, r) on v.slug = m.slug
where s.motorcycle_id = m.id and s.image_url = '/sprites/mc/' || m.slug || '.png';

with crescent as (
    insert into motorcycle (id, slug, name, summary, summary_en, status, garage_spot, engine_sound, fallback_shape,
                            sort_order, created_at, updated_at)
    select gen_random_uuid(), 'crescent-1260', 'Crescent 1260',
           'Farfars gamla moped. Nu är det min tur att ta hand om den.',
           'My grandfather''s old moped. Now it''s my turn to look after it.',
           'PLANNED', 'LEFT_3', 'SINGLE', 'NAKED', coalesce(max(sort_order) + 1, 0), now(), now()
    from motorcycle
    on conflict (slug) do nothing
    returning id
)
insert into motorcycle_sprite (id, motorcycle_id, image_url, lamp_x, lamp_y, lamp_w, lamp_h,
                               rear_x, rear_y, front_x, front_y, wheel_r, is_current, created_at)
select gen_random_uuid(), id, '/sprites/mc/crescent-1260.png', 88, 24, 3, 5, 36, 53, 83, 53, 6, true, now()
from crescent;
