export const DEMO_DASHBOARD = {
  student_name: "Satyam Kumar",
  program: "B.Tech AI & ML · Sandip University, Nashik",
  semester: 2,
  overall_attendance_pct: 89.4,
  sgpa: 9.12,
  courses: [
    { id: 1, code: "AIML101", name: "Machine Learning & Hybrid RAG", credits: 4, attended_classes: 28, total_classes: 30, attendance_pct: 93.3, grade_points: 9.5 },
    { id: 2, code: "CS104", name: "Data Structures & Algorithms", credits: 4, attended_classes: 23, total_classes: 30, attendance_pct: 76.7, grade_points: 9.0 },
    { id: 3, code: "OS202", name: "Operating Systems", credits: 3, attended_classes: 17, total_classes: 25, attendance_pct: 68.0, grade_points: 8.5 },
    { id: 4, code: "ML108", name: "Linear Algebra & Optimization", credits: 3, attended_classes: 22, total_classes: 25, attendance_pct: 88.0, grade_points: 9.2 },
  ],
  timetable: [
    { id: 1, day: "Mon", time_range: "09:30 - 10:30", course_code: "AIML101", room: "AI-Lab 204", instructor: "Prof. Kulkarni" },
    { id: 2, day: "Tue", time_range: "11:00 - 12:00", course_code: "CS104", room: "Block-C 108", instructor: "Prof. Deshmukh" },
    { id: 3, day: "Wed", time_range: "14:00 - 15:00", course_code: "OS202", room: "Block-B 210", instructor: "Prof. Joshi" },
    { id: 4, day: "Thu", time_range: "10:30 - 11:30", course_code: "ML108", room: "Block-A 302", instructor: "Dr. Patil" },
  ],
  assignments: [
    { id: 1, course_code: "AIML101", title: "Hybrid BM25 + Dense RRF Retriever", due_date: "2026-12-20", completed: false },
    { id: 2, course_code: "CS104", title: "AVL & Red-Black Tree Rotations", due_date: "2026-12-22", completed: true },
    { id: 3, course_code: "OS202", title: "Banker's Algorithm Deadlock Simulator", due_date: "2026-12-25", completed: false },
  ],
};

export const EXAM_COUNTDOWNS = [
  { code: "AIML101", title: "Machine Learning Mid-Sem", daysLeft: 6, hall: "Main Audi-1" },
  { code: "CS104", title: "Data Structures Practical", daysLeft: 9, hall: "CS-Lab 3" },
  { code: "OS202", title: "Operating Systems End-Sem", daysLeft: 14, hall: "Block-B 102" },
];

export const SUBJECT_RAG_DOCS: Record<string, { label: string; sampleQuery: string; bm25: number; dense: number; rrf: number; answer: string; source: string; page: number; snippet: string }> = {
  "Machine Learning": {
    label: "Machine Learning",
    sampleQuery: "How does Reciprocal Rank Fusion combine BM25 and Dense search?",
    bm25: 0.86,
    dense: 0.92,
    rrf: 0.95,
    answer: "Grounded (Machine Learning): Reciprocal Rank Fusion (RRF) merges BM25 lexical rankings and dense cosine similarity rankings using score = sum(1 / (60 + rank_i)), ensuring exact technical terms and semantic paraphrases both rank in top-k citations [ML_Hybrid_RAG.pdf p.14].",
    source: "ML_Hybrid_RAG.pdf",
    page: 14,
    snippet: "RRF k=60 smooths rank outliers between sparse BM25Plus and dense vector cosine similarity.",
  },
  "Data Structures": {
    label: "Data Structures",
    sampleQuery: "Compare AVL Tree vs Red-Black Tree rotations and lookup complexity",
    bm25: 0.83,
    dense: 0.89,
    rrf: 0.93,
    answer: "Grounded (Data Structures): Both AVL and Red-Black trees guarantee O(log n) search, insert, and delete. AVL trees maintain stricter height balance (|bf| <= 1) for faster lookups, while Red-Black trees perform fewer rotations on frequent insertions [CS104_Trees.pdf p.8].",
    source: "CS104_Trees.pdf",
    page: 8,
    snippet: "AVL strictly bounds balance factor to {-1, 0, +1}; Red-Black bounds longest path <= 2x shortest path.",
  },
  "Operating Systems": {
    label: "Operating Systems",
    sampleQuery: "Explain Coffman deadlock conditions and Banker's Algorithm",
    bm25: 0.88,
    dense: 0.91,
    rrf: 0.96,
    answer: "Grounded (Operating Systems): Deadlock requires Mutual Exclusion, Hold & Wait, No Preemption, and Circular Wait. Banker's Algorithm avoids deadlock by verifying a safe execution sequence before granting resource requests [OS_Unit3.pdf p.19].",
    source: "OS_Unit3.pdf",
    page: 19,
    snippet: "A system is in a safe state if Need[i] <= Work exists for every remaining process in sequence.",
  },
  "Linear Algebra": {
    label: "Linear Algebra",
    sampleQuery: "How does Singular Value Decomposition (SVD) power low-rank LoRA adapters?",
    bm25: 0.81,
    dense: 0.9,
    rrf: 0.92,
    answer: "Grounded (Linear Algebra): SVD decomposes matrix W into U * Sigma * V^T. Low-rank adaptation (LoRA) freezes W and learns deltaW = B * A with rank r << min(d, k), reducing trainable parameters by >90% [LA_SVD_Notes.pdf p.11].",
    source: "LA_SVD_Notes.pdf",
    page: 11,
    snippet: "Truncated SVD preserves top-r singular values capturing maximum Frobenius norm energy.",
  },
};

