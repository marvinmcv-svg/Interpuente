-- Phase 4: the registration checklist is private to each learner.
CREATE POLICY exam_checklist_own ON public.exam_checklist FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
