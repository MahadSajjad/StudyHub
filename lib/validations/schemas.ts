import { z } from "zod";

export const registerInstitutionSchema = z
  .object({
    institutionName: z
      .string()
      .trim()
      .min(3, "Institution name must be at least 3 characters")
      .max(140, "Institution name is too long"),
    institutionType: z.enum([
      "University",
      "College",
      "Institute",
      "Polytechnic",
      "School",
    ]),
    officialEmail: z
      .string()
      .trim()
      .email("Enter a valid official email address")
      .toLowerCase(),
    contactPerson: z
      .string()
      .trim()
      .min(2, "Contact person name is required")
      .max(100),
    phone: z
      .string()
      .trim()
      .min(7, "Enter a valid phone number")
      .max(30),
    city: z.string().trim().min(2, "City is required").max(80),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

export const updatePasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const departmentSchema = z.object({
  name: z.string().trim().min(2, "Department name is required").max(120),
  code: z
    .string()
    .trim()
    .min(2, "Code is required")
    .max(16)
    .transform((v) => v.toUpperCase()),
  description: z.string().trim().max(500).optional().nullable(),
});

export const programSchema = z.object({
  departmentId: z.string().uuid("Select a valid department"),
  name: z.string().trim().min(2, "Program name is required").max(140),
  code: z
    .string()
    .trim()
    .min(2, "Program code is required")
    .max(20)
    .transform((v) => v.toUpperCase()),
  durationSemesters: z.coerce.number().int().min(1).max(16),
});

export const classSchema = z.object({
  departmentId: z.string().uuid("Select a department"),
  programId: z.string().uuid().optional().nullable().or(z.literal("")),
  name: z.string().trim().min(3, "Class name is required").max(150),
  semester: z.string().trim().min(1, "Semester is required").max(50),
  section: z.string().trim().min(1, "Section is required").max(30),
  academicYear: z.string().trim().min(4, "Academic year is required").max(30),
  isActive: z.boolean().default(true),
});

export const subjectSchema = z.object({
  departmentId: z.string().uuid("Select a department"),
  code: z
    .string()
    .trim()
    .min(2, "Subject code is required")
    .max(24)
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2, "Subject name is required").max(150),
  creditHours: z.coerce.number().int().min(1).max(10),
  description: z.string().trim().max(600).optional().nullable(),
});

export const createMemberSchema = z.object({
  role: z.enum(["teacher", "student"]),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Enter a valid email").toLowerCase(),
  phone: z.string().trim().max(30).optional().nullable(),
  departmentId: z.string().uuid().optional().nullable().or(z.literal("")),
  registrationNumber: z.string().trim().max(50).optional().nullable(),
  rollNumber: z.string().trim().max(50).optional().nullable(),
  semester: z.string().trim().max(40).optional().nullable(),
  classId: z.string().uuid().optional().nullable().or(z.literal("")),
  subjectId: z.string().uuid().optional().nullable().or(z.literal("")),
  employeeId: z.string().trim().max(50).optional().nullable(),
  designation: z.string().trim().max(80).optional().nullable(),
  provisioningMode: z.enum(["invite", "password"]).default("password"),
  temporaryPassword: z.string().min(8).max(72).optional().or(z.literal("")),
});

export const updateMemberSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().nullable(),
  departmentId: z.string().uuid().optional().nullable().or(z.literal("")),
  status: z.enum(["active", "inactive"]),
  registrationNumber: z.string().trim().max(50).optional().nullable(),
  rollNumber: z.string().trim().max(50).optional().nullable(),
  semester: z.string().trim().max(40).optional().nullable(),
  employeeId: z.string().trim().max(50).optional().nullable(),
  designation: z.string().trim().max(80).optional().nullable(),
  classId: z.string().uuid().optional().nullable().or(z.literal("")),
});

export const teacherAssignmentSchema = z.object({
  teacherId: z.string().uuid("Select a teacher"),
  classId: z.string().uuid("Select a class"),
  subjectId: z.string().uuid("Select a subject"),
});

export const studentEnrollmentSchema = z.object({
  studentId: z.string().uuid("Select a student"),
  classId: z.string().uuid("Select a class"),
});

export const announcementSchema = z
  .object({
    title: z.string().trim().min(3, "Title is required").max(180),
    content: z.string().trim().min(5, "Content is required").max(5000),
    category: z.enum(["general", "academic", "important", "holiday", "examination"]),
    targetScope: z.enum(["institution", "department", "class"]),
    departmentId: z.string().uuid().optional().nullable().or(z.literal("")),
    classId: z.string().uuid().optional().nullable().or(z.literal("")),
  })
  .refine(
    (d) => {
      if (d.targetScope === "department") return Boolean(d.departmentId);
      if (d.targetScope === "class") return Boolean(d.classId);
      return true;
    },
    { message: "Select a target department or class", path: ["targetScope"] }
  );

