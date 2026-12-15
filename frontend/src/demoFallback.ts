export const DEMO_DASHBOARD = {
  student_name: "Satyam Kumar",
  program: "B.Tech AI & ML · Sandip University",
  semester: 2,
  overall_attendance_pct: 89.4,
  sgpa: 9.12,
  courses: [
    { id: 1, code: "AIML101", name: "Foundations of AI & RAG", credits: 4, attended_classes: 28, total_classes: 30, attendance_pct: 93.3, grade_points: 9.5 },
    { id: 2, code: "CS104", name: "Data Structures & Algorithms", credits: 4, attended_classes: 26, total_classes: 30, attendance_pct: 86.7, grade_points: 9.0 },
    { id: 3, code: "ML108", name: "Linear Algebra & Optimization", credits: 3, attended_classes: 22, total_classes: 25, attendance_pct: 88.0, grade_points: 8.9 },
  ],
  timetable: [
    { id: 1, day: "Mon", time_range: "09:30 - 10:30", course_code: "AIML101", room: "AI-Lab 204", instructor: "Prof. Kulkarni" },
    { id: 2, day: "Tue", time_range: "11:00 - 12:00", course_code: "CS104", room: "Block-C 108", instructor: "Prof. Deshmukh" },
    { id: 3, day: "Wed", time_range: "14:00 - 15:00", course_code: "ML108", room: "Block-A 302", instructor: "Dr. Patil" },
  ],
  assignments: [
    { id: 1, course_code: "AIML101", title: "Hybrid BM25 + Dense RRF Retriever", due_date: "2026-12-20", completed: false },
    { id: 2, course_code: "CS104", title: "AVL & Red-Black Tree Rotations", due_date: "2026-12-22", completed: true },
  ],
};

export const DEMO_CATALOG = [
  { item_id: "canteen-1", name: "Masala Chai + Samosa Combo", category: "Canteen", price_inr: 45 },
  { item_id: "canteen-2", name: "Cold Coffee + Veg Sandwich", category: "Canteen", price_inr: 85 },
  { item_id: "store-1", name: "Lab Record Spiral Binding", category: "Campus Store", price_inr: 60 },
];

export const DEMO_ORDERS = [
  { id: 101, student_name: "Satyam Kumar", delivery_point: "Hostel Block B · Room 312", total_inr: 85, status: "PREPARING" },
];

export const DEMO_PRINT_JOBS = [
  { id: 201, filename: "OS_Unit3_Revision_Notes.pdf", pages: 14, copies: 1, color_mode: "bw", cost_inr: 28, status: "READY_FOR_PICKUP" },
];

export function runDemoRagQuery(query: string, mode: string) {
  return {
    query,
    mode,
    answer: `Grounded (${mode.toUpperCase()}): Reciprocal Rank Fusion (RRF) merges BM25 lexical rankings and dense cosine similarity rankings using score = sum(1 / (60 + rank_i)), ensuring exact keyword matches and semantic paraphrases both surface in top-k citations [Hybrid_RAG_Notes.pdf p.14].`,
    model_used: "browser-standalone-demo (Ollama offline)",
    latency_ms: 4.2,
    citations: [
      { source: "Hybrid_RAG_Notes.pdf", page: 14, snippet: "RRF k=60 smooths rank outliers between sparse BM25Plus and dense embeddings.", rrf_score: 0.0328 },
      { source: "AIML101_Syllabus.md", page: 3, snippet: "Unit 3 covers chunk overlap tuning, metadata filtering, and grounded citation extraction.", rrf_score: 0.0311 },
    ],
  };
}

export function runDemoSchemes(state: string, category: string, income: number, cgpa: number) {
  return [
    {
      scheme_id: "nsp-merit",
      name: "Central Sector Scholarship (NSP)",
      provider: "Ministry of Education, Govt. of India",
      benefit: "₹12,000 – ₹20,000 / year",
      match_score: cgpa >= 8.0 && income <= 450000 ? 0.96 : 0.72,
      reasons: [`CGPA ${cgpa} meets >= 8.0 merit cutoff`, `Family income ₹${income.toLocaleString("en-IN")} within ₹4.5L cap`],
      required_documents: ["Aadhaar Card", "12th Marksheet", "Income Certificate", "Bonafide Certificate"],
      application_steps: ["Register on scholarships.gov.in", "Upload institution verification", "Lock & submit before deadline"],
      official_portal: "https://scholarships.gov.in",
    },
    {
      scheme_id: "state-ebc",
      name: `${state} ${category} Tuition Fee Reimbursement`,
      provider: `Govt. of ${state} Higher & Technical Education`,
      benefit: "Up to 50% Tuition Fee Waiver",
      match_score: income <= 800000 ? 0.91 : 0.65,
      reasons: [`Domicile state matched (${state})`, `Category ${category} eligible under MahaDBT / State Portal`],
      required_documents: ["Domicile Certificate", "Fee Receipt", "Ration Card / Income Proof"],
      application_steps: ["Log in to State DBT Portal", "Link Aadhaar-seeded bank account", "Submit CAP allotment letter"],
      official_portal: "https://mahadbt.maharashtra.gov.in",
    },
  ];
}
