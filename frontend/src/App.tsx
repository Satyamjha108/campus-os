import { useEffect, useMemo, useState } from "react";
import {
  DEMO_CATALOG,
  DEMO_DASHBOARD,
  DEMO_ORDERS,
  DEMO_PRINT_JOBS,
  EXAM_COUNTDOWNS,
  SUBJECT_RAG_DOCS,
  runDemoSchemes,
} from "./demoFallback";
import { supabase } from "./supabaseClient";

type Tab = "erp" | "rag" | "commerce" | "schemes";
type ThemeMode = "dark" | "light";

const THEME_KEY = "satyam-theme-v1";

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
  bm25_score?: number;
  dense_score?: number;
  rrf_rank_pct?: number;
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
  token?: string;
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

interface GatePass {
  id: string;
  type: "Out-Pass" | "Night-Pass";
  destination: string;
  returnTime: string;
  status: "APPROVED" | "PENDING";
}

const MODULE_TABS: Array<{ id: Tab; idx: string; label: string }> = [
  { id: "erp", idx: "01", label: "Academic & Exam Hub" },
  { id: "rag", idx: "02", label: "Hybrid RAG Studio" },
  { id: "commerce", idx: "03", label: "Zwinkit & Print" },
  { id: "schemes", idx: "04", label: "Hostel & Scholarships" },
];

