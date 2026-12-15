import { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Printer,
  Search,
  ShoppingBag,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  DEMO_CATALOG,
  DEMO_DASHBOARD,
  DEMO_ORDERS,
  DEMO_PRINT_JOBS,
  runDemoRagQuery,
  runDemoSchemes,
} from "./demoFallback";

type Tab = "erp" | "rag" | "commerce" | "schemes";

interface Course {
  id: number;
  code: string;
  name: string;
  credits: number;
  attended_classes: number;
  total_classes: number;
  attendance_pct: number;
  grade_points: number;
}

interface TimetableSlot {
  id: number;
  day: string;
  time_range: string;
  course_code: string;
  room: string;
  instructor: string;
}

interface Assignment {
  id: number;
  course_code: string;
  title: string;
  due_date: string;
  completed: boolean;
}

interface Dashboard {
  student_name: string;
  program: string;
  semester: number;
  overall_attendance_pct: number;
  sgpa: number;
  courses: Course[];
  timetable: TimetableSlot[];
  assignments: Assignment[];
}

interface Citation {
  source: string;
  page: number;
  snippet: string;
  rrf_score: number;
}

interface RagResponse {
  query: string;
  mode: string;
  answer: string;
  model_used: string;
  latency_ms: number;
  citations: Citation[];
}

interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  source: string;
  page: number;
}

interface CatalogItem {
  item_id: string;
  name: string;
  category: string;
  price_inr: number;
}

interface Order {
  id: number;
  student_name: string;
  delivery_point: string;
  total_inr: number;
  status: string;
}

interface PrintJob {
  id: number;
  filename: string;
  pages: number;
  copies: number;
  color_mode: string;
  cost_inr: number;
  status: string;
}

interface SchemeMatch {
  scheme_id: string;
  name: string;
  provider: string;
  benefit: string;
  match_score: number;
  reasons: string[];
  required_documents: string[];
  application_steps: string[];
  official_portal: string;
}

