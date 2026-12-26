-- The front page settings, one JSON document per version (docs/PLAN-startsida.md).

-- Rows are only ever added. The newest one is what visitors see.
create table site_version (
    id           bigint generated always as identity primary key,
    content      jsonb not null,
    published_at timestamp with time zone not null,
    comment      varchar(200)
);

-- Always exactly one row. content is null when nothing differs from the published version.
-- version goes up with every change, also when the draft is published or discarded, so an old tab always gets 409.
create table site_draft (
    id         smallint primary key check (id = 1),
    content    jsonb,
    version    bigint not null,
    updated_at timestamp with time zone
);
insert into site_draft (id, version) values (1, 0);
