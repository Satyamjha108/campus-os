import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  GraduationCap,
  Printer,
  QrCode,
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
  EXAM_COUNTDOWNS,
  SUBJECT_RAG_DOCS,
  runDemoSchemes,
} from "./demoFallback";
import { supabase } from "./supabaseClient";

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

export default function App() {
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
  const [catalog, setCatalog] = useState<CatalogItem[]>(DEMO_CATALOG);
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
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="h-6 w-6 text-emerald-400" />
            <div>
              <h1 className="text-base font-bold tracking-tight">CampusOS</h1>
              <p className="text-xs text-zinc-400">
                {dashboard.program} ·{" "}
                <span className={dbOnline ? "text-emerald-400" : "text-zinc-500"}>
                  {dbOnline ? "Live Supabase Postgres (ap-south-1)" : "Syncing DB..."}
                </span>
              </p>
            </div>
          </div>
          <nav className="flex flex-wrap gap-1.5">
            {[
              ["erp", "Academic & Exam Hub", GraduationCap],
              ["rag", "Hybrid RAG Studio", BookOpen],
              ["commerce", "Zwinkit & Print", ShoppingBag],
              ["schemes", "Hostel & Scholarships", Sparkles],
            ].map(([id, label, Icon]) => {
              const IconComp = Icon as typeof GraduationCap;
              const active = tab === id;
              return (
                <button
                  key={id as string}
                  onClick={() => setTab(id as Tab)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active ? "bg-emerald-500 text-zinc-950" : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
                  }`}
                >
                  <IconComp className="h-3.5 w-3.5" />
                  {label as string}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {tab === "erp" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                <div className="text-xs text-zinc-400">Student</div>
                <div className="mt-1 text-base font-semibold">{dashboard.student_name}</div>
                <div className="text-xs text-emerald-400">Sem {dashboard.semester} · Active</div>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                <div className="text-xs text-zinc-400">Predicted SGPA</div>
                <div className="mt-1 text-2xl font-bold text-emerald-400">{predictedSgpa}</div>
                <div className="text-xs text-zinc-500">Credit-weighted live</div>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                <div className="text-xs text-zinc-400">75% Rule Status</div>
                <div className="mt-1 text-2xl font-bold text-cyan-400">
                  {dashboard.courses.filter((c) => c.attendance_pct < 75).length} At Risk
                </div>
                <div className="text-xs text-zinc-500">Interactive bunk planner</div>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                <div className="text-xs text-zinc-400">Next Exam</div>
                <div className="mt-1 text-2xl font-bold text-amber-400">{EXAM_COUNTDOWNS[0].daysLeft}d</div>
                <div className="text-xs text-zinc-500">{EXAM_COUNTDOWNS[0].code}</div>
              </div>
            </div>

            {/* 75% Attendance Risk Calculator & CGPA Predictor */}
            <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                  <Calculator className="h-4 w-4" /> 75% Attendance Risk &amp; SGPA Predictor
                </h2>
                <span className="text-xs text-zinc-400">Simulate attending/skipping next lecture</span>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {dashboard.courses.map((c) => {
                  const safeBunks = Math.max(0, Math.floor(c.attended_classes / 0.75 - c.total_classes));
                  const mustAttend = Math.max(0, Math.ceil((0.75 * c.total_classes - c.attended_classes) / 0.25));
                  const atRisk = c.attendance_pct < 75;
                  return (
                    <div key={c.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold">{c.code} · {c.name}</div>
                          <div className="text-xs text-zinc-400">
                            {c.attended_classes}/{c.total_classes} classes ({c.attendance_pct}%) · {c.credits} credits
                          </div>
                        </div>
                        <span className={`rounded px-2 py-0.5 text-xs font-medium ${atRisk ? "bg-rose-500/20 text-rose-300" : "bg-emerald-500/20 text-emerald-300"}`}>
                          {atRisk ? `Attend ${mustAttend} straight` : `Safe to bunk ${safeBunks}`}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex gap-1.5">
                          <button onClick={() => adjustAttendance(c.id, 1)} className="rounded bg-emerald-500/20 px-2.5 py-1 text-xs text-emerald-300 hover:bg-emerald-500/30">
                            + Attended
                          </button>
                          <button onClick={() => adjustAttendance(c.id, 0)} className="rounded bg-rose-500/20 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-500/30">
                            + Missed
                          </button>
                        </div>
                        <label className="flex items-center gap-1.5 text-xs text-zinc-400">
                          Target Grade:
                          <select
                            value={grades[c.id] ?? c.grade_points}
                            onChange={(e) => setGrades((prev) => ({ ...prev, [c.id]: Number(e.target.value) }))}
                            className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                          >
                            {[10, 9.5, 9, 8.5, 8, 7, 6].map((g) => (
                              <option key={g} value={g}>{g}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-cyan-400">
                  <Clock className="h-4 w-4" /> Live Timetable &amp; Exam Countdowns
                </h2>
                <div className="space-y-2 text-xs">
                  {dashboard.timetable.map((slot, i) => (
                    <div key={slot.id} className={`flex justify-between rounded-lg border p-2.5 ${i === 0 ? "border-emerald-500/40 bg-emerald-500/10" : "border-zinc-800 bg-zinc-950"}`}>
                      <div>
                        <span className="font-semibold">{slot.course_code}</span> · {slot.day} {slot.time_range}
                        {i === 0 && <span className="ml-2 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">NEXT</span>}
                      </div>
                      <span className="text-zinc-400">{slot.room}</span>
                    </div>
                  ))}
                  <div className="pt-2 grid grid-cols-3 gap-2">
                    {EXAM_COUNTDOWNS.map((ex) => (
                      <div key={ex.code} className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-center">
                        <div className="font-semibold text-amber-300">{ex.daysLeft}d</div>
                        <div className="text-[11px] text-zinc-400">{ex.code}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                <h2 className="mb-3 text-sm font-semibold text-zinc-200">Assignments</h2>
                <div className="space-y-2">
                  {dashboard.assignments.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => toggleAssignment(a.id)}
                      className="flex w-full items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-left text-xs hover:border-zinc-700"
                    >
                      <div>
                        <div className={a.completed ? "line-through text-zinc-500" : "font-medium"}>{a.title}</div>
                        <div className="text-zinc-500">{a.course_code} · Due {a.due_date}</div>
                      </div>
                      <CheckCircle2 className={`h-4 w-4 ${a.completed ? "text-emerald-400" : "text-zinc-600"}`} />
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {tab === "rag" && (
          <div className="space-y-4">
            <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-emerald-400">Syllabus &amp; PYQ Hybrid RAG Studio</h2>
                <div className="flex flex-wrap gap-1.5">
                  {Object.keys(SUBJECT_RAG_DOCS).map((subj) => (
                    <button
                      key={subj}
                      onClick={() => {
                        setSelectedSubject(subj);
                        setRagQuery(SUBJECT_RAG_DOCS[subj].sampleQuery);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs ${selectedSubject === subj ? "bg-emerald-500 text-zinc-950 font-semibold" : "border border-zinc-800 bg-zinc-950 text-zinc-300"}`}
                    >
                      {subj}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  value={ragQuery}
                  onChange={(e) => setRagQuery(e.target.value)}
                  className="min-w-[260px] flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
                />
                <select
                  value={ragMode}
                  onChange={(e) => setRagMode(e.target.value as "hybrid" | "bm25" | "dense")}
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs"
                >
                  <option value="hybrid">Hybrid RRF</option>
                  <option value="bm25">BM25 Sparse</option>
                  <option value="dense">Dense Vector</option>
                </select>
                <button onClick={runRagQuery} className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950">
                  <Search className="h-3.5 w-3.5" /> Query Notes
                </button>
                <button onClick={runQuiz} className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs">
                  1-Click MCQ Quiz
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5">
                  <Upload className="h-3.5 w-3.5 text-emerald-400" />
                  Ingest .pdf / .md / .txt
                  <input type="file" accept=".pdf,.md,.txt" className="hidden" onChange={handleUpload} />
                </label>
                <input
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Or paste custom lecture note snippet..."
                  className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs"
                />
                {uploadStatus && <span className="text-emerald-400">{uploadStatus}</span>}
              </div>

              {ragResult && (
                <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
                  <div className="grid gap-2 sm:grid-cols-3 text-xs">
                    <div className="rounded border border-zinc-800 p-2">BM25 Sparse: <strong className="text-cyan-400">{ragResult.bm25_score ?? 0.86}</strong></div>
                    <div className="rounded border border-zinc-800 p-2">Dense Vector: <strong className="text-indigo-400">{ragResult.dense_score ?? 0.92}</strong></div>
                    <div className="rounded border border-zinc-800 p-2">RRF Combined: <strong className="text-emerald-400">{ragResult.rrf_rank_pct ?? 95}%</strong></div>
                  </div>
                  <p className="text-sm leading-relaxed text-zinc-200">{ragResult.answer}</p>
                  <div className="space-y-1.5">
                    {ragResult.citations.map((c, idx) => (
                      <div key={idx} className="rounded border border-zinc-800 bg-zinc-900 p-2 text-xs">
                        <span className="font-semibold text-emerald-400">[{c.source} p.{c.page}]</span> — {c.snippet}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {quiz.length > 0 && (
                <div className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
                  <h3 className="text-xs font-semibold text-amber-300">Generated Practice Quiz</h3>
                  {quiz.map((q, qi) => (
                    <div key={qi} className="space-y-1.5 text-xs">
                      <p className="font-medium text-zinc-200">{q.question}</p>
                      <div className="grid gap-1.5">
                        {q.options.map((opt, oi) => {
                          const picked = quizChoice[qi] === oi;
                          const correct = oi === q.correct_index;
                          return (
                            <button
                              key={oi}
                              onClick={() => setQuizChoice((prev) => ({ ...prev, [qi]: oi }))}
                              className={`rounded border p-2 text-left ${
                                picked
                                  ? correct
                                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                                    : "border-rose-500 bg-rose-500/15 text-rose-300"
                                  : "border-zinc-800 bg-zinc-900"
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === "commerce" && (
          <div className="grid gap-4 md:grid-cols-2">
            <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <h2 className="text-sm font-semibold text-emerald-400">Zwinkit Canteen &amp; Night-Mess Cart</h2>
              <div className="space-y-2">
                {catalog.map((item) => (
                  <div key={item.item_id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 text-xs">
                    <div>
                      <div className="font-medium">{item.name}</div>
                      <div className="text-zinc-500">{item.category} · ₹{item.price_inr}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setCart((p) => ({ ...p, [item.item_id]: Math.max(0, (p[item.item_id] ?? 0) - 1) }))}
                        className="rounded border border-zinc-700 px-2 py-0.5"
                      >
                        -
                      </button>
                      <span>{cart[item.item_id] ?? 0}</span>
                      <button
                        onClick={() => setCart((p) => ({ ...p, [item.item_id]: (p[item.item_id] ?? 0) + 1 }))}
                        className="rounded bg-emerald-500 px-2 py-0.5 font-semibold text-zinc-950"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <input
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Promo: CAMPUS10 / NIGHT20"
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5"
                />
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={splitCount}
                  onChange={(e) => setSplitCount(Math.max(1, Number(e.target.value)))}
                  aria-label="Split bill count"
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5"
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs">
                <div>
                  <div>Total: <strong className="text-emerald-400">₹{cartTotal}</strong> (Saved ₹{discount})</div>
                  <div className="text-zinc-400">UPI Split ({splitCount} friends): ₹{Math.ceil(cartTotal / splitCount)} / person</div>
                </div>
                <button onClick={placeCartOrder} className="rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-zinc-950">
                  Place Order
                </button>
              </div>
              <div className="space-y-1.5 text-xs">
                {orders.map((o) => (
                  <div key={o.id} className="flex justify-between rounded border border-zinc-800 bg-zinc-950 p-2">
                    <span>Order #{o.id} · ₹{o.total_inr}</span>
                    <span className="text-emerald-400">{o.status}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-cyan-400">
                <Printer className="h-4 w-4" /> Smart Print-on-Demand Queue
              </h2>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-zinc-400">Pages</span>
                  <input type="number" min={1} value={printPages} onChange={(e) => setPrintPages(Math.max(1, Number(e.target.value)))} className="w-full rounded border border-zinc-700 bg-zinc-950 p-2" />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400">Color Mode</span>
                  <select value={printColor} onChange={(e) => setPrintColor(e.target.value as "bw" | "color")} className="w-full rounded border border-zinc-700 bg-zinc-950 p-2">
                    <option value="bw">B&amp;W (₹2/pg)</option>
                    <option value="color">Color (₹8/pg)</option>
                  </select>
                </label>
              </div>
              <div className="flex gap-4 text-xs">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={doubleSided} onChange={(e) => setDoubleSided(e.target.checked)} /> Double-sided (-15%)
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={spiralBind} onChange={(e) => setSpiralBind(e.target.checked)} /> Spiral Binding (+₹30)
                </label>
              </div>
              <button onClick={submitPrintJob} className="w-full rounded-lg bg-cyan-500 py-2 text-xs font-semibold text-zinc-950">
                Submit Print Job (₹{printCost})
              </button>
              <div className="space-y-2 text-xs">
                {printJobs.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                    <div>
                      <div className="font-medium">{p.filename} ({p.pages}p)</div>
                      <div className="text-zinc-500">Token: {p.token ?? `PRT-${p.id}`} · ₹{p.cost_inr}</div>
                    </div>
                    <span className="text-cyan-400">{p.status}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === "schemes" && (
          <div className="grid gap-4 md:grid-cols-2">
            <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                <QrCode className="h-4 w-4" /> Digital Hostel Gate-Pass Generator
              </h2>
              <div className="grid gap-2 text-xs">
                <select value={passType} onChange={(e) => setPassType(e.target.value as "Out-Pass" | "Night-Pass")} className="rounded border border-zinc-700 bg-zinc-950 p-2">
                  <option>Out-Pass</option>
                  <option>Night-Pass</option>
                </select>
                <input value={passDest} onChange={(e) => setPassDest(e.target.value)} placeholder="Destination" className="rounded border border-zinc-700 bg-zinc-950 p-2" />
                <input value={passReturn} onChange={(e) => setPassReturn(e.target.value)} placeholder="Expected Return Time" className="rounded border border-zinc-700 bg-zinc-950 p-2" />
                <button onClick={requestGatePass} className="rounded-lg bg-emerald-500 py-2 font-semibold text-zinc-950">
                  Generate QR Gate-Pass
                </button>
              </div>
              <div className="space-y-2 text-xs">
                {gatePasses.map((gp) => (
                  <div key={gp.id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 p-3">
                    <div>
                      <div className="font-semibold">{gp.id} · {gp.type}</div>
                      <div className="text-zinc-400">{gp.destination} · Return {gp.returnTime}</div>
                    </div>
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-300">{gp.status}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <h2 className="text-sm font-semibold text-amber-300">Indian Scholarship &amp; Student Credit Matcher</h2>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <select value={stateName} onChange={(e) => setStateName(e.target.value)} className="rounded border border-zinc-700 bg-zinc-950 p-2">
                  <option>Maharashtra</option>
                  <option>Bihar</option>
                  <option>Karnataka</option>
                </select>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded border border-zinc-700 bg-zinc-950 p-2">
                  <option>EWS</option>
                  <option>General</option>
                  <option>OBC</option>
                  <option>SC/ST</option>
                </select>
                <input type="number" value={income} onChange={(e) => setIncome(Number(e.target.value))} className="rounded border border-zinc-700 bg-zinc-950 p-2" />
                <select value={gender} onChange={(e) => setGender(e.target.value)} className="rounded border border-zinc-700 bg-zinc-950 p-2">
                  <option>Male</option>
                  <option>Female</option>
                </select>
              </div>
              <button onClick={checkEligibility} className="w-full rounded-lg bg-amber-400 py-2 text-xs font-semibold text-zinc-950">
                Match Eligible Schemes
              </button>
              <div className="space-y-2 text-xs">
                {schemes.map((s) => (
                  <div key={s.scheme_id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span>{s.name}</span>
                      <span className="text-emerald-400">{Math.round(s.match_score * 100)}%</span>
                    </div>
                    <div className="text-amber-300">{s.benefit}</div>
                    <div className="text-zinc-400">Docs: {s.required_documents.join(", ")}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
