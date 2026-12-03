import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(filePath: string) {
  if (!existsSync(filePath)) return;
  const raw = readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(resolve(process.cwd(), ".env.local"));
loadEnvFile(resolve(process.cwd(), ".env"));

function requireEnv(name: string): string {
  const val = process.env[name]?.trim();
  if (!val) {
    throw new Error(
      `Missing required environment variable: ${name}. Configure .env.local from .env.example before running seed-demo.`
    );
  }
  return val;
}

const SUPABASE_URL = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
const SERVICE_ROLE_KEY = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

const DEMO_OWNER_EMAIL = requireEnv("DEMO_OWNER_EMAIL");
const DEMO_OWNER_PASSWORD = requireEnv("DEMO_OWNER_PASSWORD");
const DEMO_ADMIN_EMAIL = requireEnv("DEMO_ADMIN_EMAIL");
const DEMO_ADMIN_PASSWORD = requireEnv("DEMO_ADMIN_PASSWORD");
const DEMO_TEACHER_EMAIL = requireEnv("DEMO_TEACHER_EMAIL");
const DEMO_TEACHER_PASSWORD = requireEnv("DEMO_TEACHER_PASSWORD");
const DEMO_STUDENT_EMAIL = requireEnv("DEMO_STUDENT_EMAIL");
const DEMO_STUDENT_PASSWORD = requireEnv("DEMO_STUDENT_PASSWORD");

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_INST_ID = "11111111-1111-4111-8111-111111111101";
const DEPT_CS_ID = "22222222-2222-4222-8222-222222222201";
const DEPT_BBA_ID = "22222222-2222-4222-8222-222222222202";
const PROG_CS_ID = "33333333-3333-4333-8333-333333333301";
const PROG_BBA_ID = "33333333-3333-4333-8333-333333333302";
const CLASS_CS5A_ID = "44444444-4444-4444-8444-444444444401";
const CLASS_CS3B_ID = "44444444-4444-4444-8444-444444444402";
const CLASS_BBA4A_ID = "44444444-4444-4444-8444-444444444403";

const SUBJ_ALG_ID = "55555555-5555-4555-8555-555555555501";
const SUBJ_DB_ID = "55555555-5555-4555-8555-555555555502";
const SUBJ_OOP_ID = "55555555-5555-4555-8555-555555555503";
const SUBJ_NET_ID = "55555555-5555-4555-8555-555555555504";
const SUBJ_ENT_ID = "55555555-5555-4555-8555-555555555505";
const SUBJ_FIN_ID = "55555555-5555-4555-8555-555555555506";

async function ensureAuthUser(email: string, password: string, fullName: string): Promise<string> {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listErr) throw listErr;

  const existing = listData.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );
  if (existing) {
    await supabase.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    return existing.id;
  }

  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createErr || !created.user) {
    throw createErr || new Error(`Failed creating auth user ${email}`);
  }
  return created.user.id;
}

