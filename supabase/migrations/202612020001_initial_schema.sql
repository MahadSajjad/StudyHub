-- StudyHub Initial Database Schema
-- Enforces multi-institution tenant isolation, referential integrity, and cross-tenant guards.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- 1. Institutions
CREATE TABLE public.institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  type text NOT NULL,
  official_email text NOT NULL UNIQUE,
  contact_person text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  address text,
  website text,
  description text,
  logo_url text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_institutions_updated_at
  BEFORE UPDATE ON public.institutions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Pending Institution Registrations (server/service-role only onboarding queue)
CREATE TABLE public.pending_institution_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  institution_name text NOT NULL,
  institution_type text NOT NULL,
  official_email text NOT NULL UNIQUE,
  contact_person text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- 3. Departments
CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (institution_id, code),
  UNIQUE (institution_id, name)
);

CREATE TRIGGER trg_departments_updated_at
  BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  institution_id uuid REFERENCES public.institutions(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('platform_owner', 'institution_admin', 'teacher', 'student')),
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  avatar_url text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  registration_number text,
  roll_number text,
  employee_id text,
  designation text,
  semester text,
  bio text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT profiles_role_institution_consistency CHECK (
    (role = 'platform_owner' AND institution_id IS NULL)
    OR (role <> 'platform_owner' AND institution_id IS NOT NULL)
  )
);

CREATE UNIQUE INDEX idx_profiles_inst_reg_no
  ON public.profiles (institution_id, registration_number)
  WHERE registration_number IS NOT NULL;

CREATE UNIQUE INDEX idx_profiles_inst_employee_id
  ON public.profiles (institution_id, employee_id)
  WHERE employee_id IS NOT NULL;

CREATE INDEX idx_profiles_institution_role ON public.profiles (institution_id, role);
CREATE INDEX idx_profiles_department ON public.profiles (department_id);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Programs
CREATE TABLE public.programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL,
  duration_semesters integer NOT NULL DEFAULT 8 CHECK (duration_semesters BETWEEN 1 AND 16),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (institution_id, code)
);

CREATE INDEX idx_programs_institution ON public.programs (institution_id);

CREATE TRIGGER trg_programs_updated_at
  BEFORE UPDATE ON public.programs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Classes
CREATE TABLE public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  name text NOT NULL,
  semester text NOT NULL,
  section text NOT NULL,
  academic_year text NOT NULL DEFAULT '2026-2027',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (institution_id, name)
);

CREATE INDEX idx_classes_institution ON public.classes (institution_id);
CREATE INDEX idx_classes_department ON public.classes (department_id);

CREATE TRIGGER trg_classes_updated_at
  BEFORE UPDATE ON public.classes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Subjects
CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  credit_hours integer NOT NULL DEFAULT 3 CHECK (credit_hours BETWEEN 1 AND 10),
  description text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (institution_id, code)
);

CREATE INDEX idx_subjects_institution ON public.subjects (institution_id);
CREATE INDEX idx_subjects_department ON public.subjects (department_id);

CREATE TRIGGER trg_subjects_updated_at
  BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. Teacher Assignments
CREATE TABLE public.teacher_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (institution_id, teacher_id, class_id, subject_id)
);

CREATE INDEX idx_teacher_assignments_teacher ON public.teacher_assignments (teacher_id);
CREATE INDEX idx_teacher_assignments_class ON public.teacher_assignments (class_id);
CREATE INDEX idx_teacher_assignments_inst ON public.teacher_assignments (institution_id);

-- 9. Student Enrollments
CREATE TABLE public.student_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'dropped')),
  enrolled_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (student_id, class_id)
);

CREATE INDEX idx_student_enrollments_student ON public.student_enrollments (student_id);
CREATE INDEX idx_student_enrollments_class ON public.student_enrollments (class_id);
CREATE INDEX idx_student_enrollments_inst ON public.student_enrollments (institution_id);

-- 10. Course Outlines
CREATE TABLE public.course_outlines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_title text NOT NULL,
  description text,
  learning_objectives jsonb NOT NULL DEFAULT '[]'::jsonb,
  weekly_topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  file_path text,
  file_name text,
  file_size bigint,
  mime_type text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (class_id, subject_id)
);

CREATE INDEX idx_course_outlines_inst ON public.course_outlines (institution_id);

CREATE TRIGGER trg_course_outlines_updated_at
  BEFORE UPDATE ON public.course_outlines
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. Study Materials
CREATE TABLE public.study_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  category text NOT NULL CHECK (
    category IN (
      'lecture_notes',
      'pdf',
      'presentation',
      'document',
      'reference_link',
      'reading_material',
      'past_paper'
    )
  ),
  file_path text,
  file_name text,
  file_size bigint,
  mime_type text,
  external_url text,
  is_published boolean NOT NULL DEFAULT true,
  published_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_study_materials_inst_class ON public.study_materials (institution_id, class_id);
