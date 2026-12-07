create table project (
    id          uuid primary key,
    slug        varchar(60)  not null unique,
    title       varchar(100) not null,
    summary     varchar(300) not null,
    description text         not null default '',
    tech_stack  text[]       not null default '{}',
    repo_url    varchar(500),
    demo_url    varchar(500),
    status      varchar(20)  not null,
    featured    boolean      not null default false,
    sort_order  integer      not null default 0,
    created_at  timestamp with time zone not null,
    updated_at  timestamp with time zone not null
);
