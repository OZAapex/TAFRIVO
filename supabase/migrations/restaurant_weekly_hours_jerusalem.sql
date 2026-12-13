
-- Weekly hours are per restaurant, Sunday first (index 0), local timezone Asia/Jerusalem.
-- If unspecified (NULL), legacy menus remain orderable until owner sets a schedule.
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS opening_hours jsonb DEFAULT NULL;

CREATE OR REPLACE FUNCTION public.tafrivo_hours_valid(p_hours jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
 SELECT p_hours IS NULL OR (
   jsonb_typeof(p_hours)='array'
   AND jsonb_array_length(p_hours)=7
   AND NOT EXISTS(
     SELECT 1 FROM jsonb_array_elements(p_hours) AS v(day)
     WHERE jsonb_typeof(v.day) IS DISTINCT FROM 'object'
       OR coalesce(v.day->>'closed','') NOT IN ('true','false')
       OR (
         v.day->>'closed'='false'
         AND (
           coalesce(v.day->>'open','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
           OR coalesce(v.day->>'close','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
           OR v.day->>'open'=v.day->>'close'
         )
       )
   )
 );
$$;
REVOKE ALL ON FUNCTION public.tafrivo_hours_valid(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tafrivo_hours_valid(jsonb) TO authenticated;

ALTER TABLE public.restaurants
 ADD CONSTRAINT restaurants_opening_hours_valid
 CHECK (public.tafrivo_hours_valid(opening_hours));

-- LAS VEGAS: Mon-Sat 10:00 to 00:30 the following day. Sunday has no new shift.
UPDATE public.restaurants
SET opening_hours = '[
 {"closed":true},
 {"closed":false,"open":"10:00","close":"00:30"},
 {"closed":false,"open":"10:00","close":"00:30"},
 {"closed":false,"open":"10:00","close":"00:30"},
 {"closed":false,"open":"10:00","close":"00:30"},
 {"closed":false,"open":"10:00","close":"00:30"},
 {"closed":false,"open":"10:00","close":"00:30"}
]'::jsonb,
updated_at=now()
WHERE slug='las-vegas';
