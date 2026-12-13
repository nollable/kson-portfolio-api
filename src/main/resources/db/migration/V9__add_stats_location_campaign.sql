-- Where a visitor is (from Cloudflare's location headers, never looked up from the IP here) and which
-- tracked link they came in on (kson.nu/?r=volvo). campaign is set on visits only, like referrer.
alter table stats_event add column country  varchar(2);
alter table stats_event add column region   varchar(64);
alter table stats_event add column city     varchar(64);
alter table stats_event add column campaign varchar(32);

-- The recent visits list groups on visitor and day, newest first.
create index stats_event_visitor_day on stats_event (visitor_hash, day);
create index stats_event_campaign on stats_event (campaign) where campaign is not null;