export const feeNoticeSchema = z
  .object({
    title: z.string().trim().min(3, "Title is required").max(180),
    amountPkr: z.coerce.number().min(0, "Amount must be 0 or higher"),
    dueDate: z.string().min(1, "Due date is required"),
    paymentInstructions: z
      .string()
      .trim()
      .min(5, "Payment instructions are required")
      .max(2000),
    targetScope: z.enum(["institution", "department", "class"]),
    departmentId: z.string().uuid().optional().nullable().or(z.literal("")),
    classId: z.string().uuid().optional().nullable().or(z.literal("")),
    notes: z.string().trim().max(1500).optional().nullable(),
  })
  .refine(
    (d) => {
      if (d.targetScope === "department") return Boolean(d.departmentId);
      if (d.targetScope === "class") return Boolean(d.classId);
      return true;
    },
    { message: "Select a target department or class", path: ["targetScope"] }
  );

export const examScheduleSchema = z
  .object({
    examTitle: z.string().trim().min(3, "Exam title is required").max(180),
    subjectId: z.string().uuid("Select a subject"),
    classId: z.string().uuid("Select a class"),
    examDate: z.string().min(1, "Exam date is required"),
    startTime: z.string().min(1, "Start time is required"),
    endTime: z.string().min(1, "End time is required"),
    room: z.string().trim().min(1, "Room is required").max(100),
    instructions: z.string().trim().max(1500).optional().nullable(),
  })
  .refine((d) => d.endTime > d.startTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export const timetableSchema = z
  .object({
    classId: z.string().uuid("Select a class"),
    subjectId: z.string().uuid("Select a subject"),
    teacherId: z.string().uuid("Select a teacher"),
    dayOfWeek: z.coerce.number().int().min(1).max(7),
    startTime: z.string().min(1, "Start time is required"),
    endTime: z.string().min(1, "End time is required"),
    classroom: z.string().trim().min(1, "Classroom is required").max(100),
  })
  .refine((d) => d.endTime > d.startTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export const eventSchema = z.object({
  title: z.string().trim().min(3, "Event title is required").max(180),
  description: z.string().trim().min(5, "Description is required").max(3000),
  eventDate: z.string().min(1, "Event date and time is required"),
  endDate: z.string().optional().nullable().or(z.literal("")),
  location: z.string().trim().min(2, "Location is required").max(150),
  audience: z.string().trim().min(2, "Audience is required").max(120),
});

export const courseOutlineSchema = z.object({
  subjectId: z.string().uuid("Select a subject"),
  classId: z.string().uuid("Select a class"),
  courseTitle: z.string().trim().min(3, "Course title is required").max(180),
  description: z.string().trim().max(2500).optional().nullable(),
  learningObjectives: z.array(z.string().trim().min(1)).default([]),
  weeklyTopics: z
    .array(
      z.object({
        week: z.coerce.number().int().min(1).max(52),
        title: z.string().trim().min(1),
        summary: z.string().trim().default(""),
      })
    )
    .default([]),
});

export const studyMaterialSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2, "Title is required").max(180),
  description: z.string().trim().max(2000).optional().nullable(),
  subjectId: z.string().uuid("Select a subject"),
  classId: z.string().uuid("Select a class"),
  category: z.enum([
    "lecture_notes",
    "pdf",
    "presentation",
    "document",
    "reference_link",
    "reading_material",
    "past_paper",
  ]),
  externalUrl: z
    .string()
    .trim()
    .url("Enter a valid URL starting with https://")
    .optional()
    .nullable()
    .or(z.literal("")),
  isPublished: z.boolean().default(true),
});

export const assignmentSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(180),
  description: z.string().trim().min(5, "Description is required").max(3000),
  subjectId: z.string().uuid("Select a subject"),
  classId: z.string().uuid("Select a class"),
  dueDate: z.string().min(1, "Due date is required"),
  maxMarks: z.coerce.number().min(0).max(1000).optional().nullable(),
});

export const reviewSubmissionSchema = z.object({
  submissionId: z.string().uuid(),
  marks: z.coerce.number().min(0).max(1000).optional().nullable(),
  feedback: z.string().trim().max(2000).optional().nullable(),
});

export const subjectQuestionSchema = z.object({
  subjectId: z.string().uuid("Select a subject"),
  classId: z.string().uuid("Select a class"),
  title: z.string().trim().min(4, "Question title is required").max(180),
  body: z.string().trim().min(5, "Question details are required").max(3000),
});

export const questionReplySchema = z.object({
  questionId: z.string().uuid(),
  body: z.string().trim().min(2, "Reply cannot be empty").max(3000),
});

export const institutionSettingsSchema = z.object({
  name: z.string().trim().min(3).max(140),
  type: z.enum(["University", "College", "Institute", "Polytechnic", "School"]),
  officialEmail: z.string().trim().email().toLowerCase(),
  contactPerson: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().max(250).optional().nullable(),
  website: z
    .string()
    .trim()
    .url("Enter a valid URL")
    .optional()
    .nullable()
    .or(z.literal("")),
  description: z.string().trim().max(1000).optional().nullable(),
});

export const studentProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().nullable(),
  bio: z.string().trim().max(600).optional().nullable(),
});
