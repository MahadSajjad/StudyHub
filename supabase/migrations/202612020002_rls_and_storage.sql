-- StudyHub Row Level Security Policies & Storage Buckets
-- Enforces strict multi-institution tenant isolation, active account/institution validation, and role authorization.

-- =====================================================================
-- Security Definer Helper Functions (avoid recursive RLS lookups)
-- =====================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_institution_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT institution_id FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_active_member()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    LEFT JOIN public.institutions i ON i.id = p.institution_id
    WHERE p.id = auth.uid()
      AND p.status = 'active'
      AND (
        p.role = 'platform_owner'
        OR i.status = 'active'
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_platform_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'platform_owner'
      AND p.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_institution_admin(inst_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_active_member()
    AND public.current_user_role() = 'institution_admin'
    AND public.current_user_institution_id() = inst_id;
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_for_class_subject(cls_id uuid, subj_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_active_member()
    AND public.current_user_role() = 'teacher'
    AND EXISTS (
      SELECT 1
      FROM public.teacher_assignments ta
      WHERE ta.teacher_id = auth.uid()
        AND ta.class_id = cls_id
        AND ta.subject_id = subj_id
    );
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_for_class(cls_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_active_member()
    AND public.current_user_role() = 'teacher'
    AND EXISTS (
      SELECT 1
      FROM public.teacher_assignments ta
      WHERE ta.teacher_id = auth.uid()
        AND ta.class_id = cls_id
    );
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_in_department(dept_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_active_member()
    AND public.current_user_role() = 'teacher'
    AND (
      EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.department_id = dept_id)
      OR EXISTS (
        SELECT 1
        FROM public.teacher_assignments ta
        JOIN public.classes c ON c.id = ta.class_id
        WHERE ta.teacher_id = auth.uid() AND c.department_id = dept_id
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.is_student_enrolled_in_class(cls_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_active_member()
    AND public.current_user_role() = 'student'
    AND EXISTS (
      SELECT 1
      FROM public.student_enrollments se
      WHERE se.student_id = auth.uid()
        AND se.class_id = cls_id
        AND se.status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_student_in_department(dept_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_active_member()
    AND public.current_user_role() = 'student'
    AND (
      EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.department_id = dept_id)
      OR EXISTS (
        SELECT 1
        FROM public.student_enrollments se
        JOIN public.classes c ON c.id = se.class_id
        WHERE se.student_id = auth.uid()
          AND se.status = 'active'
          AND c.department_id = dept_id
      )
    );
$$;

-- Guard submission review columns against student tampering
CREATE OR REPLACE FUNCTION public.guard_submission_fields()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  caller_role text;
  jwt_role text;
BEGIN
  jwt_role := current_setting('request.jwt.claim.role', true);
  IF jwt_role = 'service_role' OR auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();

  IF TG_OP = 'INSERT' AND caller_role = 'student' THEN
    NEW.status := 'submitted';
    NEW.marks := NULL;
    NEW.feedback := NULL;
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
  ELSIF TG_OP = 'UPDATE' AND caller_role = 'student' THEN
    IF OLD.status = 'reviewed' THEN
      RAISE EXCEPTION 'Reviewed submissions cannot be modified by the student';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status
      OR NEW.marks IS DISTINCT FROM OLD.marks
      OR NEW.feedback IS DISTINCT FROM OLD.feedback
      OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
      OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at THEN
      RAISE EXCEPTION 'Only teachers may modify review fields';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_submission_fields
  BEFORE INSERT OR UPDATE ON public.assignment_submissions
  FOR EACH ROW EXECUTE FUNCTION public.guard_submission_fields();

-- =====================================================================
-- Enable RLS on All Tables
-- =====================================================================

ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pending_institution_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_outlines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_resources ENABLE ROW LEVEL SECURITY;

-- pending_institution_registrations intentionally has NO client policies (service_role only)

-- =====================================================================
-- RLS Policies
-- =====================================================================

-- 1. Institutions
CREATE POLICY "institutions_select" ON public.institutions
  FOR SELECT USING (
    public.is_platform_owner()
    OR (public.is_active_member() AND id = public.current_user_institution_id())
  );

CREATE POLICY "institutions_update_admin_or_owner" ON public.institutions
  FOR UPDATE USING (
    public.is_platform_owner()
    OR public.is_institution_admin(id)
  )
  WITH CHECK (
    public.is_platform_owner()
    OR public.is_institution_admin(id)
  );

-- 2. Profiles
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR public.is_platform_owner()
    OR (public.is_active_member() AND institution_id = public.current_user_institution_id())
  );

CREATE POLICY "profiles_update_self_or_admin" ON public.profiles
  FOR UPDATE USING (
    (public.is_active_member() AND id = auth.uid())
    OR public.is_institution_admin(institution_id)
  )
  WITH CHECK (
    (public.is_active_member() AND id = auth.uid())
    OR public.is_institution_admin(institution_id)
  );

-- 3. Departments, Programs, Classes, Subjects
CREATE POLICY "departments_select" ON public.departments
  FOR SELECT USING (public.is_active_member() AND institution_id = public.current_user_institution_id());
CREATE POLICY "departments_manage_admin" ON public.departments
  FOR ALL USING (public.is_institution_admin(institution_id))
  WITH CHECK (public.is_institution_admin(institution_id));

CREATE POLICY "programs_select" ON public.programs
  FOR SELECT USING (public.is_active_member() AND institution_id = public.current_user_institution_id());
CREATE POLICY "programs_manage_admin" ON public.programs
  FOR ALL USING (public.is_institution_admin(institution_id))
  WITH CHECK (public.is_institution_admin(institution_id));

CREATE POLICY "classes_select" ON public.classes
  FOR SELECT USING (public.is_active_member() AND institution_id = public.current_user_institution_id());
CREATE POLICY "classes_manage_admin" ON public.classes
  FOR ALL USING (public.is_institution_admin(institution_id))
  WITH CHECK (public.is_institution_admin(institution_id));

CREATE POLICY "subjects_select" ON public.subjects
  FOR SELECT USING (public.is_active_member() AND institution_id = public.current_user_institution_id());
CREATE POLICY "subjects_manage_admin" ON public.subjects
  FOR ALL USING (public.is_institution_admin(institution_id))
  WITH CHECK (public.is_institution_admin(institution_id));

-- 4. Teacher Assignments & Student Enrollments
CREATE POLICY "teacher_assignments_select" ON public.teacher_assignments
  FOR SELECT USING (public.is_active_member() AND institution_id = public.current_user_institution_id());
CREATE POLICY "teacher_assignments_manage_admin" ON public.teacher_assignments
  FOR ALL USING (public.is_institution_admin(institution_id))
  WITH CHECK (public.is_institution_admin(institution_id));

CREATE POLICY "student_enrollments_select" ON public.student_enrollments
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      public.current_user_role() IN ('institution_admin', 'teacher')
      OR student_id = auth.uid()
    )
  );
CREATE POLICY "student_enrollments_manage_admin" ON public.student_enrollments
  FOR ALL USING (public.is_institution_admin(institution_id))
  WITH CHECK (public.is_institution_admin(institution_id));

-- 5. Course Outlines
CREATE POLICY "course_outlines_select" ON public.course_outlines
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      public.current_user_role() = 'institution_admin'
      OR public.is_teacher_for_class_subject(class_id, subject_id)
      OR public.is_student_enrolled_in_class(class_id)
    )
  );

CREATE POLICY "course_outlines_insert" ON public.course_outlines
  FOR INSERT WITH CHECK (
    institution_id = public.current_user_institution_id()
    AND (
      public.is_institution_admin(institution_id)
      OR (teacher_id = auth.uid() AND public.is_teacher_for_class_subject(class_id, subject_id))
    )
  );

CREATE POLICY "course_outlines_update" ON public.course_outlines
  FOR UPDATE USING (
    public.is_institution_admin(institution_id)
    OR (teacher_id = auth.uid() AND public.is_teacher_for_class_subject(class_id, subject_id))
  )
  WITH CHECK (
    public.is_institution_admin(institution_id)
    OR (teacher_id = auth.uid() AND public.is_teacher_for_class_subject(class_id, subject_id))
  );

CREATE POLICY "course_outlines_delete" ON public.course_outlines
  FOR DELETE USING (
    public.is_institution_admin(institution_id)
    OR (teacher_id = auth.uid() AND public.is_teacher_for_class_subject(class_id, subject_id))
  );

-- 6. Study Materials
CREATE POLICY "study_materials_select" ON public.study_materials
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      public.current_user_role() = 'institution_admin'
      OR (public.current_user_role() = 'teacher' AND teacher_id = auth.uid())
      OR (public.is_teacher_for_class_subject(class_id, subject_id))
      OR (is_published = true AND public.is_student_enrolled_in_class(class_id))
    )
  );

CREATE POLICY "study_materials_insert" ON public.study_materials
  FOR INSERT WITH CHECK (
    institution_id = public.current_user_institution_id()
    AND (
      public.is_institution_admin(institution_id)
      OR (teacher_id = auth.uid() AND public.is_teacher_for_class_subject(class_id, subject_id))
    )
  );

CREATE POLICY "study_materials_update" ON public.study_materials
  FOR UPDATE USING (
    public.is_institution_admin(institution_id)
    OR (teacher_id = auth.uid() AND public.is_teacher_for_class_subject(class_id, subject_id))
  )
  WITH CHECK (
    public.is_institution_admin(institution_id)
    OR (teacher_id = auth.uid() AND public.is_teacher_for_class_subject(class_id, subject_id))
  );

CREATE POLICY "study_materials_delete" ON public.study_materials
  FOR DELETE USING (
    public.is_institution_admin(institution_id)
    OR (teacher_id = auth.uid() AND public.is_teacher_for_class_subject(class_id, subject_id))
  );

-- 7. Assignments
CREATE POLICY "assignments_select" ON public.assignments
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      public.current_user_role() = 'institution_admin'
      OR public.is_teacher_for_class_subject(class_id, subject_id)
      OR public.is_student_enrolled_in_class(class_id)
    )
  );

