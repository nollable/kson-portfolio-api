-- One row that holds the total number of visits. The check keeps it to exactly one row.
create table visitor_counter (
    id    smallint primary key check (id = 1),
    total bigint   not null default 0
);

insert into visitor_counter (id, total) values (1, 0);
