-- Invite-only, enforced in the database as well as in the Auth settings.
-- An account may exist only if an admin made it: invitations set invited_at and
-- admin-created accounts set email_confirmed_at in the same transaction. Public
-- sign-up sets neither, so it fails when it commits.
CREATE OR REPLACE FUNCTION public.reject_public_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = NEW.id AND invited_at IS NULL AND email_confirmed_at IS NULL
  ) THEN
    RAISE EXCEPTION 'InterPuente is invite-only';
  END IF;
  RETURN NULL;
END;
$$;--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.reject_public_signup() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
DROP TRIGGER IF EXISTS reject_public_signup ON auth.users;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER reject_public_signup
  AFTER INSERT ON auth.users
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION public.reject_public_signup();
