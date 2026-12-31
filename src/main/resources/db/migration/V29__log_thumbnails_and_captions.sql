-- The folded log entry shows at most four chosen thumbnails, and every image has its own text when it is unfolded.
-- The same rules are checked in domain/motorcycle, which gives the readable errors.
alter table motorcycle_log_image
    add column thumbnail  boolean      not null default false,
    add column caption    varchar(500) not null default '',
    add column caption_en varchar(500) not null default '';

-- The entries that already exist get their first four images as thumbnails.
update motorcycle_log_image l set thumbnail = true
from (select entry_id, image_id, row_number() over (partition by entry_id order by sort_order, image_id) as position
      from motorcycle_log_image) numbered
where numbered.entry_id = l.entry_id and numbered.image_id = l.image_id and numbered.position <= 4;
