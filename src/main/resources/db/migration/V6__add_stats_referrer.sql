-- Where a visit came from, reduced to a host (linkedin.com). Null for direct visits and for clicks.
alter table stats_event add column referrer varchar(64);
