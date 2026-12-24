-- English versions of the public texts. Empty means the site shows the Swedish text.
alter table project add column summary_en varchar(300) not null default '';
alter table project add column description_en text not null default '';
