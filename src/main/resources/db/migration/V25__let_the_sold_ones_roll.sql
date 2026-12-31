-- The sold ones can roll out now, so they get an engine sound and wheels that turn. What the owner has chosen is left alone.
update motorcycle m set engine_sound = v.sound
from (values
    ('harley-night-train-1999', 'V_TWIN'),
    ('suzuki-bandit-1200s-silver', 'FOUR'),
    ('ktm-690-smc', 'SINGLE'),
    ('suzuki-gsx-r-1000-2003', 'FOUR'),
    ('honda-crf450r-2009', 'SINGLE'),
    ('ktm-450-exc', 'SINGLE')
) as v (slug, sound)
where m.slug = v.slug and m.engine_sound = 'NONE';

-- Only for the bundled pictures. The wheels are somewhere else in a picture that has been uploaded.
update motorcycle_sprite s
set rear_x = v.rear_x, rear_y = v.rear_y, front_x = v.front_x, front_y = v.front_y, wheel_r = v.r
from motorcycle m
join (values
    ('harley-night-train-1999', 27, 48, 101, 48, 10),
    ('suzuki-bandit-1200s-silver', 22, 50, 90, 50, 9),
    ('ktm-690-smc', 25, 47, 96, 49, 10)
) as v (slug, rear_x, rear_y, front_x, front_y, r) on v.slug = m.slug
where s.motorcycle_id = m.id and s.image_url = '/sprites/mc/' || m.slug || '.png' and s.wheel_r is null;
