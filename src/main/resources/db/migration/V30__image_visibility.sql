-- Which photos a visitor sees, and where. See domain/motorcycle/ImageVisibility. Every photo so far is NORMAL.
alter table motorcycle_image
    add column visibility varchar(10) not null default 'NORMAL'
        constraint motorcycle_image_visibility check (visibility in ('FEATURED', 'NORMAL', 'HIDDEN')),
    add constraint motorcycle_image_cover_is_shown check (not (cover and visibility = 'HIDDEN'));
