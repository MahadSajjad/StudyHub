-- StudyHub Demo University Base Structural Seed (Idempotent)
-- Note: Auth users (Platform Owner, Institution Admin, 5 Teachers, 15 Students) and
-- user-linked academic records are provisioned securely via `npx tsx scripts/seed-demo.ts`
-- using environment-controlled credentials from `.env.local`.

INSERT INTO public.institutions (
  id,
  name,
  slug,
  type,
  official_email,
  contact_person,
  phone,
  city,
  address,
  website,
  description,
  status
)
VALUES (
  '11111111-1111-4111-8111-111111111101',
  'StudyHub Demo University',
  'studyhub-demo-university',
  'University',
  'info@studyhub-demo.edu.pk',
  'Dr. Tariq Mahmood',
  '+92 51 844 2100',
  'Islamabad',
  'Sector H-12, Academic Boulevard, Islamabad',
  'https://studyhub-demo.edu.pk',
  'A multidisciplinary demonstration university showcasing centralized digital academic collaboration on StudyHub.',
  'active'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.departments (id, institution_id, name, code, description)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'Computer Science',
    'CS',
    'Department of Computing, Algorithms, Software Systems, and Data Engineering.'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111101',
    'Business & Management',
    'BBA',
    'Department of Management Sciences, Finance, Entrepreneurship, and Operations.'
  )
ON CONFLICT (institution_id, code) DO NOTHING;

INSERT INTO public.programs (id, institution_id, department_id, name, code, duration_semesters)
VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    'BS Computer Science',
    'BSCS',
    8
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222202',
    'Bachelor of Business Administration',
    'BBA',
    8
  )
ON CONFLICT (institution_id, code) DO NOTHING;

INSERT INTO public.classes (id, institution_id, department_id, program_id, name, semester, section, academic_year, is_active)
VALUES
  (
    '44444444-4444-4444-8444-444444444401',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333301',
    'BSCS — Semester 5 — Section A',
    'Semester 5',
    'Section A',
    '2026-2027',
    true
  ),
  (
    '44444444-4444-4444-8444-444444444402',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333301',
    'BSCS — Semester 3 — Section B',
    'Semester 3',
    'Section B',
    '2026-2027',
    true
  ),
  (
    '44444444-4444-4444-8444-444444444403',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222202',
    '33333333-3333-4333-8333-333333333302',
    'BBA — Semester 4 — Section A',
    'Semester 4',
    'Section A',
    '2026-2027',
    true
  )
ON CONFLICT (institution_id, name) DO NOTHING;

INSERT INTO public.subjects (id, institution_id, department_id, code, name, credit_hours, description)
VALUES
  (
    '55555555-5555-4555-8555-555555555501',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    'CS-301',
    'Design and Analysis of Algorithms',
    3,
    'Asymptotic analysis, divide-and-conquer, dynamic programming, greedy algorithms, and graph theory.'
  ),
  (
    '55555555-5555-4555-8555-555555555502',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    'CS-305',
    'Database Management Systems',
    4,
    'Relational algebra, SQL normalization, transaction processing, indexing, and query optimization.'
  ),
  (
    '55555555-5555-4555-8555-555555555503',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    'CS-204',
    'Object-Oriented Programming',
    4,
    'Encapsulation, inheritance, polymorphism, design patterns, and clean modular architecture.'
  ),
  (
    '55555555-5555-4555-8555-555555555504',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    'CS-210',
    'Computer Networks',
    3,
    'OSI and TCP/IP stacks, routing protocols, socket programming, and network security fundamentals.'
  ),
  (
    '55555555-5555-4555-8555-555555555505',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222202',
    'BBA-202',
    'Entrepreneurship & Venture Creation',
    3,
    'Opportunity discovery, lean canvas, financial modeling, and startup pitch preparation.'
  ),
  (
    '55555555-5555-4555-8555-555555555506',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222202',
    'BBA-208',
    'Financial Accounting & Analysis',
    3,
    'Balance sheets, income statements, cash flows, and corporate financial ratio analysis.'
  )
ON CONFLICT (institution_id, code) DO NOTHING;

INSERT INTO public.exam_schedules (id, institution_id, exam_title, subject_id, class_id, exam_date, start_time, end_time, room, instructions)
VALUES
  (
    '66666666-6666-4666-8666-666666666601',
    '11111111-1111-4111-8111-111111111101',
    'Fall 2026 Final Examination',
    '55555555-5555-4555-8555-555555555501',
    '44444444-4444-4444-8444-444444444401',
    '2026-12-15',
    '09:00',
    '12:00',
    'Block C — Hall 201',
    'Bring student ID card. Programmable calculators and mobile phones are not permitted.'
  ),
  (
    '66666666-6666-4666-8666-666666666602',
    '11111111-1111-4111-8111-111111111101',
    'Fall 2026 Final Examination',
    '55555555-5555-4555-8555-555555555502',
    '44444444-4444-4444-8444-444444444401',
    '2026-12-18',
    '09:00',
    '12:00',
    'Block C — Lab 104',
    'Includes SQL schema normalization and query design section.'
  ),
  (
    '66666666-6666-4666-8666-666666666603',
    '11111111-1111-4111-8111-111111111101',
    'Fall 2026 Final Examination',
    '55555555-5555-4555-8555-555555555503',
    '44444444-4444-4444-8444-444444444402',
    '2026-12-16',
    '14:00',
    '17:00',
    'Block B — Hall 102',
    'Closed book exam covering OOP principles and UML diagrams.'
  ),
  (
    '66666666-6666-4666-8666-666666666604',
    '11111111-1111-4111-8111-111111111101',
    'Fall 2026 Final Examination',
    '55555555-5555-4555-8555-555555555505',
    '44444444-4444-4444-8444-444444444403',
    '2026-12-19',
    '10:00',
    '13:00',
    'Management Block — Room 305',
    'Case study packet will be distributed inside the examination hall.'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.events (id, institution_id, title, description, event_date, end_date, location, audience)
VALUES
  (
    '77777777-7777-4777-8777-777777777701',
    '11111111-1111-4111-8111-111111111101',
    'Annual Entrepreneurship & Innovation Day 2026',
    'Student venture showcase, faculty keynote talks, and live SaaS product demonstrations at the Main Auditorium.',
    '2026-12-08T10:00:00+05:00',
    '2026-12-08T16:30:00+05:00',
    'Main Jinnah Auditorium',
    'All Students & Faculty'
  ),
  (
    '77777777-7777-4777-8777-777777777702',
    '11111111-1111-4111-8111-111111111101',
    'Algorithms & Systems Coding Symposium',
    'Competitive problem-solving workshop and technical seminar led by Department of Computer Science faculty.',
    '2026-12-11T14:00:00+05:00',
    '2026-12-11T17:00:00+05:00',
    'CS Innovation Lab — Block C',
    'Computer Science Students'
  ),
  (
    '77777777-7777-4777-8777-777777777703',
    '11111111-1111-4111-8111-111111111101',
    'Fall Semester Academic Advising & Registration Briefing',
    'Orientation session covering course registration timelines, credit policies, and academic calendar updates.',
    '2026-12-22T11:00:00+05:00',
    '2026-12-22T12:30:00+05:00',
    'Central Seminar Hall',
    'All Students'
  )
ON CONFLICT (id) DO NOTHING;
