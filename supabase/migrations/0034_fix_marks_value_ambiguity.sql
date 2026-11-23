-- 0034_fix_marks_value_ambiguity.sql
--
-- validate_editor_marks (0032) declares a plpgsql variable named `value`
-- while also selecting the `value` output column of jsonb_array_elements:
--   for mark in select value from jsonb_array_elements(node->'marks') loop
-- Depending on server settings this raises
-- "column reference value is ambiguous" and every marked node fails
-- validation. Rename the variable to `attr_value` and qualify the column.
-- No rule changes; identical contract to 0032.

create or replace function public.validate_editor_marks(marks jsonb)
returns void
language plpgsql
immutable
set search_path = public
as $$
declare
  mark jsonb;
  mark_type text;
  attr_value text;
begin
  if marks is null then
    return;
  end if;

  if jsonb_typeof(marks) <> 'array' then
    raise exception 'Editor marks must be an array.';
  end if;

  for mark in select elem.value from jsonb_array_elements(marks) as elem loop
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
      attr_value := mark->'attrs'->>'fontFamily';
      if attr_value is null or attr_value not in ('Arial', 'Georgia', 'Times New Roman', 'Verdana') then
        raise exception 'Unsupported font family.';
      end if;
    elsif mark_type = 'fontSize' then
      attr_value := mark->'attrs'->>'fontSize';
      if attr_value is null or attr_value not in ('12px', '14px', '16px', '18px', '24px', '32px') then
        raise exception 'Unsupported font size.';
      end if;
    elsif mark_type = 'link' then
      attr_value := mark->'attrs'->>'href';
      if attr_value is null
        or length(attr_value) < 1
        or length(attr_value) > 2000
        or attr_value like '% %'
        or (attr_value not like 'http://%' and attr_value not like 'https://%' and attr_value not like '/%')
        or lower(attr_value) like 'javascript:%' then
        raise exception 'Unsupported link href.';
      end if;
    end if;
  end loop;
end;
$$;
