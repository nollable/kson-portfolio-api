-- Visits and button clicks. No IP and no raw User-Agent: visitor_hash is sha256(salt of the day + IP)
-- and the client is reduced to rough OS, browser and device. The unique key counts each visitor
-- once per type, target and day.
create table stats_event (
    id           bigserial    primary key,
    type         varchar(16)  not null,
    target       varchar(80)  not null,
    visitor_hash char(64)     not null,
    os           varchar(16)  not null,
    browser      varchar(16)  not null,
    device       varchar(8)   not null,
    day          date         not null,
    created_at   timestamptz  not null,
    constraint stats_event_once_per_day unique (type, target, visitor_hash, day)
);

create index stats_event_day on stats_event (day);

-- Only today's salt is kept. When the day changes the old row is deleted, so old hashes can
-- never be traced back to an IP.
create table stats_salt (
    day  date  primary key,
    salt bytea not null
);
