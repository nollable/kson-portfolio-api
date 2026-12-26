-- The name of the version that was restored to the draft. The version published from the draft gets it.
alter table site_draft add column name varchar(60);