async function main() {
  console.log("Provisioning StudyHub Demo University environment...");

  // 1. Institution
  const { error: instErr } = await supabase.from("institutions").upsert(
    {
      id: DEMO_INST_ID,
      name: "StudyHub Demo University",
      slug: "studyhub-demo-university",
      type: "University",
      official_email: "info@studyhub-demo.edu.pk",
      contact_person: "Dr. Tariq Mahmood",
      phone: "+92 51 844 2100",
      city: "Islamabad",
      address: "Sector H-12, Academic Boulevard, Islamabad",
      website: "https://studyhub-demo.edu.pk",
      description:
        "A multidisciplinary demonstration university showcasing centralized digital academic collaboration on StudyHub.",
      status: "active",
    },
    { onConflict: "id" }
  );
  if (instErr) throw instErr;

  // 2. Departments, Programs, Classes, Subjects
  const { error: deptErr } = await supabase.from("departments").upsert(
    [
      {
        id: DEPT_CS_ID,
        institution_id: DEMO_INST_ID,
        name: "Computer Science",
        code: "CS",
        description:
          "Department of Computing, Algorithms, Software Systems, and Data Engineering.",
      },
      {
        id: DEPT_BBA_ID,
        institution_id: DEMO_INST_ID,
        name: "Business & Management",
        code: "BBA",
        description:
          "Department of Management Sciences, Finance, Entrepreneurship, and Operations.",
      },
    ],
    { onConflict: "id" }
  );
  if (deptErr) throw deptErr;

  const { error: progErr } = await supabase.from("programs").upsert(
    [
      {
        id: PROG_CS_ID,
        institution_id: DEMO_INST_ID,
        department_id: DEPT_CS_ID,
        name: "BS Computer Science",
        code: "BSCS",
        duration_semesters: 8,
      },
      {
        id: PROG_BBA_ID,
        institution_id: DEMO_INST_ID,
        department_id: DEPT_BBA_ID,
        name: "Bachelor of Business Administration",
        code: "BBA",
        duration_semesters: 8,
      },
    ],
    { onConflict: "id" }
  );
  if (progErr) throw progErr;

  const { error: clsErr } = await supabase.from("classes").upsert(
    [
      {
        id: CLASS_CS5A_ID,
        institution_id: DEMO_INST_ID,
        department_id: DEPT_CS_ID,
        program_id: PROG_CS_ID,
        name: "BSCS — Semester 5 — Section A",
        semester: "Semester 5",
        section: "Section A",
        academic_year: "2026-2027",
        is_active: true,
      },
      {
        id: CLASS_CS3B_ID,
        institution_id: DEMO_INST_ID,
        department_id: DEPT_CS_ID,
        program_id: PROG_CS_ID,
        name: "BSCS — Semester 3 — Section B",
        semester: "Semester 3",
        section: "Section B",
        academic_year: "2026-2027",
        is_active: true,
      },
      {
        id: CLASS_BBA4A_ID,
        institution_id: DEMO_INST_ID,
        department_id: DEPT_BBA_ID,
        program_id: PROG_BBA_ID,
        name: "BBA — Semester 4 — Section A",
        semester: "Semester 4",
        section: "Section A",
        academic_year: "2026-2027",
        is_active: true,
      },
    ],
    { onConflict: "id" }
  );
  if (clsErr) throw clsErr;

  const { error: subjErr } = await supabase.from("subjects").upsert(
    [
      {
        id: SUBJ_ALG_ID,
        institution_id: DEMO_INST_ID,
        department_id: DEPT_CS_ID,
        code: "CS-301",
        name: "Design and Analysis of Algorithms",
        credit_hours: 3,
        description:
          "Asymptotic complexity, divide-and-conquer, dynamic programming, greedy algorithms, and graph traversal.",
      },
      {
        id: SUBJ_DB_ID,
        institution_id: DEMO_INST_ID,
        department_id: DEPT_CS_ID,
        code: "CS-305",
        name: "Database Management Systems",
        credit_hours: 4,
        description:
          "Relational algebra, SQL normalization, transaction processing, indexing, and query optimization.",
      },
      {
        id: SUBJ_OOP_ID,
        institution_id: DEMO_INST_ID,
        department_id: DEPT_CS_ID,
        code: "CS-204",
        name: "Object-Oriented Programming",
        credit_hours: 4,
        description:
          "Encapsulation, inheritance, polymorphism, SOLID design patterns, and modular software construction.",
      },
      {
        id: SUBJ_NET_ID,
        institution_id: DEMO_INST_ID,
        department_id: DEPT_CS_ID,
        code: "CS-210",
        name: "Computer Networks",
        credit_hours: 3,
        description:
          "OSI and TCP/IP layers, routing protocols, socket programming, and network security basics.",
      },
      {
        id: SUBJ_ENT_ID,
        institution_id: DEMO_INST_ID,
        department_id: DEPT_BBA_ID,
        code: "BBA-202",
        name: "Entrepreneurship & Venture Creation",
        credit_hours: 3,
        description:
          "Customer discovery, lean business modeling, unit economics, and investor pitch storytelling.",
      },
      {
        id: SUBJ_FIN_ID,
        institution_id: DEMO_INST_ID,
        department_id: DEPT_BBA_ID,
        code: "BBA-208",
        name: "Financial Accounting & Analysis",
        credit_hours: 3,
        description:
          "Balance sheets, income statements, cash flows, and managerial ratio analysis.",
      },
    ],
    { onConflict: "id" }
  );
  if (subjErr) throw subjErr;

  // 3. Platform Owner & Institution Admin
  const ownerId = await ensureAuthUser(
    DEMO_OWNER_EMAIL,
    DEMO_OWNER_PASSWORD,
    "Mahad Sajjad (Platform Owner)"
  );
  await supabase.from("profiles").upsert({
    id: ownerId,
    institution_id: null,
    role: "platform_owner",
    full_name: "Mahad Sajjad",
    email: DEMO_OWNER_EMAIL,
    status: "active",
  });

  const adminId = await ensureAuthUser(
    DEMO_ADMIN_EMAIL,
    DEMO_ADMIN_PASSWORD,
    "Dr. Tariq Mahmood"
  );
  await supabase.from("profiles").upsert({
    id: adminId,
    institution_id: DEMO_INST_ID,
    role: "institution_admin",
    full_name: "Dr. Tariq Mahmood",
    email: DEMO_ADMIN_EMAIL,
    phone: "+92 51 844 2101",
    designation: "Registrar & Academic Administrator",
    status: "active",
  });

  // 4. Teachers (5)
  const teacherSeeds = [
    {
      email: DEMO_TEACHER_EMAIL,
      fullName: "Dr. Ayesha Siddiqui",
      deptId: DEPT_CS_ID,
      employeeId: "FAC-CS-01",
      designation: "Associate Professor",
      phone: "+92 300 555 0101",
    },
    {
      email: "usman.raza@studyhub-demo.edu.pk",
      fullName: "Prof. Usman Raza",
      deptId: DEPT_CS_ID,
      employeeId: "FAC-CS-02",
      designation: "Assistant Professor",
      phone: "+92 300 555 0102",
    },
    {
      email: "sana.khalid@studyhub-demo.edu.pk",
      fullName: "Dr. Sana Khalid",
      deptId: DEPT_CS_ID,
      employeeId: "FAC-CS-03",
      designation: "Assistant Professor",
      phone: "+92 300 555 0103",
    },
    {
      email: "hamza.farooq@studyhub-demo.edu.pk",
      fullName: "Mr. Hamza Farooq",
      deptId: DEPT_BBA_ID,
      employeeId: "FAC-BBA-01",
      designation: "Senior Lecturer",
      phone: "+92 300 555 0104",
    },
    {
      email: "zara.qureshi@studyhub-demo.edu.pk",
      fullName: "Ms. Zara Qureshi",
      deptId: DEPT_BBA_ID,
      employeeId: "FAC-BBA-02",
      designation: "Lecturer",
      phone: "+92 300 555 0105",
    },
  ];

  const teacherIds: string[] = [];
  for (const t of teacherSeeds) {
    const id = await ensureAuthUser(t.email, DEMO_TEACHER_PASSWORD, t.fullName);
    teacherIds.push(id);
    const { error } = await supabase.from("profiles").upsert({
      id,
      institution_id: DEMO_INST_ID,
      role: "teacher",
      full_name: t.fullName,
      email: t.email,
      phone: t.phone,
      department_id: t.deptId,
      employee_id: t.employeeId,
      designation: t.designation,
      status: "active",
    });
    if (error) throw error;
  }

  // Teacher assignments
  const assignmentsData = [
    {
      institution_id: DEMO_INST_ID,
      teacher_id: teacherIds[0],
      class_id: CLASS_CS5A_ID,
      subject_id: SUBJ_ALG_ID,
    },
    {
      institution_id: DEMO_INST_ID,
      teacher_id: teacherIds[0],
      class_id: CLASS_CS3B_ID,
      subject_id: SUBJ_OOP_ID,
    },
    {
      institution_id: DEMO_INST_ID,
      teacher_id: teacherIds[1],
      class_id: CLASS_CS5A_ID,
      subject_id: SUBJ_DB_ID,
    },
    {
      institution_id: DEMO_INST_ID,
      teacher_id: teacherIds[2],
      class_id: CLASS_CS5A_ID,
      subject_id: SUBJ_NET_ID,
    },
    {
      institution_id: DEMO_INST_ID,
      teacher_id: teacherIds[3],
      class_id: CLASS_BBA4A_ID,
      subject_id: SUBJ_ENT_ID,
    },
    {
      institution_id: DEMO_INST_ID,
      teacher_id: teacherIds[4],
      class_id: CLASS_BBA4A_ID,
      subject_id: SUBJ_FIN_ID,
    },
  ];
  for (const ta of assignmentsData) {
    await supabase
      .from("teacher_assignments")
      .upsert(ta, { onConflict: "institution_id,teacher_id,class_id,subject_id" });
  }

  // 5. Students (15)
  const studentSeeds = [
    { email: DEMO_STUDENT_EMAIL, name: "Ali Hassan", reg: "SHDU-2024-001", roll: "BSCS-5A-01", deptId: DEPT_CS_ID, classId: CLASS_CS5A_ID, sem: "Semester 5" },
    { email: "fatima.noor@studyhub-demo.edu.pk", name: "Fatima Noor", reg: "SHDU-2024-002", roll: "BSCS-5A-02", deptId: DEPT_CS_ID, classId: CLASS_CS5A_ID, sem: "Semester 5" },
    { email: "bilal.ahmed@studyhub-demo.edu.pk", name: "Bilal Ahmed", reg: "SHDU-2024-003", roll: "BSCS-5A-03", deptId: DEPT_CS_ID, classId: CLASS_CS5A_ID, sem: "Semester 5" },
    { email: "hira.mansoor@studyhub-demo.edu.pk", name: "Hira Mansoor", reg: "SHDU-2024-004", roll: "BSCS-5A-04", deptId: DEPT_CS_ID, classId: CLASS_CS5A_ID, sem: "Semester 5" },
    { email: "omar.farooq@studyhub-demo.edu.pk", name: "Omar Farooq", reg: "SHDU-2024-005", roll: "BSCS-5A-05", deptId: DEPT_CS_ID, classId: CLASS_CS5A_ID, sem: "Semester 5" },
    { email: "laiba.tariq@studyhub-demo.edu.pk", name: "Laiba Tariq", reg: "SHDU-2025-006", roll: "BSCS-3B-01", deptId: DEPT_CS_ID, classId: CLASS_CS3B_ID, sem: "Semester 3" },
    { email: "saad.malik@studyhub-demo.edu.pk", name: "Saad Malik", reg: "SHDU-2025-007", roll: "BSCS-3B-02", deptId: DEPT_CS_ID, classId: CLASS_CS3B_ID, sem: "Semester 3" },
    { email: "amna.zafar@studyhub-demo.edu.pk", name: "Amna Zafar", reg: "SHDU-2025-008", roll: "BSCS-3B-03", deptId: DEPT_CS_ID, classId: CLASS_CS3B_ID, sem: "Semester 3" },
    { email: "danish.ali@studyhub-demo.edu.pk", name: "Danish Ali", reg: "SHDU-2025-009", roll: "BSCS-3B-04", deptId: DEPT_CS_ID, classId: CLASS_CS3B_ID, sem: "Semester 3" },
    { email: "maham.irfan@studyhub-demo.edu.pk", name: "Maham Irfan", reg: "SHDU-2025-010", roll: "BSCS-3B-05", deptId: DEPT_CS_ID, classId: CLASS_CS3B_ID, sem: "Semester 3" },
    { email: "zainab.khan@studyhub-demo.edu.pk", name: "Zainab Khan", reg: "SHDU-2024-011", roll: "BBA-4A-01", deptId: DEPT_BBA_ID, classId: CLASS_BBA4A_ID, sem: "Semester 4" },
    { email: "hammad.sheikh@studyhub-demo.edu.pk", name: "Hammad Sheikh", reg: "SHDU-2024-012", roll: "BBA-4A-02", deptId: DEPT_BBA_ID, classId: CLASS_BBA4A_ID, sem: "Semester 4" },
    { email: "nimra.javed@studyhub-demo.edu.pk", name: "Nimra Javed", reg: "SHDU-2024-013", roll: "BBA-4A-03", deptId: DEPT_BBA_ID, classId: CLASS_BBA4A_ID, sem: "Semester 4" },
    { email: "usama.naseer@studyhub-demo.edu.pk", name: "Usama Naseer", reg: "SHDU-2024-014", roll: "BBA-4A-04", deptId: DEPT_BBA_ID, classId: CLASS_BBA4A_ID, sem: "Semester 4" },
    { email: "iqra.saeed@studyhub-demo.edu.pk", name: "Iqra Saeed", reg: "SHDU-2024-015", roll: "BBA-4A-05", deptId: DEPT_BBA_ID, classId: CLASS_BBA4A_ID, sem: "Semester 4" },
  ];

  const studentIds: string[] = [];
  for (const s of studentSeeds) {
    const id = await ensureAuthUser(s.email, DEMO_STUDENT_PASSWORD, s.name);
    studentIds.push(id);
    const { error: pErr } = await supabase.from("profiles").upsert({
      id,
      institution_id: DEMO_INST_ID,
      role: "student",
      full_name: s.name,
      email: s.email,
      department_id: s.deptId,
      registration_number: s.reg,
      roll_number: s.roll,
      semester: s.sem,
      status: "active",
    });
    if (pErr) throw pErr;

    const { error: eErr } = await supabase.from("student_enrollments").upsert(
      {
        institution_id: DEMO_INST_ID,
        student_id: id,
        class_id: s.classId,
        status: "active",
      },
      { onConflict: "student_id,class_id" }
    );
    if (eErr) throw eErr;
  }

  // 6. Course Outlines
  await supabase.from("course_outlines").upsert(
    [
      {
        id: "88888888-8888-4888-8888-888888888801",
        institution_id: DEMO_INST_ID,
        subject_id: SUBJ_ALG_ID,
        class_id: CLASS_CS5A_ID,
        teacher_id: teacherIds[0],
        course_title: "CS-301: Design and Analysis of Algorithms (Fall 2026)",
        description:
          "Rigorous design techniques and worst-case / amortized time-space complexity analysis for core computing problems.",
        learning_objectives: [
          "Prove correctness and tight asymptotic bounds using Master Theorem and recurrences.",
          "Apply dynamic programming and greedy strategies to optimization problems.",
          "Implement graph shortest-path, MST, and network flow algorithms.",
        ],
        weekly_topics: [
          { week: 1, title: "Asymptotic Notation & Recurrences", summary: "Big-O, Theta, Omega, and Master Theorem" },
          { week: 2, title: "Divide and Conquer", summary: "Merge sort, Quick sort, and Strassen's algorithm" },
          { week: 3, title: "Dynamic Programming I", summary: "Memoization, knapsack, and LCS" },
          { week: 4, title: "Greedy Algorithms & Huffman Coding", summary: "Optimal substructure and interval scheduling" },
        ],
      },
      {
        id: "88888888-8888-4888-8888-888888888802",
        institution_id: DEMO_INST_ID,
        subject_id: SUBJ_DB_ID,
        class_id: CLASS_CS5A_ID,
        teacher_id: teacherIds[1],
        course_title: "CS-305: Database Management Systems (Fall 2026)",
        description:
          "Modern relational data modeling, SQL query tuning, B+ trees, concurrency control, and Row Level Security.",
        learning_objectives: [
          "Design normalized relational schemas up to BCNF.",
          "Write high-performance analytical SQL queries and indexes.",
          "Explain ACID transactions, locking, and isolation levels.",
        ],
        weekly_topics: [
          { week: 1, title: "Entity-Relationship Modeling", summary: "ER diagrams and relational translation" },
          { week: 2, title: "Normal Forms & Schema Refinement", summary: "1NF through BCNF decomposition" },
          { week: 3, title: "Indexing & Query Execution Plans", summary: "B+ trees and hash indexing" },
        ],
      },
      {
        id: "88888888-8888-4888-8888-888888888803",
        institution_id: DEMO_INST_ID,
        subject_id: SUBJ_ENT_ID,
        class_id: CLASS_BBA4A_ID,
        teacher_id: teacherIds[3],
        course_title: "BBA-202: Entrepreneurship & Venture Creation",
        description:
          "Hands-on startup validation, go-to-market planning, and Entrepreneurship Day pitch preparation.",
        learning_objectives: [
          "Validate real campus and enterprise customer pain points.",
          "Build a repeatable SaaS unit economics model.",
        ],
        weekly_topics: [
          { week: 1, title: "Problem Discovery & Market Sizing", summary: "TAM/SAM/SOM and customer interviews" },
          { week: 2, title: "MVP Prototyping & Pitching", summary: "Value proposition and demo storytelling" },
        ],
      },
    ],
    { onConflict: "class_id,subject_id" }
  );

  // 7. Upload sample real files to Storage and create Study Materials
  const sampleNoteText = [
    "StudyHub Demo University — CS-301 Lecture Notes",
    "Topic: Dynamic Programming & Memoization",
    "Instructor: Dr. Ayesha Siddiqui",
    "",
    "1. Optimal Substructure: An optimal solution contains optimal solutions to subproblems.",
    "2. Overlapping Subproblems: Recursive subcalls repeat the same states.",
    "3. Top-Down (Memoization) vs Bottom-Up (Tabulation) trade-offs.",
  ].join("\n");
  const sampleStoragePath = `${DEMO_INST_ID}/${SUBJ_ALG_ID}/cs301-week3-dp-notes.txt`;
  await supabase.storage
    .from("study-materials")
    .upload(sampleStoragePath, Buffer.from(sampleNoteText, "utf8"), {
      contentType: "text/plain",
      upsert: true,
    });

  const samplePastPaperText = [
    "StudyHub Demo University — CS-305 Past Midterm Paper (2025)",
    "Time Allowed: 90 Minutes | Max Marks: 30",
    "Q1. Normalize the provided University Enrollment Relation to 3NF and BCNF.",
    "Q2. Write an indexed PostgreSQL query with Row Level Security considerations.",
  ].join("\n");
  const pastPaperPath = `${DEMO_INST_ID}/${SUBJ_DB_ID}/cs305-midterm-2025.txt`;
  await supabase.storage
    .from("study-materials")
    .upload(pastPaperPath, Buffer.from(samplePastPaperText, "utf8"), {
      contentType: "text/plain",
      upsert: true,
    });

  await supabase.from("study_materials").upsert(
    [
      {
        id: "99999999-9999-4999-8999-999999999901",
        institution_id: DEMO_INST_ID,
        subject_id: SUBJ_ALG_ID,
        class_id: CLASS_CS5A_ID,
        teacher_id: teacherIds[0],
        title: "Week 3: Dynamic Programming & Memoization Notes",
        description: "Comprehensive lecture handout covering 0/1 Knapsack, Matrix Chain Multiplication, and LCS.",
        category: "lecture_notes",
        file_path: sampleStoragePath,
        file_name: "cs301-week3-dp-notes.txt",
        file_size: Buffer.byteLength(sampleNoteText),
        mime_type: "text/plain",
        is_published: true,
      },
      {
        id: "99999999-9999-4999-8999-999999999902",
        institution_id: DEMO_INST_ID,
        subject_id: SUBJ_DB_ID,
        class_id: CLASS_CS5A_ID,
        teacher_id: teacherIds[1],
        title: "CS-305 Midterm Past Examination Paper (2025)",
        description: "Solved reference paper for SQL normalization and indexing practice.",
        category: "past_paper",
        file_path: pastPaperPath,
        file_name: "cs305-midterm-2025.txt",
        file_size: Buffer.byteLength(samplePastPaperText),
        mime_type: "text/plain",
        is_published: true,
      },
      {
        id: "99999999-9999-4999-8999-999999999903",
        institution_id: DEMO_INST_ID,
        subject_id: SUBJ_NET_ID,
        class_id: CLASS_CS5A_ID,
        teacher_id: teacherIds[2],
        title: "TCP/IP & Congestion Control Reference Guide",
        description: "External curated reading covering RFC congestion window behavior.",
        category: "reference_link",
        external_url: "https://developer.mozilla.org/en-US/docs/Glossary/TCP",
        is_published: true,
      },
      {
        id: "99999999-9999-4999-8999-999999999904",
        institution_id: DEMO_INST_ID,
        subject_id: SUBJ_ENT_ID,
        class_id: CLASS_BBA4A_ID,
        teacher_id: teacherIds[3],
        title: "Lean Canvas & SaaS Pricing Worksheet",
        description: "Guided framework for preparing Entrepreneurship Day project pitches.",
        category: "reading_material",
        external_url: "https://en.wikipedia.org/wiki/Business_Model_Canvas",
        is_published: true,
      },
    ],
    { onConflict: "id" }
  );

  // 8. Assignments & Submissions
  const assignment1Id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01";
  const assignment2Id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02";
  const assignment3Id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03";
  await supabase.from("assignments").upsert(
    [
      {
        id: assignment1Id,
        institution_id: DEMO_INST_ID,
        subject_id: SUBJ_ALG_ID,
        class_id: CLASS_CS5A_ID,
        teacher_id: teacherIds[0],
        title: "Assignment 2: Shortest Path & Dynamic Programming",
        description:
          "Implement Dijkstra and Bellman-Ford with complexity analysis and submit a single PDF or text report.",
        due_date: "2026-12-10T23:59:00+05:00",
        max_marks: 20,
      },
      {
        id: assignment2Id,
        institution_id: DEMO_INST_ID,
        subject_id: SUBJ_DB_ID,
        class_id: CLASS_CS5A_ID,
        teacher_id: teacherIds[1],
        title: "Lab Task 3: BCNF Normalization & SQL Views",
        description:
          "Normalize the campus timetable schema to BCNF and attach your SQL migration script.",
        due_date: "2026-12-06T23:59:00+05:00",
        max_marks: 15,
      },
      {
        id: assignment3Id,
        institution_id: DEMO_INST_ID,
        subject_id: SUBJ_NET_ID,
        class_id: CLASS_CS5A_ID,
        teacher_id: teacherIds[2],
        title: "Assignment 3: Subnetting & TCP Congestion Analysis",
        description:
          "Calculate VLSM subnets for the campus topology and analyze TCP Reno vs Cubic cwnd traces.",
        due_date: "2026-12-13T23:59:00+05:00",
        max_marks: 25,
      },
    ],
    { onConflict: "id" }
  );

  const subPath = `${DEMO_INST_ID}/${assignment2Id}/${studentIds[0]}/ali-hassan-lab3.txt`;
  const subBody = "-- Ali Hassan (BSCS-5A-01)\n-- BCNF Normalized Schema Submission\nCREATE TABLE normalized_slots (id uuid PRIMARY KEY);";
  await supabase.storage
    .from("student-submissions")
    .upload(subPath, Buffer.from(subBody, "utf8"), {
      contentType: "text/plain",
      upsert: true,
    });

  await supabase.from("assignment_submissions").upsert(
    {
      institution_id: DEMO_INST_ID,
      assignment_id: assignment2Id,
      student_id: studentIds[0],
      notes: "Completed all BCNF decompositions and attached verified DDL script.",
      file_path: subPath,
      file_name: "ali-hassan-lab3.txt",
      file_size: Buffer.byteLength(subBody),
      mime_type: "text/plain",
      status: "reviewed",
      marks: 14,
      feedback: "Clean decomposition and well-structured foreign key constraints.",
      reviewed_by: teacherIds[1],
      reviewed_at: new Date().toISOString(),
    },
    { onConflict: "assignment_id,student_id" }
  );

  // 9. Announcements
  await supabase.from("announcements").upsert(
    [
      {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01",
        institution_id: DEMO_INST_ID,
        author_id: adminId,
        title: "Fall 2026 Final Examination Date Sheet Published",
        content:
          "The official Fall 2026 final examination schedule is now available. Students must bring their university ID cards 15 minutes before the scheduled start time.",
        category: "examination",
        target_scope: "institution",
      },
      {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02",
        institution_id: DEMO_INST_ID,
        author_id: adminId,
        title: "Entrepreneurship Day 2026 Project Showcase Guidelines",
        content:
          "All participating teams in Computer Science and BBA must finalize their live product demonstrations by December 7th.",
        category: "important",
        target_scope: "institution",
      },
      {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03",
        institution_id: DEMO_INST_ID,
        author_id: teacherIds[0],
        title: "CS-301 Extra Doubt-Clearing Session on Friday",
        content:
          "An optional problem-solving review covering Dynamic Programming and Graph Algorithms will be held in Room C-204 at 11:30 AM.",
        category: "academic",
        target_scope: "class",
        class_id: CLASS_CS5A_ID,
      },
    ],
    { onConflict: "id" }
  );

  // 10. Fee Notices (PKR)
  await supabase.from("fee_notices").upsert(
    [
      {
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        title: "Fall 2026 Semester Tuition & Academic Resource Fee",
        amount_pkr: 68500,
        due_date: "2026-12-12",
        payment_instructions:
          "Deposit via HBL University Challan Account #0042-79014820-03 or KuickPay voucher ID printed at the Accounts Desk.",
        target_scope: "institution",
        notes: "Late fee surcharge applies after December 12, 2026.",
      },
      {
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccc02",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        title: "Computer Science Computing Lab Maintenance Fee",
        amount_pkr: 6500,
        due_date: "2026-12-14",
        payment_instructions:
          "Payable at the Campus Finance Counter or via bank transfer mentioning your Registration Number.",
        target_scope: "department",
        department_id: DEPT_CS_ID,
        notes: "Applicable to all BS Computer Science semesters.",
      },
    ],
    { onConflict: "id" }
  );

  // 11. Exam Schedules & Events
  await supabase.from("exam_schedules").upsert(
    [
      {
        id: "66666666-6666-4666-8666-666666666601",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        exam_title: "Fall 2026 Final Examination",
        subject_id: SUBJ_ALG_ID,
        class_id: CLASS_CS5A_ID,
        exam_date: "2026-12-15",
        start_time: "09:00",
        end_time: "12:00",
        room: "Block C — Hall 201",
        instructions: "Bring student ID card. Programmable calculators are not permitted.",
      },
      {
        id: "66666666-6666-4666-8666-666666666602",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        exam_title: "Fall 2026 Final Examination",
        subject_id: SUBJ_DB_ID,
        class_id: CLASS_CS5A_ID,
        exam_date: "2026-12-18",
        start_time: "09:00",
        end_time: "12:00",
        room: "Block C — Lab 104",
        instructions: "Includes SQL schema normalization and query optimization section.",
      },
      {
        id: "66666666-6666-4666-8666-666666666603",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        exam_title: "Fall 2026 Final Examination",
        subject_id: SUBJ_OOP_ID,
        class_id: CLASS_CS3B_ID,
        exam_date: "2026-12-16",
        start_time: "14:00",
        end_time: "17:00",
        room: "Block B — Hall 102",
        instructions: "Closed book exam covering OOP design patterns.",
      },
      {
        id: "66666666-6666-4666-8666-666666666604",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        exam_title: "Fall 2026 Final Examination",
        subject_id: SUBJ_ENT_ID,
        class_id: CLASS_BBA4A_ID,
        exam_date: "2026-12-19",
        start_time: "10:00",
        end_time: "13:00",
        room: "Management Block — Room 305",
        instructions: "Case study packet will be distributed inside the examination hall.",
      },
      {
        id: "66666666-6666-4666-8666-666666666605",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        exam_title: "Fall 2026 Final Examination",
        subject_id: SUBJ_NET_ID,
        class_id: CLASS_CS5A_ID,
        exam_date: "2026-12-21",
        start_time: "09:00",
        end_time: "12:00",
        room: "Block C — Hall 202",
        instructions: "Covers OSI layers, subnetting, routing algorithms, and TCP flow control.",
      },
      {
        id: "66666666-6666-4666-8666-666666666606",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        exam_title: "Fall 2026 Final Examination",
        subject_id: SUBJ_FIN_ID,
        class_id: CLASS_BBA4A_ID,
        exam_date: "2026-12-22",
        start_time: "14:00",
        end_time: "17:00",
        room: "Management Block — Hall 101",
        instructions: "Non-programmable financial calculators are allowed.",
      },
    ],
    { onConflict: "id" }
  );

  await supabase.from("events").upsert(
    [
      {
        id: "77777777-7777-4777-8777-777777777701",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        title: "Annual Entrepreneurship & Innovation Day 2026",
        description:
          "Student venture showcase, faculty keynote talks, and live SaaS product demonstrations at the Main Auditorium.",
        event_date: "2026-12-08T10:00:00+05:00",
        end_date: "2026-12-08T16:30:00+05:00",
        location: "Main Jinnah Auditorium",
        audience: "All Students & Faculty",
      },
      {
        id: "77777777-7777-4777-8777-777777777702",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        title: "Algorithms & Systems Coding Symposium",
        description:
          "Competitive problem-solving workshop and technical seminar led by Department of Computer Science faculty.",
        event_date: "2026-12-11T14:00:00+05:00",
        end_date: "2026-12-11T17:00:00+05:00",
        location: "CS Innovation Lab — Block C",
        audience: "Computer Science Students",
      },
      {
        id: "77777777-7777-4777-8777-777777777703",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        title: "Fall Semester Academic Advising & Registration Briefing",
        description:
          "Orientation session covering course registration timelines, credit policies, and academic calendar updates.",
        event_date: "2026-12-22T11:00:00+05:00",
        end_date: "2026-12-22T12:30:00+05:00",
        location: "Central Seminar Hall",
        audience: "All Students",
      },
      {
        id: "77777777-7777-4777-8777-777777777704",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        title: "Database Architecture & Cloud Security Workshop",
        description:
          "Hands-on technical session on PostgreSQL Row Level Security, indexing strategies, and multi-tenant SaaS design.",
        event_date: "2026-12-14T11:00:00+05:00",
        end_date: "2026-12-14T13:30:00+05:00",
        location: "Seminar Hall B — Block C",
        audience: "BSCS Semester 3 & 5",
      },
      {
        id: "77777777-7777-4777-8777-777777777705",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        title: "Campus Tech Career & Internship Fair 2026",
        description:
          "Meet partner software houses, engineering leads, and startup founders for summer 2027 internships and graduate roles.",
        event_date: "2026-12-24T09:30:00+05:00",
        end_date: "2026-12-24T16:00:00+05:00",
        location: "University Exhibition Ground",
        audience: "All Students & Graduating Batches",
      },
      {
        id: "77777777-7777-4777-8777-777777777706",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        title: "Spring 2027 Semester Orientation & Calendar Kickoff",
        description:
          "Pre-semester briefing covering key Spring 2027 milestones, lab allocations, and student society enrollments.",
        event_date: "2026-12-29T10:00:00+05:00",
        end_date: "2026-12-29T12:00:00+05:00",
        location: "Main Jinnah Auditorium",
        audience: "All Students & Faculty",
      },
    ],
    { onConflict: "id" }
  );

  // 12. Weekly Class Timetable
  await supabase.from("class_timetables").upsert(
    [
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd01",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_CS5A_ID,
        subject_id: SUBJ_ALG_ID,
        teacher_id: teacherIds[0],
        day_of_week: 1,
        start_time: "09:00",
        end_time: "10:30",
        classroom: "Block C — Room 204",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd06",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_CS5A_ID,
        subject_id: SUBJ_DB_ID,
        teacher_id: teacherIds[1],
        day_of_week: 1,
        start_time: "11:00",
        end_time: "12:30",
        classroom: "Block C — Room 201",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd07",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_CS5A_ID,
        subject_id: SUBJ_NET_ID,
        teacher_id: teacherIds[2],
        day_of_week: 2,
        start_time: "09:00",
        end_time: "10:30",
        classroom: "Block C — Room 208",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd02",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_CS5A_ID,
        subject_id: SUBJ_DB_ID,
        teacher_id: teacherIds[1],
        day_of_week: 2,
        start_time: "11:00",
        end_time: "12:30",
        classroom: "Block C — Lab 104",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd03",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_CS5A_ID,
        subject_id: SUBJ_NET_ID,
        teacher_id: teacherIds[2],
        day_of_week: 3,
        start_time: "09:30",
        end_time: "11:00",
        classroom: "Networking Lab — Block C",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd08",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_CS5A_ID,
        subject_id: SUBJ_ALG_ID,
        teacher_id: teacherIds[0],
        day_of_week: 3,
        start_time: "14:00",
        end_time: "15:30",
        classroom: "Block C — Room 204",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd04",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_CS5A_ID,
        subject_id: SUBJ_ALG_ID,
        teacher_id: teacherIds[0],
        day_of_week: 4,
        start_time: "09:00",
        end_time: "10:30",
        classroom: "Block C — Room 204",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd09",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_CS5A_ID,
        subject_id: SUBJ_DB_ID,
        teacher_id: teacherIds[1],
        day_of_week: 4,
        start_time: "11:30",
        end_time: "13:00",
        classroom: "Block C — Room 201",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd10",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_CS5A_ID,
        subject_id: SUBJ_NET_ID,
        teacher_id: teacherIds[2],
        day_of_week: 5,
        start_time: "09:00",
        end_time: "10:30",
        classroom: "Block C — Room 208",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd11",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_CS5A_ID,
        subject_id: SUBJ_DB_ID,
        teacher_id: teacherIds[1],
        day_of_week: 5,
        start_time: "11:00",
        end_time: "12:30",
        classroom: "Block C — Lab 104",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd12",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_CS3B_ID,
        subject_id: SUBJ_OOP_ID,
        teacher_id: teacherIds[0],
        day_of_week: 2,
        start_time: "13:30",
        end_time: "15:00",
        classroom: "Block B — Lab 102",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd05",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_BBA4A_ID,
        subject_id: SUBJ_ENT_ID,
        teacher_id: teacherIds[3],
        day_of_week: 2,
        start_time: "10:00",
        end_time: "11:30",
        classroom: "Management Block — Room 302",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd13",
        institution_id: DEMO_INST_ID,
        class_id: CLASS_BBA4A_ID,
        subject_id: SUBJ_FIN_ID,
        teacher_id: teacherIds[4],
        day_of_week: 4,
        start_time: "10:00",
        end_time: "11:30",
        classroom: "Management Block — Room 305",
      },
    ],
    { onConflict: "id" }
  );

  // 13. Subject Q&A
  const question1Id = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeee01";
  await supabase.from("subject_questions").upsert(
    {
      id: question1Id,
      institution_id: DEMO_INST_ID,
      subject_id: SUBJ_ALG_ID,
      class_id: CLASS_CS5A_ID,
      student_id: studentIds[0],
      title: "Space optimization in Bottom-Up 0/1 Knapsack",
      body: "In Week 3 notes, can we reduce the 2D DP table O(nW) down to a single 1D array O(W) if we iterate capacity backwards?",
      is_resolved: true,
    },
    { onConflict: "id" }
  );
  await supabase.from("question_replies").upsert(
    {
      id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
      institution_id: DEMO_INST_ID,
      question_id: question1Id,
      author_id: teacherIds[0],
      body: "Yes! Iterating capacity w from W down to weight[i] guarantees each item is used at most once while cutting memory to O(W).",
    },
    { onConflict: "id" }
  );

  // 14. Notifications
  await supabase.from("notifications").upsert(
    [
      {
        id: "12121212-1212-4121-8121-121212121201",
        institution_id: DEMO_INST_ID,
        created_by: teacherIds[0],
        type: "study_material",
        title: "New Study Material: Dynamic Programming Notes",
        message: "Dr. Ayesha Siddiqui uploaded Week 3 Dynamic Programming notes for CS-301.",
        link_url: "/student/materials",
        target_scope: "class",
        class_id: CLASS_CS5A_ID,
      },
      {
        id: "12121212-1212-4121-8121-121212121202",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        type: "fee_notice",
        title: "Fee Reminder: Fall 2026 Tuition Fee (PKR 68,500)",
        message: "Tuition fee challan due by December 12, 2026. View payment instructions.",
        link_url: "/student/notifications",
        target_scope: "institution",
      },
      {
        id: "12121212-1212-4121-8121-121212121203",
        institution_id: DEMO_INST_ID,
        created_by: adminId,
        type: "exam_schedule",
        title: "Fall 2026 Final Exam Date Sheet Published",
        message: "CS-301 and CS-305 examination dates and rooms have been posted.",
        link_url: "/student/calendar",
        target_scope: "class",
        class_id: CLASS_CS5A_ID,
      },
    ],
    { onConflict: "id" }
  );

  console.log("StudyHub Demo University seeded successfully.");
}

main().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
