export type UserRole =
  | "platform_owner"
  | "institution_admin"
  | "teacher"
  | "student";

export type AccountStatus = "active" | "inactive";
export type InstitutionStatus = "active" | "suspended";

export type StudyMaterialCategory =
  | "lecture_notes"
  | "pdf"
  | "presentation"
  | "document"
  | "reference_link"
  | "reading_material"
  | "past_paper";

export type AnnouncementCategory =
  | "general"
  | "academic"
  | "important"
  | "holiday"
  | "examination";

export type TargetScope = "institution" | "department" | "class" | "user";

export interface Institution {
  id: string;
  name: string;
  slug: string;
  type: string;
  official_email: string;
  contact_person: string;
  phone: string;
  city: string;
  address: string | null;
  website: string | null;
  description: string | null;
  logo_url: string | null;
  status: InstitutionStatus;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  institution_id: string | null;
  role: UserRole;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  status: AccountStatus;
  department_id: string | null;
  registration_number: string | null;
  roll_number: string | null;
  employee_id: string | null;
  designation: string | null;
  semester: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  institution_id: string;
  name: string;
  code: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Program {
  id: string;
  institution_id: string;
  department_id: string;
  name: string;
  code: string;
  duration_semesters: number;
  created_at: string;
  updated_at: string;
}

export interface AcademicClass {
  id: string;
  institution_id: string;
  department_id: string;
  program_id: string | null;
  name: string;
  semester: string;
  section: string;
  academic_year: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  institution_id: string;
  department_id: string;
  code: string;
  name: string;
  credit_hours: number;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface WeeklyTopic {
  week: number;
  title: string;
  summary: string;
}

export interface CourseOutline {
  id: string;
  institution_id: string;
  subject_id: string;
  class_id: string;
  teacher_id: string;
  course_title: string;
  description: string | null;
  learning_objectives: string[];
  weekly_topics: WeeklyTopic[];
  file_path: string | null;
  file_name: string | null;
  file_size: number | null;
  mime_type: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudyMaterial {
  id: string;
  institution_id: string;
  subject_id: string;
  class_id: string;
  teacher_id: string;
  title: string;
  description: string | null;
  category: StudyMaterialCategory;
  file_path: string | null;
  file_name: string | null;
  file_size: number | null;
  mime_type: string | null;
  external_url: string | null;
  is_published: boolean;
  published_at: string;
  created_at: string;
  updated_at: string;
}

export interface Assignment {
  id: string;
  institution_id: string;
  subject_id: string;
  class_id: string;
  teacher_id: string;
  title: string;
  description: string;
  due_date: string;
  max_marks: number | null;
  file_path: string | null;
  file_name: string | null;
  file_size: number | null;
  mime_type: string | null;
  created_at: string;
  updated_at: string;
}

export interface AssignmentSubmission {
  id: string;
  institution_id: string;
  assignment_id: string;
  student_id: string;
  notes: string | null;
  file_path: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  status: "submitted" | "reviewed";
  marks: number | null;
  feedback: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  submitted_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  institution_id: string;
  author_id: string;
  title: string;
  content: string;
  category: AnnouncementCategory;
  target_scope: "institution" | "department" | "class";
  department_id: string | null;
  class_id: string | null;
  published_at: string;
  created_at: string;
  updated_at: string;
}

export interface FeeNotice {
  id: string;
  institution_id: string;
  created_by: string;
  title: string;
  amount_pkr: number;
  due_date: string;
  payment_instructions: string;
  target_scope: "institution" | "department" | "class";
  department_id: string | null;
  class_id: string | null;
  notes: string | null;
  file_path: string | null;
  file_name: string | null;
  file_size: number | null;
  mime_type: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExamSchedule {
  id: string;
  institution_id: string;
  created_by: string | null;
  exam_title: string;
  subject_id: string;
  class_id: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  room: string;
  instructions: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClassTimetable {
  id: string;
  institution_id: string;
  class_id: string;
  subject_id: string;
  teacher_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  classroom: string;
  created_at: string;
  updated_at: string;
}

export interface CampusEvent {
  id: string;
  institution_id: string;
  created_by: string | null;
  title: string;
  description: string;
  event_date: string;
  end_date: string | null;
  location: string;
  audience: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  institution_id: string;
  created_by: string | null;
  type:
    | "study_material"
    | "assignment"
    | "fee_notice"
    | "exam_schedule"
    | "announcement"
    | "event"
    | "question_reply";
  title: string;
  message: string;
  link_url: string | null;
  target_scope: TargetScope;
  department_id: string | null;
  class_id: string | null;
  target_user_id: string | null;
  created_at: string;
}
