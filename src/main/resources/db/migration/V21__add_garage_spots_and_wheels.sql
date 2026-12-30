-- The garage as a room (docs/PLAN-mc2.md). The same rules are checked in domain/motorcycle, which gives the readable errors.
alter table motorcycle
    add column garage_spot varchar(10)
        constraint motorcycle_garage_spot_known
        check (garage_spot in ('LEFT_1', 'LEFT_2', 'LEFT_3', 'RIGHT_1', 'RIGHT_2', 'RIGHT_3', 'LIFT')),
    add column engine_sound varchar(10) not null default 'NONE'
        constraint motorcycle_engine_sound_known check (engine_sound in ('V_TWIN', 'FOUR', 'SINGLE', 'NONE')),
    drop constraint motorcycle_status_check,
    add constraint motorcycle_status_check
        check (status in ('RIDING', 'DONE', 'IN_PROGRESS', 'RENOVATING', 'PLANNED', 'SOLD'));

-- Nothing stopped two motorcycles from being on the lift. The first one that visitors see keeps it.
update motorcycle set garage_spot = 'LIFT'
where id = (select id from motorcycle where on_lift and status <> 'SOLD' order by hidden, sort_order, slug limit 1);

alter table motorcycle drop column on_lift;

create unique index motorcycle_one_per_garage_spot on motorcycle (garage_spot) where status <> 'SOLD';

-- The middle of the hubs and the radius of the rims, in the sprite's own pixels.
alter table motorcycle_sprite
    add column rear_x integer,
    add column rear_y integer,
    add column front_x integer,
    add column front_y integer,
    add column wheel_r integer,
    add constraint motorcycle_sprite_all_wheels check (num_nulls(rear_x, rear_y, front_x, front_y, wheel_r) in (0, 5)),
    add constraint motorcycle_sprite_wheels_inside
        check (wheel_r > 0
            and least(rear_x, front_x) - wheel_r >= 0 and greatest(rear_x, front_x) + wheel_r <= 120
            and least(rear_y, front_y) - wheel_r >= 0 and greatest(rear_y, front_y) + wheel_r <= 64);
