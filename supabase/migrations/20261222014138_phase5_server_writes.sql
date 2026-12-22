-- Phase 5: progress, scores and AI spend are written only by the app server.
--
-- The server runs queries through withUser(), which connects as the database
-- owner and switches to the `authenticated` role, so RLS still applies.
-- Requests through Supabase's REST API (PostgREST) always connect as
-- `authenticator`. is_server() tells the two apart, so a learner holding their
-- own access token can still read these rows but cannot forge scores, XP,
-- level unlocks, flashcard reviews or a lower AI spend.

CREATE OR REPLACE FUNCTION public.is_server()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT session_user <> 'authenticator';
$$;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.is_server() TO authenticated, service_role;--> statement-breakpoint

-- attempts, exam_attempts, level_progress, card_states, card_reviews:
-- learners read their own rows; only the server writes them.
DROP POLICY attempts_own ON public.attempts;--> statement-breakpoint
CREATE POLICY attempts_select ON public.attempts FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY attempts_server_insert ON public.attempts FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint
CREATE POLICY attempts_server_update ON public.attempts FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint
CREATE POLICY attempts_server_delete ON public.attempts FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint

DROP POLICY exam_attempts_own ON public.exam_attempts;--> statement-breakpoint
CREATE POLICY exam_attempts_select ON public.exam_attempts FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY exam_attempts_server_insert ON public.exam_attempts FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint
CREATE POLICY exam_attempts_server_update ON public.exam_attempts FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint
CREATE POLICY exam_attempts_server_delete ON public.exam_attempts FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint

DROP POLICY level_progress_own ON public.level_progress;--> statement-breakpoint
CREATE POLICY level_progress_select ON public.level_progress FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY level_progress_server_insert ON public.level_progress FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint
CREATE POLICY level_progress_server_update ON public.level_progress FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint

DROP POLICY card_states_own ON public.card_states;--> statement-breakpoint
CREATE POLICY card_states_select ON public.card_states FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY card_states_server_insert ON public.card_states FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint
CREATE POLICY card_states_server_update ON public.card_states FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint
CREATE POLICY card_states_server_delete ON public.card_states FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint

DROP POLICY card_reviews_own ON public.card_reviews;--> statement-breakpoint
CREATE POLICY card_reviews_select ON public.card_reviews FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY card_reviews_server_insert ON public.card_reviews FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint

DROP POLICY ai_usage_insert ON public.ai_usage;--> statement-breakpoint
CREATE POLICY ai_usage_server_insert ON public.ai_usage FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_server()));--> statement-breakpoint

-- profiles: a learner may edit their name, language and time zone, but their
-- level only moves through checkpoints on the server (or an admin).
CREATE OR REPLACE FUNCTION public.guard_profile_level()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.current_level IS DISTINCT FROM OLD.current_level
     AND (SELECT auth.uid()) IS NOT NULL
     AND NOT public.is_server()
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Levels are unlocked by passing checkpoints';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER profiles_guard_level
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_level();--> statement-breakpoint

-- feedback: anyone signed in can send it (as themselves); they see their own;
-- admins see and resolve everyone's.
CREATE POLICY feedback_select ON public.feedback FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY feedback_insert ON public.feedback FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY feedback_admin_update ON public.feedback FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY feedback_admin_delete ON public.feedback FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));
