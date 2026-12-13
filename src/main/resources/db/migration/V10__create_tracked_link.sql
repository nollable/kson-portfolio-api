-- One row per tracked link (kson.nu/?r=volvo). Created from the admin page, or by itself the first time
-- someone opens a code that has no row yet. company, role and sent_on are the owner's own notes.
-- notified_on is the last day a notice was sent for the link, so there is at most one notice per day.
create table tracked_link (
    code        varchar(32) primary key,
    company     varchar(100),
    role        varchar(100),
    sent_on     date,
    created_at  timestamp with time zone not null,
    notified_on date
);

-- The codes visitors already came in on before this table existed.
insert into tracked_link (code, created_at, notified_on)
select campaign, min(created_at), max(day) from stats_event where campaign is not null group by campaign;