CREATE INDEX idx_study_materials_subject ON public.study_materials (subject_id);
CREATE INDEX idx_study_materials_teacher ON public.study_materials (teacher_id);

CREATE TRIGGER trg_study_materials_updated_at
  BEFORE UPDATE ON public.study_materials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 12. Assignments
CREATE TABLE public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  due_date timestamptz NOT NULL,
  max_marks numeric(6,2) CHECK (max_marks IS NULL OR max_marks >= 0),
  file_path text,
  file_name text,
  file_size bigint,
  mime_type text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_assignments_inst_class ON public.assignments (institution_id, class_id);
CREATE INDEX idx_assignments_due_date ON public.assignments (due_date);

CREATE TRIGGER trg_assignments_updated_at
  BEFORE UPDATE ON public.assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 13. Assignment Submissions
CREATE TABLE public.assignment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  assignment_id uuid NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  notes text,
  file_path text NOT NULL,
  file_name text NOT NULL,
  file_size bigint,
  mime_type text,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewed')),
  marks numeric(6,2) CHECK (marks IS NULL OR marks >= 0),
  feedback text,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  submitted_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (assignment_id, student_id)
);

CREATE INDEX idx_assignment_submissions_assignment ON public.assignment_submissions (assignment_id);
CREATE INDEX idx_assignment_submissions_student ON public.assignment_submissions (student_id);

CREATE TRIGGER trg_assignment_submissions_updated_at
  BEFORE UPDATE ON public.assignment_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 14. Announcements
CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL DEFAULT 'general' CHECK (
    category IN ('general', 'academic', 'important', 'holiday', 'examination')
  ),
  target_scope text NOT NULL DEFAULT 'institution' CHECK (
    target_scope IN ('institution', 'department', 'class')
  ),
  department_id uuid REFERENCES public.departments(id) ON DELETE CASCADE,
  class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE,
  published_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT announcements_scope_target_check CHECK (
    (target_scope = 'institution' AND department_id IS NULL AND class_id IS NULL)
    OR (target_scope = 'department' AND department_id IS NOT NULL AND class_id IS NULL)
    OR (target_scope = 'class' AND class_id IS NOT NULL)
  )
);

CREATE INDEX idx_announcements_inst_published ON public.announcements (institution_id, published_at DESC);

CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 15. Fee Notices
CREATE TABLE public.fee_notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  amount_pkr numeric(12,2) NOT NULL CHECK (amount_pkr >= 0),
  due_date date NOT NULL,
  payment_instructions text NOT NULL,
  target_scope text NOT NULL DEFAULT 'institution' CHECK (
    target_scope IN ('institution', 'department', 'class')
  ),
  department_id uuid REFERENCES public.departments(id) ON DELETE CASCADE,
  class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE,
  notes text,
  file_path text,
  file_name text,
  file_size bigint,
  mime_type text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT fee_notices_scope_target_check CHECK (
    (target_scope = 'institution' AND department_id IS NULL AND class_id IS NULL)
    OR (target_scope = 'department' AND department_id IS NOT NULL AND class_id IS NULL)
    OR (target_scope = 'class' AND class_id IS NOT NULL)
  )
);

CREATE INDEX idx_fee_notices_inst_due ON public.fee_notices (institution_id, due_date);

CREATE TRIGGER trg_fee_notices_updated_at
  BEFORE UPDATE ON public.fee_notices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 16. Exam Schedules
CREATE TABLE public.exam_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  exam_title text NOT NULL,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  exam_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  room text NOT NULL,
  instructions text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT exam_time_order_check CHECK (end_time > start_time)
);

CREATE INDEX idx_exam_schedules_inst_date ON public.exam_schedules (institution_id, exam_date);

CREATE TRIGGER trg_exam_schedules_updated_at
  BEFORE UPDATE ON public.exam_schedules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 17. Class Timetables
CREATE TABLE public.class_timetables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  day_of_week integer NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  start_time time NOT NULL,
  end_time time NOT NULL,
  classroom text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT timetable_time_order_check CHECK (end_time > start_time)
);

CREATE INDEX idx_class_timetables_inst_day ON public.class_timetables (institution_id, day_of_week, start_time);

CREATE TRIGGER trg_class_timetables_updated_at
  BEFORE UPDATE ON public.class_timetables
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 18. Events
CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text NOT NULL,
  event_date timestamptz NOT NULL,
  end_date timestamptz,
  location text NOT NULL,
  audience text NOT NULL DEFAULT 'All Students & Faculty',
  image_url text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_events_inst_date ON public.events (institution_id, event_date);

CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 19. Subject Questions
CREATE TABLE public.subject_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  is_resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_subject_questions_inst_subj ON public.subject_questions (institution_id, subject_id, class_id);

CREATE TRIGGER trg_subject_questions_updated_at
  BEFORE UPDATE ON public.subject_questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 20. Question Replies
CREATE TABLE public.question_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.subject_questions(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_question_replies_question ON public.question_replies (question_id);

CREATE TRIGGER trg_question_replies_updated_at
  BEFORE UPDATE ON public.question_replies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 21. Notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  type text NOT NULL CHECK (
    type IN (
      'study_material',
      'assignment',
      'fee_notice',
      'exam_schedule',
      'announcement',
      'event',
      'question_reply'
    )
  ),
  title text NOT NULL,
  message text NOT NULL,
  link_url text,
  target_scope text NOT NULL DEFAULT 'institution' CHECK (
    target_scope IN ('institution', 'department', 'class', 'user')
  ),
  department_id uuid REFERENCES public.departments(id) ON DELETE CASCADE,
  class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE,
  target_user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT notifications_scope_check CHECK (
    (target_scope = 'institution' AND department_id IS NULL AND class_id IS NULL AND target_user_id IS NULL)
    OR (target_scope = 'department' AND department_id IS NOT NULL AND class_id IS NULL AND target_user_id IS NULL)
    OR (target_scope = 'class' AND class_id IS NOT NULL AND target_user_id IS NULL)
    OR (target_scope = 'user' AND target_user_id IS NOT NULL)
  )
);

CREATE INDEX idx_notifications_inst_created ON public.notifications (institution_id, created_at DESC);

-- 22. Notification Reads
CREATE TABLE public.notification_reads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (notification_id, user_id)
);

CREATE INDEX idx_notification_reads_user ON public.notification_reads (user_id);

-- 23. Saved Resources
CREATE TABLE public.saved_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  study_material_id uuid NOT NULL REFERENCES public.study_materials(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, study_material_id)
);

CREATE INDEX idx_saved_resources_user ON public.saved_resources (user_id);

-- =====================================================================
-- Cross-Institution & Role Integrity Triggers
-- =====================================================================

CREATE OR REPLACE FUNCTION public.assert_same_institution(
  expected_inst uuid,
  table_name text,
  row_id uuid
) RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  found_inst uuid;
BEGIN
  IF row_id IS NULL THEN
    RETURN;
  END IF;

  EXECUTE format('SELECT institution_id FROM public.%I WHERE id = $1', table_name)
  INTO found_inst
  USING row_id;

  IF found_inst IS DISTINCT FROM expected_inst THEN
    RAISE EXCEPTION 'Cross-institution reference rejected for %.%', table_name, row_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.validate_profile_integrity()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  caller_role text;
  jwt_role text;
BEGIN
  IF NEW.department_id IS NOT NULL THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'departments', NEW.department_id);
  END IF;

  IF TG_OP = 'UPDATE' THEN
    jwt_role := current_setting('request.jwt.claim.role', true);
    IF jwt_role IS DISTINCT FROM 'service_role' AND auth.uid() IS NOT NULL THEN
      SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();

      -- Prevent changing institution_id or elevating to platform_owner via client API
      IF NEW.institution_id IS DISTINCT FROM OLD.institution_id THEN
        RAISE EXCEPTION 'Cannot change institution membership';
      END IF;

      IF NEW.role = 'platform_owner' AND OLD.role <> 'platform_owner' THEN
        RAISE EXCEPTION 'Cannot promote to platform_owner';
      END IF;

      IF caller_role NOT IN ('institution_admin', 'platform_owner') THEN
        IF NEW.role IS DISTINCT FROM OLD.role
          OR NEW.status IS DISTINCT FROM OLD.status
          OR NEW.registration_number IS DISTINCT FROM OLD.registration_number
          OR NEW.roll_number IS DISTINCT FROM OLD.roll_number
          OR NEW.employee_id IS DISTINCT FROM OLD.employee_id THEN
          RAISE EXCEPTION 'Restricted profile fields can only be modified by an administrator';
        END IF;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_profile_integrity
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.validate_profile_integrity();

CREATE OR REPLACE FUNCTION public.validate_institution_status_guard()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  caller_role text;
  jwt_role text;
