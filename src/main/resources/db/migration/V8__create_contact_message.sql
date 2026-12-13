-- Messages from the contact form. No IP is stored: it is only used in memory for the rate limit.
-- read_at is null until the message has been opened in the admin inbox.
create table contact_message (
    id          bigserial      primary key,
    name        varchar(100)   not null,
    email       varchar(254)   not null,
    subject     varchar(150)   not null,
    message     varchar(5000)  not null,
    company     varchar(100),
    received_at timestamptz    not null,
    read_at     timestamptz
);

create index contact_message_received_at on contact_message (received_at desc);
