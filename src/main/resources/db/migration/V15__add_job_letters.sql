-- The letter sent with an application, and the general letters it is written from, one per language.
alter table job_application add column letter text;

create table job_letter_template (
    language   varchar(2) primary key,
    text       text not null,
    updated_at timestamp with time zone not null
);
