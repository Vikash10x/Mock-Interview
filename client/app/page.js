"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startInterview, getHistory, getVisitorCount, parseResumePdf } from "./api";

const ROLES = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "DSA / Problem Solving",
  "Data Analyst",
  "HR Round",
];
const LEVELS = ["easy", "medium", "hard"];
const LANGS = ["English", "Hinglish", "Hindi"];
const COMPANY_STYLES = [
  "General / Standard",
  "Campus / Service-Based (TCS, Infosys, Wipro)",
  "Product / FAANG Style (DSA + System Design)",
  "Startup Style (Practical & Debugging)",
  "Amazon Leadership Principles (Behavioral)",
];

const QUICK_TOPICS = [
  "React Hooks",
  "Node.js Event Loop",
  "SQL Queries",
  "System Design",
  "JavaScript Async & Closures",
  "DSA & Complexity",
  "REST APIs & Auth",
];

export default function Setup() {
  const router = useRouter();
  const [role, setRole] = useState(ROLES[0]);
  const [companyStyle, setCompanyStyle] = useState(COMPANY_STYLES[0]);
  const [focusTopic, setFocusTopic] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [language, setLanguage] = useState("English");
  const [totalQuestions, setTotal] = useState(5);
  const [isTimed, setIsTimed] = useState(false);
  const [resume, setResume] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [pdfName, setPdfName] = useState("");
  const [pdfParsing, setPdfParsing] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [visitorCount, setVisitorCount] = useState(null);

  useEffect(() => {
    const loadHistory = () => getHistory().then(setHistory).catch(() => {});
    loadHistory();
    getVisitorCount().then(setVisitorCount).catch(() => {});
    window.addEventListener("mock-sync-updated", loadHistory);
    return () => window.removeEventListener("mock-sync-updated", loadHistory);
  }, []);

  async function handlePdfFile(file) {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setPdfError("Please upload a PDF file only.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setPdfError("PDF size must be 3MB or less.");
      return;
    }
    setPdfParsing(true);
    setPdfError("");
    try {
      const data = await parseResumePdf(file);
      setResume(data.text);
      setPdfName(data.fileName || file.name);
    } catch (err) {
      setPdfError(err.message);
    } finally {
      setPdfParsing(false);
    }
  }

  async function begin() {
    setLoading(true);
    setError("");
    try {
      const data = await startInterview({
        role,
        companyStyle,
        focusTopic,
        difficulty,
        language,
        totalQuestions,
        isTimed,
        resume,
        jobDescription,
      });
      router.push(`/interview/${data.id}`);
    } catch (e) {
      setError(e.message);
      setLoading(false);
    }
  }

  const completed = history.filter((h) => h.status === "done");
  const scored = completed.filter((h) => typeof h.summary?.overallScore === "number");
  const avgScore = scored.length
    ? Math.round(scored.reduce((acc, h) => acc + h.summary.overallScore, 0) / scored.length)
    : null;
  const peakScore = scored.length
    ? Math.max(...scored.map((h) => h.summary.overallScore))
    : null;

  const scoredChronological = scored.slice().reverse().slice(-8);

  return (
    <>
      {/* Hero Header */}
      <div className="hero">
        <span className="hero-badge">✨ AI-Powered Interview Preparation</span>
        <h1>Create Your Custom Mock Interview</h1>
        <p className="lead">
          Practice realistic interviews with voice, live webcam, and tailored resume grilling — get instant scoring and feedback.
        </p>
      </div>

      {/* Main Split Configuration Card */}
      <section className="split-card">
        <div className="split-grid">
          {/* Left Pane: Interview Settings */}
          <div className="split-pane">
            <div className="pane-header">
              <div className="pane-title">
                <span className="pane-icon">🎯</span>
                <span>Interview Settings</span>
              </div>
              <span className="badge-tag">Required</span>
            </div>

            <label style={{ marginTop: 4 }}>Target Role</label>
            <div className="chips">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  className="chip"
                  aria-pressed={role === r}
                  onClick={() => setRole(r)}
                >
                  {r}
                </button>
              ))}
            </div>

            <label>Target Company Style</label>
            <div className="chips">
              {COMPANY_STYLES.map((cs) => (
                <button
                  key={cs}
                  type="button"
                  className="chip"
                  aria-pressed={companyStyle === cs}
                  onClick={() => setCompanyStyle(cs)}
                >
                  {cs}
                </button>
              ))}
            </div>

            <label>Difficulty Level</label>
            <div className="chips">
              {LEVELS.map((l) => (
                <button
                  key={l}
                  type="button"
                  className="chip"
                  aria-pressed={difficulty === l}
                  onClick={() => setDifficulty(l)}
                  style={{ textTransform: "capitalize" }}
                >
                  {l}
                </button>
              ))}
            </div>

            <label>Language</label>
            <div className="chips">
              {LANGS.map((l) => (
                <button
                  key={l}
                  type="button"
                  className="chip"
                  aria-pressed={language === l}
                  onClick={() => setLanguage(l)}
                >
                  {l}
                </button>
              ))}
            </div>

            <label>Interview Mode</label>
            <div className="chips">
              <button
                type="button"
                className="chip"
                aria-pressed={!isTimed}
                onClick={() => setIsTimed(false)}
              >
                🌱 Relaxed (No Timer)
              </button>
              <button
                type="button"
                className="chip"
                aria-pressed={isTimed}
                onClick={() => setIsTimed(true)}
              >
                ⏱️ Timed (2m / Q)
              </button>
            </div>

            <label htmlFor="count">Number of Questions: {totalQuestions}</label>
            <input
              id="count"
              type="range"
              min="2"
              max="10"
              value={totalQuestions}
              onChange={(e) => setTotal(+e.target.value)}
            />

            <label htmlFor="focusTopic">
              🎯 Specific Topic Drill <span className="badge-tag" style={{ marginLeft: 6 }}>Optional</span>
            </label>
            <div className="chips" style={{ marginBottom: 8 }}>
              <button
                type="button"
                className="chip"
                aria-pressed={!focusTopic}
                onClick={() => setFocusTopic("")}
              >
                All Topics (Full Mock)
              </button>
              {QUICK_TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="chip"
                  aria-pressed={focusTopic === t}
                  onClick={() => setFocusTopic(focusTopic === t ? "" : t)}
                >
                  {t}
                </button>
              ))}
            </div>
            <input
              id="focusTopic"
              type="text"
              value={focusTopic}
              onChange={(e) => setFocusTopic(e.target.value)}
              placeholder="Or type any custom topic (e.g. Redux, Docker, OOPs, Joins)..."
            />
          </div>

          {/* Right Pane: Resume & Job Description */}
          <div className="split-pane">
            <div className="pane-header">
              <div className="pane-title">
                <span className="pane-icon">📄</span>
                <span>Tailor With Resume & JD</span>
              </div>
              <span className="badge-tag green">Recommended</span>
            </div>

            <label htmlFor="jd" style={{ marginTop: 4 }}>
              Target Job Description (JD)
            </label>
            <textarea
              id="jd"
              style={{ minHeight: 104 }}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder='Paste the full job description here...&#10;&#10;e.g. "Frontend Engineer requiring proficiency in React, Next.js, and state management..."'
            />

            <label style={{ marginTop: 14 }}>
              Upload Resume <span className="badge-tag green" style={{ marginLeft: 6 }}>PDF</span>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              style={{ display: "none" }}
              onChange={(e) => handlePdfFile(e.target.files?.[0])}
            />

            {pdfName ? (
              <div className="uploaded-file-pill">
                <span>📄 {pdfName} (Extracted ✓)</span>
                <button
                  type="button"
                  className="speaker-btn"
                  style={{ padding: "3px 8px", fontSize: "0.75rem" }}
                  onClick={() => {
                    setPdfName("");
                    setResume("");
                    setPdfError("");
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  ✕ Remove
                </button>
              </div>
            ) : (
              <div
                className={`dropzone ${dragActive ? "active" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handlePdfFile(e.dataTransfer.files?.[0]);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
              >
                <div className="dropzone-icon">{pdfParsing ? "⏳" : "⬆️"}</div>
                <span className="dropzone-title">
                  {pdfParsing ? "Extracting text from PDF…" : "Click to upload or drag & drop"}
                </span>
                <span className="dropzone-sub">PDF only &bull; Maximum 3MB</span>
              </div>
            )}

            {pdfError && <p className="error" style={{ marginTop: 6 }}>{pdfError}</p>}

            <div className="or-divider">OR</div>

            <label htmlFor="resume" style={{ marginTop: 4 }}>
              Quick Self-Description / Paste Resume
            </label>
            <textarea
              id="resume"
              style={{ minHeight: 88 }}
              value={resume}
              onChange={(e) => setResume(e.target.value)}
              placeholder="Briefly describe your experience, key skills, or paste resume text if you don't have a PDF handy..."
            />

            <div className="tip-box">
              <span>💡</span>
              <span>
                Adding your Resume or JD helps the AI generate personalized questions instead of generic ones.
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Card Footer Action Bar */}
        <div className="card-footer">
          <div className="card-footer-info">
            <span className="card-footer-title">✨ AI-Powered Dynamic Interview</span>
            <span className="card-footer-sub">
              Voice (Mic), Code Editor &amp; instant rubric evaluation included
            </span>
          </div>
          <button
            className="btn"
            style={{ marginTop: 0 }}
            onClick={begin}
            disabled={loading}
          >
            {loading ? "Preparing your first question…" : "✨ Start Mock Interview →"}
          </button>
        </div>
        {error && (
          <div style={{ padding: "0 28px 18px" }}>
            <p className="error" style={{ margin: 0 }}>{error}</p>
          </div>
        )}
      </section>

      {/* Previous Interviews & Analytics */}
      <section id="history" className="history" style={{ marginTop: 44 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
          <div>
            <h2>Previous Interviews</h2>
            <p className="muted" style={{ margin: 0, fontSize: "0.92rem" }}>
              Access your previously generated interview reports and track your progress.
            </p>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              className="speaker-btn"
              style={{ fontSize: "0.8rem" }}
              onClick={() => {
                if (window.confirm("Are you sure you want to clear your local interview history on this device?")) {
                  localStorage.removeItem("mock_user_id");
                  setHistory([]);
                }
              }}
            >
              🗑️ Clear History
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="empty-history">
            <div style={{ fontSize: "1.8rem", marginBottom: 6 }}>📄</div>
            <strong style={{ color: "var(--ink)", display: "block", marginBottom: 2 }}>
              No interview reports yet
            </strong>
            <span style={{ fontSize: "0.88rem" }}>
              Start your first mock interview above to see your score analytics here.
            </span>
          </div>
        ) : (
          <>
            {/* Quick Metrics Cards */}
            <div className="analytics-grid">
              <div className="metric-card">
                <span className="metric-val">{history.length}</span>
                <span className="metric-label">Total Sessions</span>
              </div>
              <div className="metric-card">
                <span className="metric-val">{completed.length}</span>
                <span className="metric-label">Completed</span>
              </div>
              <div className="metric-card">
                <span className="metric-val">{avgScore !== null ? `${avgScore}%` : "-"}</span>
                <span className="metric-label">Avg. Score</span>
              </div>
              <div className="metric-card">
                <span className="metric-val" style={{ color: "var(--good)" }}>
                  {peakScore !== null ? `${peakScore}%` : "-"}
                </span>
                <span className="metric-label">Peak Score</span>
              </div>
            </div>

            {/* Recent Score Trend Visualization */}
            {scoredChronological.length >= 2 && (
              <div className="sparkline-container">
                <div className="sparkline-header">
                  <span>Score Progression (Recent Interviews)</span>
                  <span>Out of 100</span>
                </div>
                <div className="sparkline-bars">
                  {scoredChronological.map((item, idx) => {
                    const sc = item.summary.overallScore;
                    let barColor = "var(--accent)";
                    if (sc >= 80) barColor = "var(--good)";
                    else if (sc < 50) barColor = "var(--warn)";

                    return (
                      <div className="sparkline-col" key={item._id || idx}>
                        <div
                          className="sparkline-bar"
                          style={{
                            height: `${Math.max(sc, 10)}%`,
                            background: barColor,
                          }}
                          title={`${item.role}: ${sc}/100`}
                        />
                        <span className="sparkline-label">{sc}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="history-card">
              {history.map((h) => (
                <Link key={h._id} href={h.status === "done" ? `/report/${h._id}` : `/interview/${h._id}`}>
                  <span>
                    <strong>{h.role}</strong>{" "}
                    <span className="muted" style={{ textTransform: "capitalize" }}>
                      ({h.difficulty})
                    </span>
                    {h.focusTopic && (
                      <span className="badge-tag green" style={{ marginLeft: 8 }}>
                        🎯 {h.focusTopic}
                      </span>
                    )}
                  </span>
                  <span className="muted" style={{ fontWeight: 700 }}>
                    {h.status === "done" ? (
                      <span style={{ color: (h.summary?.overallScore ?? 0) >= 70 ? "var(--good)" : "var(--ink)" }}>
                        {h.summary?.overallScore ?? "-"}/100 →
                      </span>
                    ) : (
                      "Resume →"
                    )}
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>

      <footer style={{ marginTop: 48, textAlign: "center", borderTop: "1px solid var(--line)", paddingTop: 22 }}>
        <p className="muted" style={{ fontSize: "0.85rem", margin: "0 0 10px" }}>
          MockPilot AI &bull; Next.js &bull; Express &bull; Gemini AI
        </p>
        {visitorCount !== null && (
          <div className="visitor-badge" title="Total Website Visits">
            <span className="visitor-badge-label">Visitors</span>
            <span className="visitor-badge-count">{visitorCount.toLocaleString()}</span>
          </div>
        )}
      </footer>
    </>
  );
}
