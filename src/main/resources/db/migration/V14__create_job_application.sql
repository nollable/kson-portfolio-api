-- The owner's job applications, shown only in admin. status and status_on are copies of the latest row in
-- job_application_event, so the list never has to work them out. GHOSTED after a time without an answer is
-- worked out when reading and is not stored.
create table job_application (
    id            bigint generated always as identity primary key,
    company       varchar(150)  not null,
    role          varchar(200),
    url           varchar(2000),
    source        varchar(100),
    applied_on    date          not null,
    location      varchar(100),
    work_mode     varchar(10),
    contact_name  varchar(150),
    contact_email varchar(254),
    contact_phone varchar(50),
    technologies  varchar(500),
    salary        varchar(100),
    cv_version    varchar(150),
    notes         text,
    ad_text       text,
    next_step     varchar(200),
    next_step_on  date,
    rating        smallint check (rating between 1 and 5),
    link_code     varchar(32),
    status        varchar(20)   not null,
    status_on     date          not null,
    created_at    timestamp with time zone not null,
    updated_at    timestamp with time zone not null
);

create table job_application_event (
    id             bigint generated always as identity primary key,
    application_id bigint      not null references job_application (id) on delete cascade,
    status         varchar(20) not null,
    happened_on    date        not null,
    note           varchar(500),
    created_at     timestamp with time zone not null
);
create index job_application_event_application on job_application_event (application_id, happened_on, id);

-- reminded_day and reminded_hour: the push a day before and an hour before have been sent.
create table job_interview (
    id             bigint generated always as identity primary key,
    application_id bigint      not null references job_application (id) on delete cascade,
    starts_at      timestamp with time zone not null,
    kind           varchar(100),
    place          varchar(500),
    notes          text,
    reminded_day   boolean     not null default false,
    reminded_hour  boolean     not null default false,
    created_at     timestamp with time zone not null
);
create index job_interview_application on job_interview (application_id, starts_at);
