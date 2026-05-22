
-- has_role must remain callable by anon/authenticated because it is used inside RLS policies.
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated;