export const DEMO_CATALOG = [
  { item_id: "canteen-1", name: "Masala Chai + Samosa Combo", category: "Canteen", price_inr: 45 },
  { item_id: "canteen-2", name: "Cold Coffee + Veg Sandwich", category: "Canteen", price_inr: 85 },
  { item_id: "night-1", name: "Night-Mess Maggi + Omelette", category: "Night Mess", price_inr: 65 },
  { item_id: "store-1", name: "Lab Record Spiral Binding", category: "Campus Store", price_inr: 60 },
];

export const DEMO_ORDERS = [
  { id: 101, student_name: "Satyam Kumar", delivery_point: "Hostel Block B · Room 312", total_inr: 85, status: "PREPARING" },
];

export const DEMO_PRINT_JOBS = [
  { id: 201, filename: "OS_Unit3_Revision_Notes.pdf", pages: 14, copies: 1, color_mode: "bw", cost_inr: 28, status: "READY_FOR_PICKUP", token: "PRT-4821" },
];

export function runDemoSchemes(state: string, category: string, income: number, cgpa: number, gender: string) {
  return [
    {
      scheme_id: "mahadbt-ebc",
      name: "Maharashtra MahaDBT Rajarshi Chhatrapati Shahu Maharaj (EBC)",
      provider: "Govt. of Maharashtra DBT Portal",
      benefit: "50% Tuition + Exam Fee Reimbursement",
      match_score: state === "Maharashtra" && income <= 800000 ? 0.96 : 0.62,
      reasons: [`State: ${state}`, `Family income ₹${income.toLocaleString("en-IN")} <= ₹8,00,000 cap`],
      required_documents: ["MahaDBT Domicile", "CAP Allotment Letter", "Income Certificate", "Fee Receipt"],
      application_steps: ["Register on mahadbt.maharashtra.gov.in", "Verify Aadhaar DBT seeding", "Submit institute bonafide"],
      official_portal: "https://mahadbt.maharashtra.gov.in",
    },
    {
      scheme_id: "bihar-mnssby",
      name: "Bihar Student Credit Card (MNSSBY)",
      provider: "Govt. of Bihar Education Finance Corp",
      benefit: "Up to ₹4,00,000 Education Loan @ 4% (1% Female/PwD)",
      match_score: state === "Bihar" ? 0.97 : 0.68,
      reasons: [`Covers NAAC/AICTE B.Tech tuition, hostel & laptop`, `Interest concession for ${gender}`],
      required_documents: ["10th/12th Marksheet", "Bihar Residence Proof", "University Bonafide & Fee Structure", "PAN & Aadhaar"],
      application_steps: ["Apply on 7nishchay-yuvaupmission.bihar.gov.in", "Attend DRCC document verification", "Sign loan sanction agreement"],
      official_portal: "https://www.7nishchay-yuvaupmission.bihar.gov.in",
    },
    {
      scheme_id: "nsp-central",
      name: "NSP Central Sector Scheme of Scholarship",
      provider: "Ministry of Education, Govt. of India",
      benefit: "₹12,000 – ₹20,000 / year Direct Benefit Transfer",
      match_score: cgpa >= 8.0 && income <= 450000 ? 0.94 : 0.66,
      reasons: [`CGPA ${cgpa} meets >= 8.0 merit threshold`, `Income ₹${income.toLocaleString("en-IN")} vs ₹4.5L limit`],
      required_documents: ["Aadhaar Card", "12th Board Merit Certificate", "Income Certificate", "Bank Passbook"],
      application_steps: ["Create OTR on scholarships.gov.in", "Upload institution verification", "Submit before closing date"],
      official_portal: "https://scholarships.gov.in",
    },
    {
      scheme_id: "aicte-pragati",
      name: "AICTE Pragati / Saksham Scholarship",
      provider: "All India Council for Technical Education",
      benefit: "₹50,000 / year for Technical Degree Students",
      match_score: gender === "Female" && income <= 800000 ? 0.95 : 0.58,
      reasons: [`AICTE-approved B.Tech program`, `Category ${category} & income ₹${income.toLocaleString("en-IN")}`],
      required_documents: ["AICTE Admission Proof", "Tuition Fee Receipt", "Income Certificate", "Declaration Form"],
      application_steps: ["Select AICTE scheme on NSP portal", "Upload Head of Institution attestation", "Track disbursement status"],
      official_portal: "https://www.aicte-india.org/schemes/students-development-schemes",
    },
  ];
}
