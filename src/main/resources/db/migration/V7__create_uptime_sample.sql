-- Whether each homelab machine answered, sampled every five minutes. Old rows are deleted after
-- homelab.uptime.retention (90 days), so the table stays small: two machines give about 52 000 rows.
create table uptime_sample (
    id         bigserial    primary key,
    node_id    varchar(64)  not null,
    sampled_at timestamptz  not null,
    online     boolean      not null
);

create index uptime_sample_sampled_at on uptime_sample (sampled_at);
