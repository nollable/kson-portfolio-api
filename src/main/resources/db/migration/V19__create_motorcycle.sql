-- The motorcycle garage (docs/PLAN-mc.md). The same rules are checked in domain/motorcycle, which gives the readable errors.
create table motorcycle (
    id             uuid primary key,
    slug           varchar(60)  not null unique,
    name           varchar(100) not null,
    model_year     integer check (model_year >= 1900),
    summary        varchar(300) not null,
    summary_en     varchar(300) not null default '',
    description    text         not null default '' check (char_length(description) <= 5000),
    description_en text         not null default '' check (char_length(description_en) <= 5000),
    status         varchar(20)  not null check (status in ('RIDING', 'DONE', 'IN_PROGRESS', 'RENOVATING', 'SOLD')),
    hidden         boolean      not null default false,
    acquired_year  integer,
    sold_year      integer,
    on_lift        boolean      not null default false,
    fuse_box       boolean      not null default false,
    specs          jsonb        not null default '[]',
    fallback_shape varchar(10)  not null check (fallback_shape in ('CHOPPER', 'NAKED', 'SPORT')),
    sort_order     integer      not null default 0 check (sort_order >= 0),
    version        bigint       not null default 0,
    created_at     timestamp with time zone not null,
    updated_at     timestamp with time zone not null,
    constraint motorcycle_sold_year_needs_sold check (sold_year is null or status = 'SOLD'),
    constraint motorcycle_sold_after_acquired check (sold_year >= acquired_year),
    constraint motorcycle_specs_max_12
        check (case when jsonb_typeof(specs) = 'array' then jsonb_array_length(specs) <= 12 else false end)
);

-- Several rows per motorcycle, so that older looks can be kept when it is rebuilt. from_year is for later use.
create table motorcycle_sprite (
    id            uuid primary key,
    motorcycle_id uuid         not null references motorcycle (id) on delete cascade,
    image_url     varchar(500) not null,
    lamp_x        integer,
    lamp_y        integer,
    lamp_w        integer,
    lamp_h        integer,
    from_year     integer,
    is_current    boolean      not null default false,
    created_at    timestamp with time zone not null,
    constraint motorcycle_sprite_whole_lamp check (num_nulls(lamp_x, lamp_y, lamp_w, lamp_h) in (0, 4)),
    constraint motorcycle_sprite_lamp_inside
        check (lamp_x >= 0 and lamp_y >= 0 and lamp_w > 0 and lamp_h > 0 and lamp_x + lamp_w <= 120 and lamp_y + lamp_h <= 64)
);
create index motorcycle_sprite_motorcycle on motorcycle_sprite (motorcycle_id);
create unique index motorcycle_sprite_one_current on motorcycle_sprite (motorcycle_id) where is_current;

create table motorcycle_image (
    id            uuid primary key,
    motorcycle_id uuid         not null references motorcycle (id) on delete cascade,
    image_url     varchar(500) not null,
    width         integer      not null check (width > 0),
    height        integer      not null check (height > 0),
    alt           varchar(200) not null default '',
    alt_en        varchar(200) not null default '',
    cover         boolean      not null default false,
    sort_order    integer      not null default 0,
    created_at    timestamp with time zone not null
);
create index motorcycle_image_motorcycle on motorcycle_image (motorcycle_id, sort_order);
create unique index motorcycle_image_one_cover on motorcycle_image (motorcycle_id) where cover;

create table motorcycle_log_entry (
    id            uuid primary key,
    motorcycle_id uuid         not null references motorcycle (id) on delete cascade,
    entry_date    date         not null,
    category      varchar(20)  not null check (category in ('ENGINE', 'ELECTRICAL', 'CHASSIS', 'PAINT', 'OTHER')),
    title         varchar(120) not null,
    title_en      varchar(120) not null default '',
    body          text         not null default '' check (char_length(body) <= 5000),
    body_en       text         not null default '' check (char_length(body_en) <= 5000),
    version       bigint       not null default 0,
    created_at    timestamp with time zone not null,
    updated_at    timestamp with time zone not null
);
create index motorcycle_log_entry_motorcycle on motorcycle_log_entry (motorcycle_id, entry_date desc);

create table motorcycle_log_image (
    entry_id   uuid        not null references motorcycle_log_entry (id) on delete cascade,
    image_id   uuid        not null references motorcycle_image (id) on delete cascade,
    role       varchar(10) not null default 'NORMAL' check (role in ('NORMAL', 'BEFORE', 'AFTER')),
    sort_order integer     not null default 0,
    primary key (entry_id, image_id)
);
create index motorcycle_log_image_image on motorcycle_log_image (image_id);