BEGIN
  jwt_role := current_setting('request.jwt.claim.role', true);
  IF jwt_role IS DISTINCT FROM 'service_role' AND auth.uid() IS NOT NULL THEN
    SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
    IF NEW.status IS DISTINCT FROM OLD.status AND caller_role IS DISTINCT FROM 'platform_owner' THEN
      RAISE EXCEPTION 'Only the platform owner can change institution status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_institution_status_guard
  BEFORE UPDATE ON public.institutions
  FOR EACH ROW EXECUTE FUNCTION public.validate_institution_status_guard();

CREATE OR REPLACE FUNCTION public.validate_academic_refs()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  profile_role text;
BEGIN
  IF TG_TABLE_NAME = 'programs' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'departments', NEW.department_id);
  ELSIF TG_TABLE_NAME = 'classes' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'departments', NEW.department_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'programs', NEW.program_id);
  ELSIF TG_TABLE_NAME = 'subjects' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'departments', NEW.department_id);
  ELSIF TG_TABLE_NAME = 'teacher_assignments' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'profiles', NEW.teacher_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'classes', NEW.class_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'subjects', NEW.subject_id);
    SELECT role INTO profile_role FROM public.profiles WHERE id = NEW.teacher_id;
    IF profile_role <> 'teacher' THEN
      RAISE EXCEPTION 'Assigned user must have the teacher role';
    END IF;
  ELSIF TG_TABLE_NAME = 'student_enrollments' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'profiles', NEW.student_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'classes', NEW.class_id);
    SELECT role INTO profile_role FROM public.profiles WHERE id = NEW.student_id;
    IF profile_role <> 'student' THEN
      RAISE EXCEPTION 'Enrolled user must have the student role';
    END IF;
  ELSIF TG_TABLE_NAME IN ('course_outlines', 'study_materials', 'assignments', 'class_timetables') THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'classes', NEW.class_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'subjects', NEW.subject_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'profiles', NEW.teacher_id);
  ELSIF TG_TABLE_NAME = 'exam_schedules' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'classes', NEW.class_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'subjects', NEW.subject_id);
  ELSIF TG_TABLE_NAME = 'assignment_submissions' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'assignments', NEW.assignment_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'profiles', NEW.student_id);
  ELSIF TG_TABLE_NAME IN ('announcements', 'fee_notices') THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'departments', NEW.department_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'classes', NEW.class_id);
  ELSIF TG_TABLE_NAME = 'subject_questions' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'subjects', NEW.subject_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'classes', NEW.class_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'profiles', NEW.student_id);
  ELSIF TG_TABLE_NAME = 'question_replies' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'subject_questions', NEW.question_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'profiles', NEW.author_id);
  ELSIF TG_TABLE_NAME = 'notifications' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'departments', NEW.department_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'classes', NEW.class_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'profiles', NEW.target_user_id);
  ELSIF TG_TABLE_NAME = 'notification_reads' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'notifications', NEW.notification_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'profiles', NEW.user_id);
  ELSIF TG_TABLE_NAME = 'saved_resources' THEN
    PERFORM public.assert_same_institution(NEW.institution_id, 'study_materials', NEW.study_material_id);
    PERFORM public.assert_same_institution(NEW.institution_id, 'profiles', NEW.user_id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_programs_refs BEFORE INSERT OR UPDATE ON public.programs FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_classes_refs BEFORE INSERT OR UPDATE ON public.classes FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_subjects_refs BEFORE INSERT OR UPDATE ON public.subjects FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_teacher_assignments_refs BEFORE INSERT OR UPDATE ON public.teacher_assignments FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_student_enrollments_refs BEFORE INSERT OR UPDATE ON public.student_enrollments FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_course_outlines_refs BEFORE INSERT OR UPDATE ON public.course_outlines FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_study_materials_refs BEFORE INSERT OR UPDATE ON public.study_materials FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_assignments_refs BEFORE INSERT OR UPDATE ON public.assignments FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_assignment_submissions_refs BEFORE INSERT OR UPDATE ON public.assignment_submissions FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_announcements_refs BEFORE INSERT OR UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_fee_notices_refs BEFORE INSERT OR UPDATE ON public.fee_notices FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_exam_schedules_refs BEFORE INSERT OR UPDATE ON public.exam_schedules FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_class_timetables_refs BEFORE INSERT OR UPDATE ON public.class_timetables FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_subject_questions_refs BEFORE INSERT OR UPDATE ON public.subject_questions FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_question_replies_refs BEFORE INSERT OR UPDATE ON public.question_replies FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_notifications_refs BEFORE INSERT OR UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_notification_reads_refs BEFORE INSERT OR UPDATE ON public.notification_reads FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
CREATE TRIGGER trg_validate_saved_resources_refs BEFORE INSERT OR UPDATE ON public.saved_resources FOR EACH ROW EXECUTE FUNCTION public.validate_academic_refs();
