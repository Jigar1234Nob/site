-- Split the old combined "Music & Media" category so music (a personal hobby)
-- and video/streaming channels are presented separately in the public gallery.
-- Safe to re-run: the updates are idempotent.
begin;

-- Music stays a side hobby.
update public.projects
set category = 'Music'
where category = 'Music & Media'
  and (metadata ->> 'visual_class' = 'music-visual' or slug ilike '%music%');

-- Everything left in the combined category is video / streaming.
update public.projects
set category = 'Video & Streaming',
    metadata = jsonb_set(coalesce(metadata, '{}'::jsonb), '{visual_class}', '"video-visual"'::jsonb, true)
where category = 'Music & Media';

-- Make sure the known media project is labelled clearly even if it was already moved.
update public.projects
set category = 'Video & Streaming',
    summary = 'Recordings and live streams covering project builds, devlogs, gameplay and behind-the-scenes looks at what I am working on.',
    description = 'YouTube and Twitch channels for recorded videos and live streams, separate from the music side hobby.',
    metadata = jsonb_set(
      jsonb_set(coalesce(metadata, '{}'::jsonb), '{visual_class}', '"video-visual"'::jsonb, true),
      '{tags}', '["YouTube", "Twitch", "Streaming"]'::jsonb, true
    )
where slug = 'versatile-foundation-media';

-- JPN is archived and should not appear on the home page, while staying in the gallery.
update public.projects
set metadata = jsonb_set(coalesce(metadata, '{}'::jsonb), '{hide_from_home}', 'true'::jsonb, true)
where slug = 'jpn';

commit;