CREATE POLICY "assignments_manage" ON public.assignments
  FOR ALL USING (
    public.is_institution_admin(institution_id)
    OR (teacher_id = auth.uid() AND public.is_teacher_for_class_subject(class_id, subject_id))
  )
  WITH CHECK (
    institution_id = public.current_user_institution_id()
    AND (
      public.is_institution_admin(institution_id)
      OR (teacher_id = auth.uid() AND public.is_teacher_for_class_subject(class_id, subject_id))
    )
  );

-- 8. Assignment Submissions
CREATE POLICY "submissions_select" ON public.assignment_submissions
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      student_id = auth.uid()
      OR public.current_user_role() = 'institution_admin'
      OR EXISTS (
        SELECT 1
        FROM public.assignments a
        WHERE a.id = assignment_id
          AND public.is_teacher_for_class_subject(a.class_id, a.subject_id)
      )
    )
  );

CREATE POLICY "submissions_insert_student" ON public.assignment_submissions
  FOR INSERT WITH CHECK (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND student_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.assignments a
      WHERE a.id = assignment_id
        AND a.institution_id = institution_id
        AND public.is_student_enrolled_in_class(a.class_id)
    )
  );

CREATE POLICY "submissions_update_student_or_teacher" ON public.assignment_submissions
  FOR UPDATE USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      student_id = auth.uid()
      OR public.is_institution_admin(institution_id)
      OR EXISTS (
        SELECT 1
        FROM public.assignments a
        WHERE a.id = assignment_id
          AND public.is_teacher_for_class_subject(a.class_id, a.subject_id)
      )
    )
  )
  WITH CHECK (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
  );