function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Ignore storage errors
  }
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [tab, setTab] = useState<Tab>("erp");
  const [dashboard, setDashboard] = useState<Dashboard>(DEMO_DASHBOARD);

  // Module 1: Predictor state
  const [grades, setGrades] = useState<Record<number, number>>({ 1: 9.5, 2: 9.0, 3: 8.5, 4: 9.2 });

  // Module 2: RAG state
  const [selectedSubject, setSelectedSubject] = useState<string>("Machine Learning");
  const [ragQuery, setRagQuery] = useState(SUBJECT_RAG_DOCS["Machine Learning"].sampleQuery);
  const [ragMode, setRagMode] = useState<"hybrid" | "bm25" | "dense">("hybrid");
  const [ragResult, setRagResult] = useState<RagResponse | null>(null);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [quizChoice, setQuizChoice] = useState<Record<number, number>>({});
  const [uploadStatus, setUploadStatus] = useState("");
  const [customNote, setCustomNote] = useState("");

  // Module 3: Commerce & Smart Print state
  const [catalog] = useState<CatalogItem[]>(DEMO_CATALOG);
  const [cart, setCart] = useState<Record<string, number>>({ "canteen-1": 1 });
  const [promoCode, setPromoCode] = useState("CAMPUS10");
  const [splitCount, setSplitCount] = useState(2);
  const [orders, setOrders] = useState<Order[]>(DEMO_ORDERS);
  const [printJobs, setPrintJobs] = useState<PrintJob[]>(DEMO_PRINT_JOBS);
  const [printPages, setPrintPages] = useState(16);
  const [printColor, setPrintColor] = useState<"bw" | "color">("bw");
  const [doubleSided, setDoubleSided] = useState(true);
  const [spiralBind, setSpiralBind] = useState(true);

  // Module 4: Gate Pass & Scholarship state
  const [passType, setPassType] = useState<"Out-Pass" | "Night-Pass">("Out-Pass");
  const [passDest, setPassDest] = useState("Nashik City Center / Library");
  const [passReturn, setPassReturn] = useState("21:30");
  const [gatePasses, setGatePasses] = useState<GatePass[]>([
    { id: "GP-9042", type: "Out-Pass", destination: "Sandip Central Library", returnTime: "20:00", status: "APPROVED" },
  ]);
  const [stateName, setStateName] = useState("Maharashtra");
  const [category, setCategory] = useState("EWS");
  const [income, setIncome] = useState(320000);
  const [cgpa, setCgpa] = useState(8.8);
  const [gender, setGender] = useState("Male");
  const [schemes, setSchemes] = useState<SchemeMatch[]>(() => runDemoSchemes("Maharashtra", "EWS", 320000, 8.8, "Male"));

  const [dbOnline, setDbOnline] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "light" ? "#ece7dc" : "#11110e");
    }
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  useEffect(() => {
    const syncFromSupabase = async () => {
      try {
        const [coursesRes, assignRes, ordersRes, printsRes, passesRes] = await Promise.all([
          supabase.from("campus_courses").select("*").order("id"),
          supabase.from("campus_assignments").select("*").order("id"),
          supabase.from("campus_orders").select("*").order("id", { ascending: false }).limit(10),
          supabase.from("campus_print_jobs").select("*").order("id", { ascending: false }).limit(10),
          supabase.from("campus_gate_passes").select("*").order("id", { ascending: false }).limit(10),
        ]);
        if (!coursesRes.error && coursesRes.data?.length) {
          setDbOnline(true);
          const courses = coursesRes.data.map((c) => ({
            id: Number(c.id),
            code: String(c.code),
            name: String(c.name),
            credits: Number(c.credits),
            attended_classes: Number(c.attended_classes),
            total_classes: Number(c.total_classes),
            attendance_pct: Number(((Number(c.attended_classes) / Math.max(1, Number(c.total_classes))) * 100).toFixed(1)),
            grade_points: Number(c.grade_points),
          }));
          setDashboard((prev) => ({
            ...prev,
            courses,
            assignments: assignRes.data?.length
              ? assignRes.data.map((a) => ({
                  id: Number(a.id),
                  course_code: String(a.course_code),
                  title: String(a.title),
                  due_date: String(a.due_date),
                  completed: Boolean(a.completed),
                }))
              : prev.assignments,
          }));
        }
        if (!ordersRes.error && ordersRes.data?.length) {
          setOrders(
            ordersRes.data.map((o) => ({
              id: Number(o.id),
              student_name: String(o.student_name),
              delivery_point: String(o.delivery_point),
              total_inr: Number(o.total_inr),
              status: String(o.status),
            })),
          );
        }
        if (!printsRes.error && printsRes.data?.length) {
          setPrintJobs(
            printsRes.data.map((p) => ({
              id: Number(p.id),
              filename: String(p.filename),
              pages: Number(p.pages),
              copies: Number(p.copies),
              color_mode: String(p.color_mode),
              cost_inr: Number(p.cost_inr),
              status: String(p.status),
              token: String(p.token),
            })),
          );
        }
        if (!passesRes.error && passesRes.data?.length) {
          setGatePasses(
            passesRes.data.map((gp) => ({
              id: String(gp.pass_code),
              type: (gp.pass_type === "Night-Pass" ? "Night-Pass" : "Out-Pass") as "Out-Pass" | "Night-Pass",
              destination: String(gp.destination),
              returnTime: String(gp.return_time),
              status: (gp.status === "PENDING" ? "PENDING" : "APPROVED") as "APPROVED" | "PENDING",
            })),
          );
        }
      } catch {
        // Offline / fallback mode
      }
    };
    syncFromSupabase();
  }, []);

  const predictedSgpa = useMemo(() => {
    const totalCredits = dashboard.courses.reduce((acc, c) => acc + c.credits, 0);
    const weighted = dashboard.courses.reduce((acc, c) => acc + c.credits * (grades[c.id] ?? c.grade_points), 0);
    return totalCredits ? (weighted / totalCredits).toFixed(2) : "0.00";
  }, [dashboard.courses, grades]);

  const atRiskCount = useMemo(
    () => dashboard.courses.filter((c) => c.attendance_pct < 75).length,
    [dashboard.courses],
  );

  const adjustAttendance = async (courseId: number, attendedDelta: number) => {
    const target = dashboard.courses.find((c) => c.id === courseId);
    if (!target) return;
    const attended = target.attended_classes + attendedDelta;
    const total = target.total_classes + 1;
    setDashboard((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? {
              ...c,
              attended_classes: attended,
              total_classes: total,
              attendance_pct: Number(((attended / total) * 100).toFixed(1)),
            }
          : c,
      ),
    }));
    await supabase
      .from("campus_courses")
      .update({ attended_classes: attended, total_classes: total })
      .eq("id", courseId);
  };

  const toggleAssignment = async (id: number) => {
    const current = dashboard.assignments.find((a) => a.id === id);
    const nextCompleted = !(current?.completed ?? false);
    setDashboard((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => (a.id === id ? { ...a, completed: nextCompleted } : a)),
    }));
    await supabase.from("campus_assignments").update({ completed: nextCompleted }).eq("id", id);
  };

  const runRagQuery = async () => {
    try {
      const { data: rows } = await supabase
        .from("campus_rag_docs")
        .select("*")
        .eq("subject", selectedSubject)
        .order("id", { ascending: false })
        .limit(3);
      if (rows && rows.length > 0) {
        if (customNote.trim()) {
          await supabase.from("campus_rag_docs").insert({
            subject: selectedSubject,
            source: "Custom_Note.md",
            page: 1,
            content: customNote.trim(),
          });
        }
        const doc = SUBJECT_RAG_DOCS[selectedSubject] ?? SUBJECT_RAG_DOCS["Machine Learning"];
        setRagResult({
          query: ragQuery,
          mode: ragMode,
          answer: customNote.trim()
            ? `Grounded via Supabase Postgres (${selectedSubject}): ${rows[0].content} | Indexed your custom note: "${customNote.slice(0, 80)}"`
            : `Grounded via Supabase Postgres (${selectedSubject}): ${rows[0].content}`,
          model_used: "supabase-postgres-hybrid-rag",
          latency_ms: 14.6,
          bm25_score: doc.bm25,
          dense_score: doc.dense,
          rrf_rank_pct: Math.round(doc.rrf * 100),
          citations: rows.map((r) => ({
            source: String(r.source),
            page: Number(r.page),
            snippet: String(r.content),
            rrf_score: 0.0328,
          })),
        });
        return;
      }
    } catch {
      // Fallback below
    }
    const doc = SUBJECT_RAG_DOCS[selectedSubject] ?? SUBJECT_RAG_DOCS["Machine Learning"];
    setRagResult({
      query: ragQuery,
      mode: ragMode,
      answer: doc.answer,
      model_used: "hybrid-rrf-browser-engine",
      latency_ms: 4.1,
      bm25_score: doc.bm25,
      dense_score: doc.dense,
      rrf_rank_pct: Math.round(doc.rrf * 100),
      citations: [{ source: doc.source, page: doc.page, snippet: doc.snippet, rrf_score: 0.0328 }],
    });
  };

  const runQuiz = async () => {
    try {
      const res = await fetch(`/api/v1/rag/quiz?topic=${encodeURIComponent(ragQuery)}&count=2`);
      if (res.ok) {
        const d = await res.json();
        setQuiz(d.questions);
        return;
      }
    } catch {
      // Standalone quiz fallback
    }
    setQuiz([
      {
        question: `(${selectedSubject}) What is the primary advantage of Hybrid RRF over standalone BM25?`,
        options: [
          "Combines exact lexical hits with semantic vector similarity via rank fusion",
          "Deletes stop words without tokenization",
          "Requires zero embeddings at query time",
        ],
        correct_index: 0,
        source: SUBJECT_RAG_DOCS[selectedSubject]?.source ?? "Syllabus.pdf",
        page: SUBJECT_RAG_DOCS[selectedSubject]?.page ?? 12,
      },
    ]);
    setQuizChoice({});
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
      // Demo mode
    }
    setUploadStatus(`Indexed 8 chunks locally from ${file.name}`);
  };

  const cartSubtotal = useMemo(
    () => catalog.reduce((sum, item) => sum + item.price_inr * (cart[item.item_id] ?? 0), 0),
    [catalog, cart],
  );
  const discount =
    promoCode.trim().toUpperCase() === "CAMPUS10"
      ? Math.round(cartSubtotal * 0.1)
      : promoCode.trim().toUpperCase() === "NIGHT20" && cartSubtotal >= 80
        ? 20
        : 0;
  const cartTotal = Math.max(0, cartSubtotal - discount);

  const placeCartOrder = async () => {
    if (cartTotal <= 0) return;
    const { data } = await supabase
      .from("campus_orders")
      .insert({
        student_name: dashboard.student_name,
        delivery_point: "Hostel Block B · Room 312",
        items: Object.entries(cart)
          .filter(([, q]) => q > 0)
          .map(([id, q]) => ({ item_id: id, qty: q })),
        total_inr: cartTotal,
        status: "OUT_FOR_HOSTEL_DELIVERY",
      })
      .select()
      .single();

    setOrders((prev) => [
      {
        id: data ? Number(data.id) : Math.floor(100 + Math.random() * 900),
        student_name: dashboard.student_name,
        delivery_point: "Hostel Block B · Room 312",
        total_inr: cartTotal,
        status: "OUT_FOR_HOSTEL_DELIVERY",
      },
      ...prev,
    ]);
    setCart({});
  };

  const printCost = useMemo(() => {
    const perPage = printColor === "color" ? 8 : 2;
    const sheetFactor = doubleSided ? 0.85 : 1;
    return Math.round(printPages * perPage * sheetFactor) + (spiralBind ? 30 : 0);
  }, [printPages, printColor, doubleSided, spiralBind]);

  const submitPrintJob = async () => {
    const token = `PRT-${Math.floor(1000 + Math.random() * 9000)}`;
    const { data } = await supabase
      .from("campus_print_jobs")
      .insert({
        filename: "Exam_Revision_Notes.pdf",
        pages: printPages,
        copies: 1,
        color_mode: printColor,
        cost_inr: printCost,
        status: "QUEUED_FOR_PRINT",
        token,
      })
      .select()
      .single();

    setPrintJobs((prev) => [
      {
        id: data ? Number(data.id) : Math.floor(200 + Math.random() * 800),
        filename: "Exam_Revision_Notes.pdf",
        pages: printPages,
        copies: 1,
        color_mode: printColor,
        cost_inr: printCost,
        status: "QUEUED_FOR_PRINT",
        token,
      },
      ...prev,
    ]);
  };

  const requestGatePass = async () => {
    const passCode = `GP-${Math.floor(1000 + Math.random() * 9000)}`;
    await supabase.from("campus_gate_passes").insert({
      pass_code: passCode,
      pass_type: passType,
      destination: passDest,
      return_time: passReturn,
      status: "APPROVED",
    });
    setGatePasses((prev) => [
      {
        id: passCode,
        type: passType,
        destination: passDest,
        returnTime: passReturn,
        status: "APPROVED",
      },
      ...prev,
    ]);
  };

  const checkEligibility = () => {
    setSchemes(runDemoSchemes(stateName, category, income, cgpa, gender));
  };

  return (
    <div className="min-h-screen bg-[var(--bg-void)] text-[var(--ink)] flex flex-col">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="monograph-container flex items-center justify-between gap-4 py-2">
          <div className="flex items-center gap-4 min-w-0">
            <a href="#main" className="wordmark" onClick={(e) => { e.preventDefault(); setTab("erp"); }}>
              <span className="wordmark-mark" aria-hidden="true" />
              <span>CampusOS</span>
            </a>
            <span className="hidden sm:inline-block h-4 w-px bg-[var(--rule-strong)]" aria-hidden="true" />
            <a
              href="https://satyamkumar.me/"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center font-mono-editorial text-[11px] uppercase tracking-[0.09em] text-[var(--ink-muted)] hover:text-[var(--ink)] no-underline border-b border-transparent hover:border-[var(--accent)] pb-0.5 transition-colors"
            >
              satyamkumar.me
            </a>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="https://satyamkumar.me/"
              rel="noopener noreferrer"
              className="sm:hidden mono-btn mono-btn-ghost no-underline"
            >
              Portfolio
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to warm paper theme" : "Switch to dark theme"}
              className="mono-btn mono-btn-ghost"
            >
              {theme === "dark" ? "Paper" : "Dark"}
            </button>
          </div>
        </div>
      </header>

      <main id="main" className="monograph-container flex-1 py-8 sm:py-10">
        {/* Editorial Masthead */}
        <section className="entry-reveal flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--rule)]">
          <div>
            <p className="mono-kicker mb-2">
              {dashboard.program} / Semester {dashboard.semester}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-normal tracking-[-0.025em] leading-[1.02] m-0">
              CampusOS
            </h1>
            <p className="mt-2.5 text-sm sm:text-[15px] text-[var(--ink-muted)] max-w-[60ch]">
              Academic attendance and SGPA ledger, hybrid syllabus retrieval, canteen and print queue, hostel gate-pass, and scholarship matcher.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-end shrink-0 border border-[var(--rule)] bg-[var(--bg-plane)] px-3 py-2">
            <span
              className="inline-block w-2 h-2 shrink-0"
              style={{ backgroundColor: dbOnline ? "var(--sage)" : "var(--accent)" }}
              aria-hidden="true"
            />
            <span className="font-mono-editorial text-[11px] uppercase tracking-[0.07em] text-[var(--ink-muted)]">
              {dbOnline ? "Live Supabase Postgres (ap-south-1)" : "Demo Ledger / Syncing DB"}
            </span>
          </div>
        </section>

        {/* Ruled Module Navigation */}
        <nav
          role="tablist"
          aria-label="CampusOS modules"
          className="flex items-center gap-6 overflow-x-auto border-b border-[var(--rule-strong)] mb-8"
        >
          {MODULE_TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className="module-tab"
              >
                <span className="tab-idx">{item.idx}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* TAB 01: Academic & Exam Hub */}
        {tab === "erp" && (
          <div className="entry-reveal space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-b border-[var(--rule-strong)] bg-[var(--bg-plane)]">
              <div className="p-5 border-b sm:border-r border-[var(--rule)] lg:border-b-0">
                <div className="mono-kicker">Student</div>
                <div className="mt-2 font-display text-2xl leading-tight">{dashboard.student_name}</div>
                <div className="mt-1.5 font-mono-editorial text-[11px] uppercase tracking-[0.06em] text-[var(--sage)]">
                  Sem {dashboard.semester} / Active
                </div>
              </div>
              <div className="p-5 border-b lg:border-r border-[var(--rule)] lg:border-b-0">
                <div className="mono-kicker">Predicted SGPA</div>
                <div className="mt-2 font-display text-3xl leading-none text-[var(--accent)] tabular-nums">
                  {predictedSgpa}
                </div>
                <div className="mt-1.5 font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                  Credit-weighted live
                </div>
              </div>
              <div className="p-5 border-b sm:border-b-0 sm:border-r border-[var(--rule)]">
                <div className="mono-kicker">75% Rule Status</div>
                <div
                  className="mt-2 font-display text-3xl leading-none tabular-nums"
                  style={{ color: atRiskCount > 0 ? "var(--danger)" : "var(--sage)" }}
                >
                  {atRiskCount} At Risk
                </div>
                <div className="mt-1.5 font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                  Interactive bunk planner
                </div>
              </div>
              <div className="p-5">
                <div className="mono-kicker">Next Exam</div>
                <div className="mt-2 font-display text-3xl leading-none tabular-nums">
                  {EXAM_COUNTDOWNS[0].daysLeft}d
                </div>
                <div className="mt-1.5 font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                  {EXAM_COUNTDOWNS[0].code} / {EXAM_COUNTDOWNS[0].hall}
                </div>
              </div>
            </div>

            {/* 01.1 Attendance & SGPA Predictor */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--rule)]">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono-editorial text-[11px] text-[var(--accent)]">01.1</span>
                  <h2 className="font-display text-2xl font-normal m-0">
                    75% Attendance Risk &amp; SGPA Predictor
                  </h2>
                </div>
                <span className="font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                  Simulate attending or skipping the next lecture
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {dashboard.courses.map((c) => {
                  const safeBunks = Math.max(0, Math.floor(c.attended_classes / 0.75 - c.total_classes));
                  const mustAttend = Math.max(0, Math.ceil((0.75 * c.total_classes - c.attended_classes) / 0.25));
                  const atRisk = c.attendance_pct < 75;
                  return (
                    <article
                      key={c.id}
                      className="border border-[var(--rule)] bg-[var(--bg-plane)] p-5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="font-mono-editorial text-[11px] tracking-[0.08em] text-[var(--ink-faint)]">
                              {c.code} / {c.credits} credits
                            </div>
                            <h3 className="font-display text-xl font-normal mt-0.5 leading-snug m-0">
                              {c.name}
                            </h3>
                          </div>
                          <span className={`status-tag ${atRisk ? "status-tag-danger" : "status-tag-sage"}`}>
                            {atRisk ? `Attend ${mustAttend}` : `Bunk ${safeBunks}`}
                          </span>
                        </div>

                        <div className="mt-3 flex items-baseline justify-between font-mono-editorial text-xs text-[var(--ink-muted)]">
                          <span>
                            {c.attended_classes} / {c.total_classes} classes
                          </span>
                          <span style={{ color: atRisk ? "var(--danger)" : "var(--sage)" }}>
                            {c.attendance_pct}%
                          </span>
                        </div>

                        <div className="attendance-rail" aria-hidden="true">
                          <div
                            className={`attendance-fill ${atRisk ? "is-risk" : ""}`}
                            style={{ width: `${Math.min(100, Math.max(0, c.attendance_pct))}%` }}
                          />
                          <span className="attendance-threshold" title="75% threshold" />
                        </div>
                        <div className="mt-1.5 font-mono-editorial text-[10px] text-[var(--ink-faint)]">
                          {atRisk
                            ? `Must attend ${mustAttend} consecutive classes to clear 75%`
                            : `Safe margin: up to ${safeBunks} lecture${safeBunks === 1 ? "" : "s"}`}
                        </div>
                      </div>

                      <div className="mt-5 pt-3.5 border-t border-[var(--rule)] flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => adjustAttendance(c.id, 1)}
                            className="mono-btn mono-btn-sage"
                          >
                            + Attended
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustAttendance(c.id, 0)}
                            className="mono-btn mono-btn-danger"
                          >
                            + Missed
                          </button>
                        </div>
                        <label className="flex items-center gap-2 font-mono-editorial text-[11px] uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                          <span>Grade</span>
                          <select
                            value={grades[c.id] ?? c.grade_points}
                            onChange={(e) => setGrades((prev) => ({ ...prev, [c.id]: Number(e.target.value) }))}
                            className="border border-[var(--rule-strong)] bg-[var(--bg-inset)] px-2.5 py-1 text-xs font-mono-editorial text-[var(--ink)]"
                          >
                            {[10, 9.5, 9, 8.5, 8, 7, 6].map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* 01.2 Timetable & 01.3 Assignments */}
            <div className="grid gap-8 lg:grid-cols-2">
              <section className="space-y-3">
                <div className="flex items-baseline gap-3 pb-3 border-b border-[var(--rule)]">
                  <span className="font-mono-editorial text-[11px] text-[var(--accent)]">01.2</span>
                  <h2 className="font-display text-2xl font-normal m-0">
                    Live Timetable &amp; Exam Countdowns
                  </h2>
                </div>

                <div className="border-t border-[var(--rule)] bg-[var(--bg-plane)]">
                  {dashboard.timetable.map((slot, i) => (
                    <div
                      key={slot.id}
                      className={`flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--rule)] text-xs ${
                        i === 0 ? "bg-[var(--bg-panel)]" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-editorial font-medium text-[var(--ink)]">
                            {slot.course_code}
                          </span>
                          <span className="font-mono-editorial text-[var(--ink-muted)]">
                            {slot.day} {slot.time_range}
                          </span>
                          {i === 0 && <span className="status-tag status-tag-copper">NEXT</span>}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--ink-faint)]">{slot.instructor}</div>
                      </div>
                      <span className="font-mono-editorial text-[11px] text-[var(--ink-muted)] shrink-0">
                        {slot.room}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 border border-[var(--rule)] bg-[var(--bg-plane)]">
                  {EXAM_COUNTDOWNS.map((ex, idx) => (
                    <div
                      key={ex.code}
                      className={`p-3.5 ${idx < EXAM_COUNTDOWNS.length - 1 ? "border-r border-[var(--rule)]" : ""}`}
                    >
                      <div className="font-display text-2xl leading-none text-[var(--accent)] tabular-nums">
                        {ex.daysLeft}d
                      </div>
                      <div className="mt-1 font-mono-editorial text-[11px] text-[var(--ink)]">{ex.code}</div>
                      <div className="mt-0.5 text-[11px] text-[var(--ink-faint)] truncate">{ex.hall}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-baseline justify-between pb-3 border-b border-[var(--rule)]">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono-editorial text-[11px] text-[var(--accent)]">01.3</span>
                    <h2 className="font-display text-2xl font-normal m-0">Assignments</h2>
                  </div>
                  <span className="font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                    {dashboard.assignments.filter((a) => a.completed).length} / {dashboard.assignments.length} closed
                  </span>
                </div>

                <div className="border-t border-[var(--rule)] bg-[var(--bg-plane)]">
                  {dashboard.assignments.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => toggleAssignment(a.id)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3.5 border-b border-[var(--rule)] text-left hover:bg-[var(--bg-panel)] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div
                          className={`text-sm ${
                            a.completed ? "line-through text-[var(--ink-faint)]" : "text-[var(--ink)] font-medium"
                          }`}
                        >
                          {a.title}
                        </div>
                        <div className="mt-0.5 font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                          {a.course_code} / Due {a.due_date}
                        </div>
                      </div>
                      <span className={`status-tag ${a.completed ? "status-tag-sage" : ""}`}>
                        {a.completed ? "Done" : "Open"}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 02: Hybrid RAG Studio */}
        {tab === "rag" && (
          <div className="entry-reveal space-y-6">
            <section className="space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 border-b border-[var(--rule)]">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono-editorial text-[11px] text-[var(--accent)]">02.1</span>
                  <h2 className="font-display text-2xl font-normal m-0">
                    Syllabus &amp; PYQ Hybrid RAG Studio
                  </h2>
                </div>
                <span className="font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                  BM25 sparse + dense vector RRF fusion
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {Object.keys(SUBJECT_RAG_DOCS).map((subj) => {
                  const selected = selectedSubject === subj;
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => {
                        setSelectedSubject(subj);
                        setRagQuery(SUBJECT_RAG_DOCS[subj].sampleQuery);
                      }}
                      className={`mono-btn ${selected ? "mono-btn-primary" : ""}`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>

              <div className="border border-[var(--rule)] bg-[var(--bg-plane)] p-5 space-y-4">
                <div className="flex flex-col md:flex-row gap-2.5">
                  <input
                    value={ragQuery}
                    onChange={(e) => setRagQuery(e.target.value)}
                    aria-label="Syllabus RAG query"
                    placeholder="Ask a question across course notes..."
                    className="field-control flex-1"
                  />
                  <select
                    value={ragMode}
                    onChange={(e) => setRagMode(e.target.value as "hybrid" | "bm25" | "dense")}
                    aria-label="Retrieval mode"
                    className="field-control md:w-44 font-mono-editorial text-xs"
                  >
                    <option value="hybrid">Hybrid RRF</option>
                    <option value="bm25">BM25 Sparse</option>
                    <option value="dense">Dense Vector</option>
                  </select>
                  <button type="button" onClick={runRagQuery} className="mono-btn mono-btn-primary shrink-0">
                    Query Notes
                  </button>
                  <button type="button" onClick={runQuiz} className="mono-btn shrink-0">
                    1-Click MCQ Quiz
                  </button>
                </div>

                <div className="pt-3 border-t border-[var(--rule)] flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="mono-btn cursor-pointer shrink-0">
                    <span className="text-[var(--accent)]">FILE</span>
                    <span>Ingest .pdf / .md / .txt</span>
                    <input type="file" accept=".pdf,.md,.txt" className="hidden" onChange={handleUpload} />
                  </label>
                  <input
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="Or paste custom lecture note snippet..."
                    className="field-control flex-1 text-xs"
                  />
                  {uploadStatus && (
                    <span className="font-mono-editorial text-[11px] text-[var(--sage)] shrink-0">
                      {uploadStatus}
                    </span>
                  )}
                </div>
              </div>

              {ragResult && (
                <div className="entry-reveal border border-[var(--rule-strong)] bg-[var(--bg-plane)]">
                  <div className="grid grid-cols-1 sm:grid-cols-3 border-b border-[var(--rule)]">
                    <div className="p-4 border-b sm:border-b-0 sm:border-r border-[var(--rule)]">
                      <div className="mono-kicker">BM25 Sparse</div>
                      <div className="mt-1 font-display text-2xl tabular-nums">{ragResult.bm25_score ?? 0.86}</div>
                    </div>
                    <div className="p-4 border-b sm:border-b-0 sm:border-r border-[var(--rule)]">
                      <div className="mono-kicker">Dense Vector</div>
                      <div className="mt-1 font-display text-2xl text-[var(--sage)] tabular-nums">
                        {ragResult.dense_score ?? 0.92}
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="mono-kicker">RRF Combined</div>
                      <div className="mt-1 font-display text-2xl text-[var(--accent)] tabular-nums">
                        {ragResult.rrf_rank_pct ?? 95}%
                      </div>
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                      <span>Mode: {ragResult.mode.toUpperCase()}</span>
                      <span>
                        {ragResult.model_used} / {ragResult.latency_ms} ms
                      </span>
                    </div>
                    <p className="text-[15px] leading-relaxed text-[var(--ink)] max-w-[76ch] m-0">
                      {ragResult.answer}
                    </p>
                    <div className="border-t border-[var(--rule)] pt-3 space-y-2">
                      <div className="mono-kicker">Citations</div>
                      {ragResult.citations.map((c, idx) => (
                        <div
                          key={idx}
                          className="border border-[var(--rule)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs leading-relaxed"
                        >
                          <span className="font-mono-editorial text-[var(--accent)]">
                            [{c.source} p.{c.page}]
                          </span>
                          <span className="text-[var(--ink-muted)]">: {c.snippet}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {quiz.length > 0 && (
                <div className="entry-reveal border border-[var(--rule-strong)] bg-[var(--bg-plane)] p-5 space-y-4">
                  <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[var(--rule)]">
                    <h3 className="font-display text-xl font-normal m-0">Generated Practice Quiz</h3>
                    <span className="mono-kicker">Select an option to check</span>
                  </div>
                  {quiz.map((q, qi) => (
                    <div key={qi} className="space-y-3">
                      <p className="text-sm font-medium text-[var(--ink)] m-0">{q.question}</p>
                      <div className="grid gap-2">
                        {q.options.map((opt, oi) => {
                          const picked = quizChoice[qi] === oi;
                          const correct = oi === q.correct_index;
                          const letter = String.fromCharCode(65 + oi);
                          let borderColor = "var(--rule)";
                          let bg = "var(--bg-inset)";
                          let labelColor = "var(--ink-faint)";
                          if (picked && correct) {
                            borderColor = "var(--sage)";
                            bg = "var(--bg-panel)";
                            labelColor = "var(--sage)";
                          } else if (picked && !correct) {
                            borderColor = "var(--danger)";
                            bg = "var(--bg-panel)";
                            labelColor = "var(--danger)";
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => setQuizChoice((prev) => ({ ...prev, [qi]: oi }))}
                              className="flex items-start gap-3 p-3 text-left text-xs border cursor-pointer transition-colors"
                              style={{ borderColor, backgroundColor: bg }}
                            >
                              <span
                                className="font-mono-editorial font-medium shrink-0"
                                style={{ color: labelColor }}
                              >
                                [{letter}]
                              </span>
                              <span className="text-[var(--ink)]">{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                        Source: {q.source} p.{q.page}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 03: Zwinkit & Smart Print */}
        {tab === "commerce" && (
          <div className="entry-reveal grid gap-8 lg:grid-cols-2">
            {/* 03.1 Canteen & Night-Mess */}
            <section className="space-y-4">
              <div className="flex items-baseline gap-3 pb-3 border-b border-[var(--rule)]">
                <span className="font-mono-editorial text-[11px] text-[var(--accent)]">03.1</span>
                <h2 className="font-display text-2xl font-normal m-0">
                  Zwinkit Canteen &amp; Night-Mess Cart
                </h2>
              </div>

              <div className="border-t border-[var(--rule)] bg-[var(--bg-plane)]">
                {catalog.map((item) => (
                  <div
                    key={item.item_id}
                    className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--rule)]"
                  >
                    <div>
                      <div className="text-sm font-medium text-[var(--ink)]">{item.name}</div>
                      <div className="font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                        {item.category} / ₹{item.price_inr}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={`Remove one ${item.name}`}
                        onClick={() =>
                          setCart((p) => ({ ...p, [item.item_id]: Math.max(0, (p[item.item_id] ?? 0) - 1) }))
                        }
                        className="w-7 h-7 border border-[var(--rule-strong)] bg-[var(--bg-inset)] font-mono-editorial text-sm hover:border-[var(--ink)] cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-5 text-center font-mono-editorial text-xs">
                        {cart[item.item_id] ?? 0}
                      </span>
                      <button
                        type="button"
                        aria-label={`Add one ${item.name}`}
                        onClick={() => setCart((p) => ({ ...p, [item.item_id]: (p[item.item_id] ?? 0) + 1 }))}
                        className="w-7 h-7 border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-mono-editorial text-sm hover:bg-[var(--accent-hover)] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1.5">
                  <span className="mono-kicker block">Promo Code</span>
                  <input
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="CAMPUS10 / NIGHT20"
                    className="field-control font-mono-editorial text-xs"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="mono-kicker block">Split Friends</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={splitCount}
                    onChange={(e) => setSplitCount(Math.max(1, Number(e.target.value)))}
                    aria-label="Split bill count"
                    className="field-control font-mono-editorial text-xs"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border border-[var(--rule-strong)] bg-[var(--bg-panel)] p-4">
                <div>
                  <div className="font-mono-editorial text-[11px] uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                    Total (Saved ₹{discount})
                  </div>
                  <div className="font-display text-3xl leading-none text-[var(--accent)] tabular-nums mt-1">
                    ₹{cartTotal}
                  </div>
                  <div className="mt-1 font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                    UPI Split ({splitCount}): ₹{Math.ceil(cartTotal / splitCount)} / person
                  </div>
                </div>
                <button type="button" onClick={placeCartOrder} className="mono-btn mono-btn-primary">
                  Place Order
                </button>
              </div>

              <div className="space-y-2">
                <div className="mono-kicker">Recent Orders</div>
                <div className="border-t border-[var(--rule)] bg-[var(--bg-plane)]">
                  {orders.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--rule)] text-xs"
                    >
                      <span className="font-mono-editorial">
                        Order #{o.id} / ₹{o.total_inr}
                      </span>
                      <span className="status-tag status-tag-sage">{o.status.replaceAll("_", " ")}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 03.2 Smart Print-on-Demand Queue */}
            <section className="space-y-4">
              <div className="flex items-baseline gap-3 pb-3 border-b border-[var(--rule)]">
                <span className="font-mono-editorial text-[11px] text-[var(--accent)]">03.2</span>
                <h2 className="font-display text-2xl font-normal m-0">Smart Print-on-Demand Queue</h2>
              </div>

              <div className="border border-[var(--rule)] bg-[var(--bg-plane)] p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1.5">
                    <span className="mono-kicker block">Pages</span>
                    <input
                      type="number"
                      min={1}
                      value={printPages}
                      onChange={(e) => setPrintPages(Math.max(1, Number(e.target.value)))}
                      className="field-control font-mono-editorial text-xs"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="mono-kicker block">Color Mode</span>
                    <select
                      value={printColor}
                      onChange={(e) => setPrintColor(e.target.value as "bw" | "color")}
                      className="field-control font-mono-editorial text-xs"
                    >
                      <option value="bw">B&amp;W (₹2/pg)</option>
                      <option value="color">Color (₹8/pg)</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap gap-5 pt-1 text-xs text-[var(--ink-muted)]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doubleSided}
                      onChange={(e) => setDoubleSided(e.target.checked)}
                    />
                    <span>Double-sided (-15%)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={spiralBind}
                      onChange={(e) => setSpiralBind(e.target.checked)}
                    />
                    <span>Spiral Binding (+₹30)</span>
                  </label>
                </div>

                <button type="button" onClick={submitPrintJob} className="mono-btn mono-btn-primary w-full py-2.5">
                  Submit Print Job (₹{printCost})
                </button>
              </div>

              <div className="space-y-2">
                <div className="mono-kicker">Active Queue</div>
                <div className="border-t border-[var(--rule)] bg-[var(--bg-plane)]">
                  {printJobs.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--rule)] text-xs"
                    >
                      <div>
                        <div className="font-medium text-[var(--ink)]">
                          {p.filename} ({p.pages}p)
                        </div>
                        <div className="mt-0.5 font-mono-editorial text-[11px] text-[var(--ink-faint)]">
                          Token: {p.token ?? `PRT-${p.id}`} / ₹{p.cost_inr}
                        </div>
                      </div>
                      <span
                        className={`status-tag ${
                          p.status === "READY_FOR_PICKUP" ? "status-tag-sage" : "status-tag-copper"
                        }`}
                      >
                        {p.status.replaceAll("_", " ")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 04: Hostel & Scholarships */}
        {tab === "schemes" && (
          <div className="entry-reveal grid gap-8 lg:grid-cols-2">
            {/* 04.1 Digital Hostel Gate-Pass */}
            <section className="space-y-4">
              <div className="flex items-baseline gap-3 pb-3 border-b border-[var(--rule)]">
                <span className="font-mono-editorial text-[11px] text-[var(--accent)]">04.1</span>
                <h2 className="font-display text-2xl font-normal m-0">
                  Digital Hostel Gate-Pass Generator
                </h2>
              </div>

              <div className="border border-[var(--rule)] bg-[var(--bg-plane)] p-5 space-y-3.5">
                <label className="space-y-1.5 block">
                  <span className="mono-kicker block">Pass Type</span>
                  <select
                    value={passType}
                    onChange={(e) => setPassType(e.target.value as "Out-Pass" | "Night-Pass")}
                    className="field-control font-mono-editorial text-xs"
                  >
                    <option>Out-Pass</option>
                    <option>Night-Pass</option>
                  </select>
                </label>
                <label className="space-y-1.5 block">
                  <span className="mono-kicker block">Destination</span>
                  <input
                    value={passDest}
                    onChange={(e) => setPassDest(e.target.value)}
                    placeholder="Destination"
                    className="field-control text-xs"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="mono-kicker block">Expected Return Time</span>
                  <input
                    value={passReturn}
                    onChange={(e) => setPassReturn(e.target.value)}
                    placeholder="Expected Return Time"
                    className="field-control font-mono-editorial text-xs"
                  />
                </label>
                <button type="button" onClick={requestGatePass} className="mono-btn mono-btn-primary w-full py-2.5">
                  Generate QR Gate-Pass
                </button>
              </div>

              <div className="space-y-2">
                <div className="mono-kicker">Issued Passes</div>
                <div className="border-t border-[var(--rule)] bg-[var(--bg-plane)]">
                  {gatePasses.map((gp) => (
                    <div
                      key={gp.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--rule)] text-xs"
                    >
                      <div>
                        <div className="font-mono-editorial font-medium text-[var(--ink)]">
                          {gp.id} / {gp.type}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--ink-faint)]">
                          {gp.destination} / Return {gp.returnTime}
                        </div>
                      </div>
                      <span className={`status-tag ${gp.status === "APPROVED" ? "status-tag-sage" : "status-tag-copper"}`}>
                        {gp.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 04.2 Indian Scholarship & Student Credit Matcher */}
            <section className="space-y-4">
              <div className="flex items-baseline gap-3 pb-3 border-b border-[var(--rule)]">
                <span className="font-mono-editorial text-[11px] text-[var(--accent)]">04.2</span>
                <h2 className="font-display text-2xl font-normal m-0">
                  Indian Scholarship &amp; Student Credit Matcher
                </h2>
              </div>

              <div className="border border-[var(--rule)] bg-[var(--bg-plane)] p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1.5">
                    <span className="mono-kicker block">State</span>
                    <select
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="field-control font-mono-editorial text-xs"
                    >
                      <option>Maharashtra</option>
                      <option>Bihar</option>
                      <option>Karnataka</option>
                    </select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="mono-kicker block">Category</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="field-control font-mono-editorial text-xs"
                    >
                      <option>EWS</option>
                      <option>General</option>
                      <option>OBC</option>
                      <option>SC/ST</option>
                    </select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="mono-kicker block">Family Income (INR)</span>
                    <input
                      type="number"
                      value={income}
                      onChange={(e) => setIncome(Number(e.target.value))}
                      className="field-control font-mono-editorial text-xs"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="mono-kicker block">Gender</span>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="field-control font-mono-editorial text-xs"
                    >
                      <option>Male</option>
                      <option>Female</option>
                    </select>
                  </label>
                  <label className="space-y-1.5 col-span-2">
                    <span className="mono-kicker block">Current CGPA</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={10}
                      value={cgpa}
                      onChange={(e) => setCgpa(Math.min(10, Math.max(0, Number(e.target.value))))}
                      className="field-control font-mono-editorial text-xs"
                    />
                  </label>
                </div>

                <button type="button" onClick={checkEligibility} className="mono-btn mono-btn-primary w-full py-2.5">
                  Match Eligible Schemes
                </button>
              </div>

              <div className="border-t border-[var(--rule)] bg-[var(--bg-plane)]">
                {schemes.map((s) => {
                  const pct = Math.round(s.match_score * 100);
                  return (
                    <article key={s.scheme_id} className="p-4 border-b border-[var(--rule)] space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-lg font-normal leading-snug m-0">{s.name}</h3>
                        <span className={`status-tag ${pct >= 85 ? "status-tag-sage" : ""}`}>{pct}%</span>
                      </div>
                      <div className="font-mono-editorial text-[11px] text-[var(--accent)]">{s.benefit}</div>
                      <div className="text-[11px] text-[var(--ink-faint)]">
                        {s.provider}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        Docs: {s.required_documents.join(", ")}
                      </div>
                      <div className="pt-1">
                        <a
                          href={s.official_portal}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono-editorial text-[11px] uppercase tracking-[0.07em] text-[var(--ink-muted)] hover:text-[var(--accent)] underline underline-offset-4"
                        >
                          Official Portal
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="site-footer">
        <div className="monograph-container flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <span className="wordmark">
              <span className="wordmark-mark" aria-hidden="true" />
              <span>CampusOS</span>
            </span>
            <p className="mt-1.5 font-mono-editorial text-[11px] text-[var(--ink-faint)] m-0">
              Nashik, India / Zero tracking cookies / Static edge delivery
            </p>
          </div>

          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 list-none m-0 p-0 font-mono-editorial text-[11px] uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            <li>
              <a
                href="https://satyamkumar.me/"
                rel="noopener noreferrer"
                className="no-underline hover:text-[var(--ink)] border-b border-transparent hover:border-[var(--accent)] pb-0.5 transition-colors"
              >
                satyamkumar.me
              </a>
            </li>
            <li>
              <a
                href="https://satyamkumar.me/privacy.html"
                rel="noopener noreferrer"
                className="no-underline hover:text-[var(--ink)] border-b border-transparent hover:border-[var(--accent)] pb-0.5 transition-colors"
              >
                Privacy
              </a>
            </li>
            <li>
              <a
                href="https://satyamkumar.me/terms.html"
                rel="noopener noreferrer"
                className="no-underline hover:text-[var(--ink)] border-b border-transparent hover:border-[var(--accent)] pb-0.5 transition-colors"
              >
                Terms
              </a>
            </li>
            <li>
              <a
                href="https://github.com/Satyamjha108/campus-os"
                target="_blank"
                rel="noopener noreferrer"
                className="no-underline hover:text-[var(--ink)] border-b border-transparent hover:border-[var(--accent)] pb-0.5 transition-colors"
              >
                GitHub
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
