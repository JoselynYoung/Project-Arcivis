-- 0032_editor_marks_strike_code_link.sql
--
-- The composer toolbar offers strikethrough, inline code, and links, but
-- validate_editor_marks only accepts bold/italic/underline/fontFamily/fontSize,
-- so content using the new buttons would fail validation on submit.
-- Accept `strike` and `code` as simple marks and `link` with exactly one
-- `href` attribute (http/https or site-relative, no javascript:).

create or replace function public.validate_editor_marks(marks jsonb)
returns void
language plpgsql
immutable
set search_path = public
as $$
declare
  mark jsonb;
  mark_type text;
  value text;
begin
  if marks is null then
    return;
  end if;

  if jsonb_typeof(marks) <> 'array' then
    raise exception 'Editor marks must be an array.';
  end if;

  for mark in select value from jsonb_array_elements(marks) loop
    if jsonb_typeof(mark) <> 'object' or jsonb_typeof(mark->'type') <> 'string' then
      raise exception 'Editor mark must be an object with a type.';
    end if;

    mark_type := mark->>'type';

    if mark_type not in ('bold', 'italic', 'underline', 'strike', 'code', 'fontFamily', 'fontSize', 'link') then
      raise exception 'Unsupported editor mark: %.', mark_type;
    end if;

    if mark_type in ('bold', 'italic', 'underline', 'strike', 'code')
      and (select count(*) from jsonb_object_keys(mark)) <> 1 then
      raise exception 'Simple editor marks cannot contain attributes.';
    end if;

    if mark_type in ('fontFamily', 'fontSize')
      and (
        (select count(*) from jsonb_object_keys(mark)) <> 2
        or jsonb_typeof(mark->'attrs') <> 'object'
        or (select count(*) from jsonb_object_keys(mark->'attrs')) <> 1
        or (select count(*) from jsonb_object_keys(mark->'attrs') key where key <> mark_type) <> 0
      ) then
      raise exception 'Font marks require exactly one attrs value.';
    end if;

    if mark_type = 'link'
      and (
        (select count(*) from jsonb_object_keys(mark)) <> 2
        or jsonb_typeof(mark->'attrs') <> 'object'
        or (select count(*) from jsonb_object_keys(mark->'attrs')) <> 1
        or (select count(*) from jsonb_object_keys(mark->'attrs') key where key <> 'href') <> 0
      ) then
      raise exception 'Link marks require exactly an href attribute.';
    end if;

    if mark_type = 'fontFamily' then
      value := mark->'attrs'->>'fontFamily';
      if value is null or value not in ('Arial', 'Georgia', 'Times New Roman', 'Verdana') then
        raise exception 'Unsupported font family.';
      end if;
    elsif mark_type = 'fontSize' then
      value := mark->'attrs'->>'fontSize';
      if value is null or value not in ('12px', '14px', '16px', '18px', '24px', '32px') then
        raise exception 'Unsupported font size.';
      end if;
    elsif mark_type = 'link' then
      value := mark->'attrs'->>'href';
      if value is null
        or length(value) < 1
        or length(value) > 2000
        or value like '% %'
        or (value not like 'http://%' and value not like 'https://%' and value not like '/%')
        or lower(value) like 'javascript:%' then
        raise exception 'Unsupported link href.';
      end if;
    end if;
  end loop;
end;
$$;
