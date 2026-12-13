-- Tracked links and recent visits were tied to the IP alone, so two people behind the same IP (at home,
-- at an office) were one visitor, and an opened link was put on the IP's first visit of the day.
--
-- session_id: a random id the browser makes once per tab and sends with every event. Null on old rows
-- and when the browser has no sessionStorage; then the IP alone tells visitors apart, as before.
alter table stats_event add column session_id varchar(36);

-- A VISIT is still counted once per IP and day: that is what the visitor counter and the visit totals
-- mean. Everything else is stored once per tab session, so one person's clicks never hide another's.
alter table stats_event drop constraint stats_event_once_per_day;
create unique index stats_event_visit_once_per_day on stats_event (type, target, visitor_hash, day)
    where type = 'VISIT';
create unique index stats_event_once_per_session on stats_event (type, target, visitor_hash, day, coalesce(session_id, ''))
    where type <> 'VISIT';

-- LINK_OPEN: every time a tracked link is opened (kson.nu/?r=volvo), with its own time. The code is in
-- campaign, the target is link:<code>. The codes on old visits are moved to such rows.
insert into stats_event (type, target, visitor_hash, os, browser, device, day, created_at, referrer,
                         campaign, country, region, city)
select 'LINK_OPEN', 'link:' || campaign, visitor_hash, os, browser, device, day, created_at, referrer,
       campaign, country, region, city
from stats_event where type = 'VISIT' and campaign is not null;
update stats_event set campaign = null where type = 'VISIT' and campaign is not null;

drop index stats_event_campaign;
create index stats_event_link_open on stats_event (campaign, day) where type = 'LINK_OPEN';
create index stats_event_session on stats_event (session_id) where session_id is not null;
