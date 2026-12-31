-- Two more that have been sold: a Honda CRF450R and a KTM 450 EXC. One that already has the same address is left alone.
with bikes (slug, name, model_year, summary, summary_en, place, lamp_x, lamp_y, lamp_w, lamp_h) as (
    values
        ('honda-crf450r-2009', 'Honda CRF450R', 2009, 'Helsvart crossare.', 'An all-black motocross bike.',
         1, null::integer, null::integer, null::integer, null::integer),
        ('ktm-450-exc', 'KTM 450 EXC', null::integer, 'Orange och svart enduro.', 'An orange and black enduro bike.',
         2, 89, 15, 3, 5)
), added as (
    insert into motorcycle (id, slug, name, model_year, summary, summary_en, status, fallback_shape, sort_order, created_at, updated_at)
    select gen_random_uuid(), slug, name, model_year, summary, summary_en, 'SOLD', 'NAKED',
           (select coalesce(max(sort_order), -1) from motorcycle) + place, now(), now()
    from bikes
    on conflict (slug) do nothing
    returning id, slug
)
insert into motorcycle_sprite (id, motorcycle_id, image_url, lamp_x, lamp_y, lamp_w, lamp_h,
                               rear_x, rear_y, front_x, front_y, wheel_r, is_current, created_at)
select gen_random_uuid(), added.id, '/sprites/mc/' || added.slug || '.png', lamp_x, lamp_y, lamp_w, lamp_h, 24, 47, 96, 47, 11, true, now()
from added join bikes on bikes.slug = added.slug;
