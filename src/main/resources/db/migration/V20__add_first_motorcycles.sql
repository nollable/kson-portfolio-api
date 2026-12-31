-- The eight motorcycles the garage opens with. Later changes are made in admin.
-- The sprites are in frontend/public/sprites/mc. The years of sale are not known yet.
insert into motorcycle (id, slug, name, model_year, summary, summary_en, status, on_lift, fuse_box, fallback_shape,
                        sort_order, created_at, updated_at)
values
    (gen_random_uuid(), 'harley-chopper', 'Harley-Davidson, chopper', null,
     'Helt isärplockad, motorn renoverad och hela elsystemet nytt.',
     'Taken apart completely, with a rebuilt engine and all new wiring.',
     'DONE', false, false, 'CHOPPER', 0, now(), now()),
    (gen_random_uuid(), 'suzuki-gs-1000-1982', 'Suzuki GS 1000', 1982,
     'Renoveras. Byggloggen fylls på efter hand.',
     'Being restored. The build log grows along the way.',
     'RENOVATING', true, false, 'NAKED', 1, now(), now()),
    (gen_random_uuid(), 'suzuki-gs-550-1978', 'Suzuki GS 550', 1978,
     'Café racer med brun tank. Eget elsystem på ESP32 är på gång.',
     'Café racer with a brown tank. A custom ESP32 electrical system is in the works.',
     'IN_PROGRESS', false, true, 'NAKED', 2, now(), now()),
    (gen_random_uuid(), 'suzuki-gs-550-1980', 'Suzuki GS 550', 1980,
     'Svart med blå tankdekor och gula linjer.',
     'Black with blue tank graphics and yellow lines.',
     'RIDING', false, false, 'NAKED', 3, now(), now()),
    (gen_random_uuid(), 'suzuki-bandit-1200s-2002', 'Suzuki Bandit 1200S', 2002,
     'Blå GSF 1200S med halvkåpa.',
     'Blue GSF 1200S with a half fairing.',
     'RIDING', false, false, 'SPORT', 4, now(), now()),
    (gen_random_uuid(), 'harley-night-train-1999', 'Harley Night Train', 1999,
     'Svart med röda eldflammor på tanken.',
     'Black with red flames on the tank.',
     'SOLD', false, false, 'CHOPPER', 5, now(), now()),
    (gen_random_uuid(), 'suzuki-bandit-1200s-silver', 'Suzuki Bandit 1200S', null,
     'Likadan som den blå, fast i silver.',
     'The same as the blue one, but in silver.',
     'SOLD', false, false, 'SPORT', 6, now(), now()),
    (gen_random_uuid(), 'ktm-690-smc', 'KTM 690 SMC', null,
     'Orange fälgar och en dekor full av klistermärken.',
     'Orange rims and graphics full of stickers.',
     'SOLD', false, false, 'NAKED', 7, now(), now());

insert into motorcycle_sprite (id, motorcycle_id, image_url, lamp_x, lamp_y, lamp_w, lamp_h, is_current, created_at)
select gen_random_uuid(), m.id, '/sprites/mc/' || m.slug || '.png', lamp.x, lamp.y, lamp.w, lamp.h, true, now()
from motorcycle m
join (values
    ('harley-chopper', 77, 17, 3, 4),
    ('suzuki-gs-1000-1982', 83, 15, 4, 7),
    ('suzuki-gs-550-1978', 82, 16, 3, 6),
    ('suzuki-gs-550-1980', 84, 15, 3, 7),
    ('suzuki-bandit-1200s-2002', 86, 20, 5, 5),
    ('harley-night-train-1999', 85, 13, 3, 6),
    ('suzuki-bandit-1200s-silver', 86, 20, 5, 5),
    ('ktm-690-smc', 88, 19, 3, 4)
) as lamp (slug, x, y, w, h) on lamp.slug = m.slug;
