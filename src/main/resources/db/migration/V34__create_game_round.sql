-- One row per started round of a game on the site. stats_event counts a target once per tab and day, so it can
-- say that someone opened a game but not how much it was played.
--
-- id is made by the browser: the row is stored when the round starts and updated when it ends, so a round that
-- was given up is kept too. Like stats_event there is no IP here, only the hash with the salt of the day.
create table game_round (
    id           uuid         primary key,
    game         varchar(16)  not null,
    track        varchar(80),
    bike         varchar(80),
    seconds      integer      not null,
    finished     boolean      not null,
    visitor_hash char(64)     not null,
    session_id   varchar(36),
    device       varchar(8)   not null,
    country      varchar(2),
    city         varchar(64),
    day          date         not null,
    started_at   timestamptz  not null
);

create index game_round_day on game_round (day);
create index game_round_visitor on game_round (visitor_hash, day);