-- 9. Announcements
CREATE POLICY "announcements_select" ON public.announcements
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      public.current_user_role() = 'institution_admin'
      OR author_id = auth.uid()
      OR target_scope = 'institution'
      OR (target_scope = 'department' AND (public.is_student_in_department(department_id) OR public.is_teacher_in_department(department_id)))
      OR (target_scope = 'class' AND (public.is_student_enrolled_in_class(class_id) OR public.is_teacher_for_class(class_id)))
    )
  );

CREATE POLICY "announcements_insert" ON public.announcements
  FOR INSERT WITH CHECK (
    institution_id = public.current_user_institution_id()
    AND (
      public.is_institution_admin(institution_id)
      OR (
        author_id = auth.uid()
        AND target_scope = 'class'
        AND public.is_teacher_for_class(class_id)
      )
    )
  );

CREATE POLICY "announcements_update_delete" ON public.announcements
  FOR UPDATE USING (
    public.is_institution_admin(institution_id)
    OR (author_id = auth.uid() AND target_scope = 'class' AND public.is_teacher_for_class(class_id))
  )
  WITH CHECK (
    public.is_institution_admin(institution_id)
    OR (author_id = auth.uid() AND target_scope = 'class' AND public.is_teacher_for_class(class_id))
  );

CREATE POLICY "announcements_delete" ON public.announcements
  FOR DELETE USING (
    public.is_institution_admin(institution_id)
    OR (author_id = auth.uid() AND target_scope = 'class' AND public.is_teacher_for_class(class_id))
  );

