-- InterPuente: private storage buckets for practice recordings and note images.
--
-- Every object lives under a folder named after its owner's user id:
--   recordings/<user id>/<attempt>.webm   (drill recordings)
--   notes/<user id>/<file>.jpg            (photos of paper notes, rendered pads)
-- Learners can only read, add and delete files in their own folder.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('recordings', 'recordings', false, 10485760,
    ARRAY['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/aac']),
  ('notes', 'notes', false, 10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;--> statement-breakpoint

CREATE POLICY interpuente_own_files_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id IN ('recordings', 'notes')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );--> statement-breakpoint

CREATE POLICY interpuente_own_files_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('recordings', 'notes')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );--> statement-breakpoint

CREATE POLICY interpuente_own_files_delete ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('recordings', 'notes')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );
