-- The id of a machine is made from its name, so a new machine can get the id of one that was removed. The uid is never
-- used again, so a cached reading of the removed one cannot be taken for the new one's. It is only for the backend.
alter table machine add column uid bigint generated always as identity unique;