-- 10. Fee Notices
CREATE POLICY "fee_notices_select" ON public.fee_notices
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      public.current_user_role() = 'institution_admin'
      OR target_scope = 'institution'
      OR (target_scope = 'department' AND (public.is_student_in_department(department_id) OR public.is_teacher_in_department(department_id)))
      OR (target_scope = 'class' AND (public.is_student_enrolled_in_class(class_id) OR public.is_teacher_for_class(class_id)))
    )
  );

CREATE POLICY "fee_notices_manage_admin" ON public.fee_notices
  FOR ALL USING (public.is_institution_admin(institution_id))
  WITH CHECK (public.is_institution_admin(institution_id));

-- 11. Exam Schedules, Class Timetables, Events
CREATE POLICY "exam_schedules_select" ON public.exam_schedules
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      public.current_user_role() = 'institution_admin'
      OR public.is_teacher_for_class(class_id)
      OR public.is_student_enrolled_in_class(class_id)
    )
  );
CREATE POLICY "exam_schedules_manage_admin" ON public.exam_schedules
  FOR ALL USING (public.is_institution_admin(institution_id))
  WITH CHECK (public.is_institution_admin(institution_id));

CREATE POLICY "class_timetables_select" ON public.class_timetables
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      public.current_user_role() = 'institution_admin'
      OR teacher_id = auth.uid()
      OR public.is_student_enrolled_in_class(class_id)
    )
  );
CREATE POLICY "class_timetables_manage_admin" ON public.class_timetables
  FOR ALL USING (public.is_institution_admin(institution_id))
  WITH CHECK (public.is_institution_admin(institution_id));

CREATE POLICY "events_select" ON public.events
  FOR SELECT USING (public.is_active_member() AND institution_id = public.current_user_institution_id());
CREATE POLICY "events_manage_admin" ON public.events
  FOR ALL USING (public.is_institution_admin(institution_id))
  WITH CHECK (public.is_institution_admin(institution_id));

-- 12. Subject Questions & Replies
CREATE POLICY "subject_questions_select" ON public.subject_questions
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      public.current_user_role() = 'institution_admin'
      OR public.is_teacher_for_class_subject(class_id, subject_id)
      OR public.is_student_enrolled_in_class(class_id)
    )
  );

CREATE POLICY "subject_questions_insert_student" ON public.subject_questions
  FOR INSERT WITH CHECK (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND student_id = auth.uid()
    AND public.is_student_enrolled_in_class(class_id)
  );

CREATE POLICY "subject_questions_update" ON public.subject_questions
  FOR UPDATE USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      student_id = auth.uid()
      OR public.is_teacher_for_class_subject(class_id, subject_id)
      OR public.is_institution_admin(institution_id)
    )
  );

CREATE POLICY "question_replies_select" ON public.question_replies
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND EXISTS (
      SELECT 1 FROM public.subject_questions sq
      WHERE sq.id = question_id
        AND (
          public.current_user_role() = 'institution_admin'
          OR public.is_teacher_for_class_subject(sq.class_id, sq.subject_id)
          OR public.is_student_enrolled_in_class(sq.class_id)
        )
    )
  );

CREATE POLICY "question_replies_insert" ON public.question_replies
  FOR INSERT WITH CHECK (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.subject_questions sq
      WHERE sq.id = question_id
        AND (
          public.is_teacher_for_class_subject(sq.class_id, sq.subject_id)
          OR public.is_student_enrolled_in_class(sq.class_id)
          OR public.is_institution_admin(sq.institution_id)
        )
    )
  );

-- 13. Notifications & Reads
CREATE POLICY "notifications_select" ON public.notifications
  FOR SELECT USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      public.current_user_role() = 'institution_admin'
      OR target_scope = 'institution'
      OR (target_scope = 'department' AND (public.is_student_in_department(department_id) OR public.is_teacher_in_department(department_id)))
      OR (target_scope = 'class' AND (public.is_student_enrolled_in_class(class_id) OR public.is_teacher_for_class(class_id)))
      OR (target_scope = 'user' AND target_user_id = auth.uid())
    )
  );

