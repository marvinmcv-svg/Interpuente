-- InterPuente: helper functions, triggers and row-level security policies.
--
-- Rules (master prompt, section 3):
--   * Learners read and write only their own rows.
--   * Shared content (terms, decks with null owner, scenarios, exam items) is
--     readable by every signed-in user and writable only by admins.
--   * Learners only see shared content that is published; admins see drafts too.

-- ---------------------------------------------------------------------------
-- Helper: is the current user an admin?
-- SECURITY DEFINER so it can read profiles without tripping profiles' own RLS.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid()) AND role = 'admin'
  );
$$;--> statement-breakpoint

REVOKE ALL ON FUNCTION public.is_admin() FROM public;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- New auth user -> profile row (role learner by default).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, ui_language)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)),
    CASE WHEN NEW.raw_user_meta_data ->> 'ui_language' = 'es'
      THEN 'es'::public.ui_language ELSE 'en'::public.ui_language END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;--> statement-breakpoint

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;--> statement-breakpoint
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Guard: only admins may change a profile's role. (Service role bypasses RLS
-- and has no auth.uid(); it is allowed, e.g. for the bootstrap script.)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND (SELECT auth.uid()) IS NOT NULL
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can change roles';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint

CREATE TRIGGER profiles_guard_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role();--> statement-breakpoint

-- updated_at on terms
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;--> statement-breakpoint

CREATE TRIGGER terms_touch_updated_at
  BEFORE UPDATE ON public.terms
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR (SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()) OR (SELECT public.is_admin()))
  WITH CHECK (id = (SELECT auth.uid()) OR (SELECT public.is_admin()));--> statement-breakpoint
-- Inserts come from the auth trigger; deletes cascade from auth.users.

-- ---------------------------------------------------------------------------
-- Shared content: terms, scenarios, exam_items
-- ---------------------------------------------------------------------------
CREATE POLICY terms_select ON public.terms FOR SELECT TO authenticated
  USING (status = 'published' OR (SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY terms_admin_insert ON public.terms FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY terms_admin_update ON public.terms FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY terms_admin_delete ON public.terms FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));--> statement-breakpoint

CREATE POLICY scenarios_select ON public.scenarios FOR SELECT TO authenticated
  USING (status = 'published' OR (SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY scenarios_admin_insert ON public.scenarios FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY scenarios_admin_update ON public.scenarios FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY scenarios_admin_delete ON public.scenarios FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));--> statement-breakpoint

CREATE POLICY exam_items_select ON public.exam_items FOR SELECT TO authenticated
  USING (status = 'published' OR (SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY exam_items_admin_insert ON public.exam_items FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY exam_items_admin_update ON public.exam_items FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY exam_items_admin_delete ON public.exam_items FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- decks: shared (owner_id null) readable by all, writable by admins;
-- personal decks readable and writable by their owner only.
-- ---------------------------------------------------------------------------
CREATE POLICY decks_select ON public.decks FOR SELECT TO authenticated
  USING (owner_id IS NULL OR owner_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY decks_insert ON public.decks FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    OR (owner_id IS NULL AND (SELECT public.is_admin()))
  );--> statement-breakpoint
CREATE POLICY decks_update ON public.decks FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR (owner_id IS NULL AND (SELECT public.is_admin())))
  WITH CHECK (owner_id = (SELECT auth.uid()) OR (owner_id IS NULL AND (SELECT public.is_admin())));--> statement-breakpoint
CREATE POLICY decks_delete ON public.decks FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR (owner_id IS NULL AND (SELECT public.is_admin())));--> statement-breakpoint

CREATE POLICY deck_terms_select ON public.deck_terms FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.decks d
    WHERE d.id = deck_id AND (d.owner_id IS NULL OR d.owner_id = (SELECT auth.uid()))
  ));--> statement-breakpoint
CREATE POLICY deck_terms_insert ON public.deck_terms FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.decks d
    WHERE d.id = deck_id
      AND (d.owner_id = (SELECT auth.uid()) OR (d.owner_id IS NULL AND (SELECT public.is_admin())))
  ));--> statement-breakpoint
CREATE POLICY deck_terms_delete ON public.deck_terms FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.decks d
    WHERE d.id = deck_id
      AND (d.owner_id = (SELECT auth.uid()) OR (d.owner_id IS NULL AND (SELECT public.is_admin())))
  ));--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Per-user tables: owner has full access to their own rows.
-- ---------------------------------------------------------------------------
CREATE POLICY card_states_own ON public.card_states FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY card_reviews_own ON public.card_reviews FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY attempts_own ON public.attempts FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY note_pads_own ON public.note_pads FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY symbols_own ON public.symbols FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY exam_attempts_own ON public.exam_attempts FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY live_sessions_own ON public.live_sessions FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));--> statement-breakpoint
CREATE POLICY level_progress_own ON public.level_progress FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));--> statement-breakpoint

-- ai_usage: users may read and append their own spend, never edit or delete it.
-- Admins can read everyone's spend (admin dashboard).
CREATE POLICY ai_usage_select ON public.ai_usage FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));--> statement-breakpoint
CREATE POLICY ai_usage_insert ON public.ai_usage FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
