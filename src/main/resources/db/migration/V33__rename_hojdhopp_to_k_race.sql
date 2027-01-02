-- The game on the tv changed name from Hojdhopp to K-race, and its clicks move with it.
-- A visitor can already have a click under the new name in the same session, since the site can be updated
-- a moment before the backend. That is the same click counted twice, so the old row goes.
delete from stats_event o
where o.type = 'CLICK' and o.target = 'fun:garage-hojdhopp'
  and exists (select 1 from stats_event n
              where n.type = o.type and n.target = 'fun:garage-k-race' and n.visitor_hash = o.visitor_hash
                and n.day = o.day and n.session_id is not distinct from o.session_id);
update stats_event set target = 'fun:garage-k-race' where type = 'CLICK' and target = 'fun:garage-hojdhopp';