CREATE POLICY "notifications_insert" ON public.notifications
  FOR INSERT WITH CHECK (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND (
      public.is_institution_admin(institution_id)
      OR (public.current_user_role() = 'teacher' AND created_by = auth.uid())
    )
  );

CREATE POLICY "notification_reads_manage_own" ON public.notification_reads
  FOR ALL USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND user_id = auth.uid()
  )
  WITH CHECK (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND user_id = auth.uid()
  );

-- 14. Saved Resources
CREATE POLICY "saved_resources_manage_own" ON public.saved_resources
  FOR ALL USING (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND user_id = auth.uid()
  )
  WITH CHECK (
    public.is_active_member()
    AND institution_id = public.current_user_institution_id()
    AND user_id = auth.uid()
  );

-- =====================================================================
-- Supabase Storage Buckets & Access Policies
-- =====================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'study-materials',
    'study-materials',
    false,
    26214400, -- 25 MB
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'image/png',
      'image/jpeg'
    ]
  ),
  (
    'course-outlines',
    'course-outlines',
    false,
    15728640, -- 15 MB
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  ),
  (
    'assignment-attachments',
    'assignment-attachments',
    false,
    20971520, -- 20 MB
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/zip',
      'text/plain',
      'image/png',
      'image/jpeg'
    ]
  ),
  (
    'student-submissions',
    'student-submissions',
    false,
    20971520, -- 20 MB
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/zip',
      'text/plain',
      'image/png',
      'image/jpeg'
    ]
  ),
  (
    'fee-attachments',
    'fee-attachments',
    false,
    10485760, -- 10 MB
    ARRAY['application/pdf', 'image/png', 'image/jpeg']
  ),
  (
    'institution-logos',
    'institution-logos',
    true,
    5242880, -- 5 MB
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
  ),
  (
    'event-images',
    'event-images',
    true,
    5242880, -- 5 MB
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  )
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies (object path prefix: <institution_id>/...)
CREATE POLICY "public_branding_read" ON storage.objects
  FOR SELECT USING (bucket_id IN ('institution-logos', 'event-images'));

CREATE POLICY "admin_manage_public_branding" ON storage.objects
  FOR ALL USING (
    bucket_id IN ('institution-logos', 'event-images')
    AND public.is_institution_admin(NULLIF((storage.foldername(name))[1], '')::uuid)
  )
  WITH CHECK (
    bucket_id IN ('institution-logos', 'event-images')
    AND public.is_institution_admin(NULLIF((storage.foldername(name))[1], '')::uuid)
  );

CREATE POLICY "tenant_private_buckets_read" ON storage.objects
  FOR SELECT USING (
    bucket_id IN ('study-materials', 'course-outlines', 'assignment-attachments', 'fee-attachments')
    AND public.is_active_member()
    AND (storage.foldername(name))[1] = public.current_user_institution_id()::text
  );

CREATE POLICY "staff_private_buckets_write" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('study-materials', 'course-outlines', 'assignment-attachments', 'fee-attachments')
    AND public.is_active_member()
    AND public.current_user_role() IN ('institution_admin', 'teacher')
    AND (storage.foldername(name))[1] = public.current_user_institution_id()::text
  );

CREATE POLICY "staff_private_buckets_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id IN ('study-materials', 'course-outlines', 'assignment-attachments', 'fee-attachments')
    AND public.is_active_member()
    AND public.current_user_role() IN ('institution_admin', 'teacher')
    AND (storage.foldername(name))[1] = public.current_user_institution_id()::text
  );

CREATE POLICY "student_submissions_storage_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'student-submissions'
    AND public.is_active_member()
    AND (storage.foldername(name))[1] = public.current_user_institution_id()::text
    AND (
      public.current_user_role() IN ('institution_admin', 'teacher')
      OR (storage.foldername(name))[3] = auth.uid()::text
    )
  );

CREATE POLICY "student_submissions_storage_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'student-submissions'
    AND public.is_active_member()
    AND public.current_user_role() = 'student'
    AND (storage.foldername(name))[1] = public.current_user_institution_id()::text
    AND (storage.foldername(name))[3] = auth.uid()::text
  );