export default function App() {
  const [tab, setTab] = useState<Tab>("erp");
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);

  // RAG state
  const [ragQuery, setRagQuery] = useState("How does Reciprocal Rank Fusion combine BM25 and Dense search?");
  const [ragMode, setRagMode] = useState<"hybrid" | "bm25" | "dense">("hybrid");
  const [ragResult, setRagResult] = useState<RagResponse | null>(null);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [uploadStatus, setUploadStatus] = useState("");

  // Commerce state
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [printJobs, setPrintJobs] = useState<PrintJob[]>([]);

  // Scholarship state
  const [stateName, setStateName] = useState("Maharashtra");
  const [category, setCategory] = useState("EWS");
  const [income, setIncome] = useState(320000);
  const [cgpa, setCgpa] = useState(8.8);
  const [gender, setGender] = useState("Male");
  const [schemes, setSchemes] = useState<SchemeMatch[]>([]);

  const loadErp = async () => {
    try {
      const res = await fetch("/api/v1/erp/dashboard");
      if (res.ok) {
        setDashboard(await res.json());
        return;
      }
    } catch {
      // Static GitHub Pages / Capacitor fallback
    }
    setDashboard((prev) => prev ?? DEMO_DASHBOARD);
  };

  const loadCommerce = async () => {
    try {
      const [cat, ord, prn] = await Promise.all([
        fetch("/api/v1/commerce/catalog"),
        fetch("/api/v1/commerce/orders"),
        fetch("/api/v1/commerce/print-jobs"),
      ]);
      if (cat.ok && ord.ok && prn.ok) {
        setCatalog(await cat.json());
        setOrders(await ord.json());
        setPrintJobs(await prn.json());
        return;
      }
    } catch {
      // Static GitHub Pages / Capacitor fallback
    }
    setCatalog((prev) => (prev.length ? prev : DEMO_CATALOG));
    setOrders((prev) => (prev.length ? prev : DEMO_ORDERS));
    setPrintJobs((prev) => (prev.length ? prev : DEMO_PRINT_JOBS));
  };

  useEffect(() => {
    loadErp();
    loadCommerce();
  }, []);

  const toggleAssignment = async (id: number) => {
    try {
      const res = await fetch(`/api/v1/erp/assignments/${id}/toggle`, { method: "PATCH" });
      if (res.ok) {
        loadErp();
        return;
      }
    } catch {
      // Local demo toggle
    }
    setDashboard((prev) =>
      prev
        ? {
            ...prev,
            assignments: prev.assignments.map((a) => (a.id === id ? { ...a, completed: !a.completed } : a)),
          }
        : prev,
    );
  };

  const runRagQuery = async () => {
    try {
      const res = await fetch("/api/v1/rag/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: ragQuery, mode: ragMode, top_k: 3 }),
      });
      if (res.ok) {
        setRagResult(await res.json());
        return;
      }
    } catch {
      // Standalone demo fallback
    }
    setRagResult(runDemoRagQuery(ragQuery, ragMode));
  };

  const runQuiz = async () => {
    try {
      const res = await fetch(`/api/v1/rag/quiz?topic=${encodeURIComponent(ragQuery)}&count=2`);
      if (res.ok) {
        const data = await res.json();
        setQuiz(data.questions);
        return;
      }
    } catch {
      // Standalone demo fallback
    }
    setQuiz([
      {
        question: "Why does Reciprocal Rank Fusion (RRF) use k=60 in Hybrid RAG?",
        options: [
          "To smooth rank differences between BM25 and dense cosine scores",
          "To compress embeddings to 60 dimensions",
          "To limit SQLite rows to 60",
        ],
        correct_index: 0,
        source: "Hybrid_RAG_Notes.pdf",
        page: 14,
      },
    ]);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/v1/rag/ingest", { method: "POST", body: form });
      if (res.ok) {
        const d = await res.json();
        setUploadStatus(`Indexed ${d.chunks_added} chunks from ${d.filename}`);
        return;
      }
    } catch {
      // Standalone demo fallback
    }
    setUploadStatus(`Indexed 6 chunks locally from ${file.name} (Demo Mode)`);
  };

  const placeQuickOrder = async (item: CatalogItem) => {
    try {
      const res = await fetch("/api/v1/commerce/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_name: dashboard?.student_name ?? "Satyam Kumar",
          delivery_point: "Hostel Block B · Room 312",
          items: [{ item_id: item.item_id, name: item.name, qty: 1, price_inr: item.price_inr }],
        }),
      });
      if (res.ok) {
        loadCommerce();
        return;
      }
    } catch {
      // Standalone demo fallback
    }
    setOrders((prev) => [
      {
        id: Math.floor(100 + Math.random() * 900),
        student_name: dashboard?.student_name ?? "Satyam Kumar",
        delivery_point: "Hostel Block B · Room 312",
        total_inr: item.price_inr,
        status: "QUEUED",
      },
      ...prev,
    ]);
  };

  const submitPrintJob = async () => {
    try {
      const res = await fetch("/api/v1/commerce/print-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_name: dashboard?.student_name ?? "Satyam Kumar",
          filename: "Exam_Revision_Notes.pdf",
          pages: 12,
          copies: 1,
          color_mode: "bw",
        }),
      });
      if (res.ok) {
        loadCommerce();
        return;
      }
    } catch {
      // Standalone demo fallback
    }
    setPrintJobs((prev) => [
      {
        id: Math.floor(200 + Math.random() * 800),
        filename: "Exam_Revision_Notes.pdf",
        pages: 12,
        copies: 1,
        color_mode: "bw",
        cost_inr: 24,
        status: "PRINTING",
      },
      ...prev,
    ]);
  };

  const checkEligibility = async () => {
    try {
      const res = await fetch("/api/v1/schemes/eligibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          state: stateName,
          category,
          family_income_inr: income,
          degree: "B.Tech",
          cgpa,
          gender,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setSchemes(d.matched_schemes);
        return;
      }
    } catch {
      // Standalone demo fallback
    }
    setSchemes(runDemoSchemes(stateName, category, income, cgpa));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-slate-950/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-7 w-7 text-cyan-400" />
            <div>
              <h1 className="text-lg font-bold tracking-tight">CampusOS</h1>
              <p className="text-xs text-slate-400">Unified AI Campus Super-App</p>
            </div>
          </div>
          <nav className="flex flex-wrap gap-2">
            {[
              ["erp", "Academic ERP", GraduationCap],
              ["rag", "Syllabus Hybrid RAG", BookOpen],
              ["commerce", "Zwinkit & Print", ShoppingBag],
              ["schemes", "Scholarships", Sparkles],
            ].map(([id, label, Icon]) => {
              const IconComp = Icon as typeof GraduationCap;
              const active = tab === id;
              return (
                <button
                  key={id as string}
                  onClick={() => setTab(id as Tab)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <IconComp className="h-4 w-4" />
                  {label as string}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        {tab === "erp" && dashboard && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-lg">
                <p className="text-xs text-slate-400">Student</p>
                <p className="text-lg font-bold">{dashboard.student_name}</p>
                <p className="text-xs text-cyan-300">{dashboard.program}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-lg">
                <p className="text-xs text-slate-400">Overall Attendance</p>
                <p className="text-2xl font-extrabold text-emerald-400">
                  {dashboard.overall_attendance_pct}%
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-lg">
                <p className="text-xs text-slate-400">Current SGPA</p>
                <p className="text-2xl font-extrabold text-cyan-400">{dashboard.sgpa}</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <h2 className="mb-3 text-base font-semibold">Courses &amp; Attendance</h2>
                <div className="space-y-3">
                  {dashboard.courses.map((c) => (
                    <div key={c.id} className="rounded-xl bg-slate-900/70 p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-cyan-300">
                          {c.code} · {c.name}
                        </span>
                        <span className="text-sm font-bold text-emerald-400">{c.attendance_pct}%</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        {c.attended_classes}/{c.total_classes} classes · {c.credits} credits
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <h2 className="mb-3 text-base font-semibold">Assignments</h2>
                <div className="space-y-2.5">
                  {dashboard.assignments.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => toggleAssignment(a.id)}
                      className="flex w-full items-center justify-between rounded-xl bg-slate-900/70 p-3 text-left hover:bg-slate-800/80"
                    >
                      <div>
                        <p className={`text-sm font-medium ${a.completed ? "line-through text-slate-500" : ""}`}>
                          {a.course_code}: {a.title}
                        </p>
                        <p className="text-xs text-slate-400">Due {a.due_date}</p>
                      </div>
                      <CheckCircle2 className={`h-5 w-5 ${a.completed ? "text-emerald-400" : "text-slate-600"}`} />
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {tab === "rag" && (
          <div className="space-y-5 rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Syllabus &amp; Exam Prep Hybrid RAG</h2>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-500/20 px-3 py-2 text-xs font-medium text-indigo-200 ring-1 ring-indigo-400/40">
                <Upload className="h-4 w-4" />
                Upload PDF / MD / TXT
                <input type="file" accept=".pdf,.md,.txt" className="hidden" onChange={handleUpload} />
              </label>
            </div>
            {uploadStatus && <p className="text-xs text-emerald-400">{uploadStatus}</p>}
            <div className="flex flex-wrap gap-2">
              <input
                value={ragQuery}
                onChange={(e) => setRagQuery(e.target.value)}
                className="min-w-[260px] flex-1 rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-sm"
                placeholder="Ask a question from your syllabus..."
              />
              <select
                value={ragMode}
                onChange={(e) => setRagMode(e.target.value as "hybrid" | "bm25" | "dense")}
                className="rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-sm"
              >
                <option value="hybrid">Hybrid RRF</option>
                <option value="bm25">BM25 Only</option>
                <option value="dense">Dense Cosine</option>
              </select>
              <button
                onClick={runRagQuery}
                className="flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950"
              >
                <Search className="h-4 w-4" /> Query
              </button>
              <button
                onClick={runQuiz}
                className="rounded-xl bg-white/10 px-4 py-2 text-sm font-medium hover:bg-white/20"
              >
                Generate Quiz
              </button>
            </div>

            {ragResult && (
              <div className="space-y-3 rounded-xl bg-slate-900/70 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Model: {ragResult.model_used}</span>
                  <span>{ragResult.latency_ms} ms</span>
                </div>
                <p className="text-sm leading-relaxed">{ragResult.answer}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ragResult.citations.map((c, idx) => (
                    <div key={idx} className="rounded-lg border border-cyan-500/20 bg-slate-950/70 p-2.5 text-xs">
                      <p className="font-semibold text-cyan-300">
                        {c.source} · Page {c.page} (RRF {c.rrf_score})
                      </p>
                      <p className="mt-1 text-slate-300">{c.snippet}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {quiz.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-indigo-300">Practice Quiz</h3>
                {quiz.map((q, idx) => (
                  <div key={idx} className="rounded-xl bg-slate-900/70 p-3 text-sm">
                    <p className="font-medium">{q.question}</p>
                    <ul className="mt-2 space-y-1 text-xs text-slate-300">
                      {q.options.map((o, oi) => (
                        <li key={oi} className={oi === q.correct_index ? "text-emerald-400 font-semibold" : ""}>
                          {oi + 1}. {o}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "commerce" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-lg font-semibold">Zwinkit Campus Delivery</h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {catalog.map((item) => (
                  <div key={item.item_id} className="rounded-xl bg-slate-900/70 p-3">
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-slate-400">
                      {item.category} · INR {item.price_inr}
                    </p>
                    <button
                      onClick={() => placeQuickOrder(item)}
                      className="mt-2 rounded-lg bg-cyan-500/20 px-3 py-1 text-xs font-semibold text-cyan-300"
                    >
                      Quick Order
                    </button>
                  </div>
                ))}
              </div>
              <h3 className="pt-2 text-sm font-semibold">Recent Orders</h3>
              {orders.map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-xl bg-slate-900/70 p-3 text-xs">
                  <span>
                    #{o.id} · {o.delivery_point} (INR {o.total_inr})
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-emerald-300">{o.status}</span>
                </div>
              ))}
            </section>

            <section className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Printer className="h-5 w-5 text-cyan-400" /> Print-on-Demand Queue
                </h2>
                <button
                  onClick={submitPrintJob}
                  className="rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950"
                >
                  + Submit Sample PDF
                </button>
              </div>
              {printJobs.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl bg-slate-900/70 p-3 text-xs">
                  <div>
                    <p className="font-medium">{p.filename}</p>
                    <p className="text-slate-400">
                      {p.pages}p × {p.copies} ({p.color_mode}) · INR {p.cost_inr}
                    </p>
                  </div>
                  <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-indigo-200">{p.status}</span>
                </div>
              ))}
            </section>
          </div>
        )}

        {tab === "schemes" && (
          <div className="space-y-5 rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="text-lg font-semibold">Indian Scholarship &amp; Civic Eligibility Engine</h2>
            <div className="grid gap-3 sm:grid-cols-5">
              <input
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-sm"
                placeholder="State"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-sm"
              >
                {["General", "EWS", "OBC", "SC", "ST"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <input
                type="number"
                value={income}
                onChange={(e) => setIncome(Number(e.target.value))}
                className="rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-sm"
                placeholder="Income INR"
              />
              <input
                type="number"
                step="0.1"
                value={cgpa}
                onChange={(e) => setCgpa(Number(e.target.value))}
                className="rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-sm"
                placeholder="CGPA"
              />
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-sm"
              >
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
            <button
              onClick={checkEligibility}
              className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950"
            >
              Match Eligible Scholarships
            </button>

            <div className="grid gap-4 md:grid-cols-2">
              {schemes.map((s) => (
                <div key={s.scheme_id} className="rounded-xl border border-emerald-500/20 bg-slate-900/70 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-emerald-300">{s.name}</h3>
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs">
                      {Math.round(s.match_score * 100)}% match
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{s.provider}</p>
                  <p className="mt-2 text-sm font-medium text-cyan-200">{s.benefit}</p>
                  <p className="mt-2 text-xs text-slate-300">
                    <strong>Docs:</strong> {s.required_documents.join(", ")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
