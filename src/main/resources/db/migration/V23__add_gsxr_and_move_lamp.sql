-- The GSX-R 1000, sold long ago. Nothing happens if there is already one with the same address.
with gsxr as (
    insert into motorcycle (id, slug, name, model_year, summary, summary_en, status, fallback_shape, sort_order, created_at, updated_at)
    select gen_random_uuid(), 'suzuki-gsx-r-1000-2003', 'Suzuki GSX-R 1000', 2003,
           'Blå och vit, med kort stubbe till ljuddämpare.',
           'Blue and white, with a stubby exhaust.',
           'SOLD', 'SPORT', coalesce(max(sort_order) + 1, 0), now(), now()
    from motorcycle
    on conflict (slug) do nothing
    returning id
)
insert into motorcycle_sprite (id, motorcycle_id, image_url, lamp_x, lamp_y, lamp_w, lamp_h,
                               rear_x, rear_y, front_x, front_y, wheel_r, is_current, created_at)
select gen_random_uuid(), id, '/sprites/mc/suzuki-gsx-r-1000-2003.png', 93, 22, 5, 6, 24, 50, 92, 50, 9, true, now()
from gsxr;

-- The Night Train has been redrawn from a photo, so its headlight is somewhere else. An uploaded picture is left alone.
update motorcycle_sprite s
set lamp_x = 94, lamp_y = 17, lamp_w = 3, lamp_h = 7
from motorcycle m
where s.motorcycle_id = m.id and m.slug = 'harley-night-train-1999' and s.image_url = '/sprites/mc/harley-night-train-1999.png'
  and (s.lamp_x, s.lamp_y, s.lamp_w, s.lamp_h) = (85, 13, 3, 6);
