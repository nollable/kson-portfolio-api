-- A published version can be given a name, to find it again. It can also be edited and deleted now,
-- except the newest one, which is what visitors see.
alter table site_version add column name varchar(60);
