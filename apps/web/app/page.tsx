"use client"

import { useMemo, useState } from "react"
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Code2,
  Compass,
  Flame,
  Layers3,
  Menu,
  MessageSquareText,
  MoreHorizontal,
  Play,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from "lucide-react"

type Lesson = { title: string; duration: string; kind: string; detail: string }
type Module = { title: string; lessons: Lesson[] }
type Course = {
  id: number
  title: string
  topic: string
  description: string
  level: string
  duration: string
  progress: number
  accent: string
  modules: Module[]
}

const starterModules = (topic: string): Module[] => [
  {
    title: `01 · The ${topic} landscape`,
    lessons: [
      { title: `What ${topic} is (and what it isn't)`, duration: "8 min", kind: "Read", detail: `Build a clear mental model of ${topic}, where it fits in modern software, and the problems it is best suited to solve.` },
      { title: "Map the moving parts", duration: "12 min", kind: "Watch", detail: "Walk through the core concepts and see how the pieces connect in a small, real world example." },
      { title: "Quick knowledge check", duration: "5 min", kind: "Practice", detail: "A short set of questions to check your understanding before moving on." },
    ],
  },
  {
    title: "02 · Build your foundations",
    lessons: [
      { title: "Set up a practical workspace", duration: "15 min", kind: "Build", detail: "Get a lightweight development environment ready and follow along with a guided first exercise." },
      { title: "Your first working example", duration: "20 min", kind: "Build", detail: "Put the essential ideas into practice with a small project designed around your current level." },
    ],
  },
  {
    title: "03 · Apply it to a real project",
    lessons: [
      { title: "Design a solution", duration: "18 min", kind: "Project", detail: "Turn a realistic product problem into a plan, with tradeoffs and a clear definition of done." },
      { title: "Ship, reflect, and go further", duration: "10 min", kind: "Review", detail: "Review your work, identify the next skill to strengthen, and capture a project you can share." },
    ],
  },
]

const initialCourses: Course[] = [
  {
    id: 1,
    title: "AI agents, from idea to working system",
    topic: "AI agents",
    description: "Design, build, and evaluate your first useful AI agent.",
    level: "Intermediate",
    duration: "4 weeks",
    progress: 38,
    accent: "violet",
    modules: [
      {
        title: "01 · Agent fundamentals",
        lessons: [
          { title: "What makes an AI agent?", duration: "9 min", kind: "Read", detail: "Understand the difference between a model call and an agent: goals, tools, state, and a feedback loop." },
          { title: "The agent loop, visualized", duration: "14 min", kind: "Watch", detail: "Follow a request through planning, tool use, observation, and a grounded final response." },
          { title: "Choose the right level of autonomy", duration: "6 min", kind: "Practice", detail: "Compare common agent patterns and decide when a simple workflow is the better choice." },
        ],
      },
      ...starterModules("AI agents").slice(1),
    ],
  },
  {
    id: 2,
    title: "Microservices that scale gracefully",
    topic: "Microservices",
    description: "Build a service boundary that makes sense, then make it reliable.",
    level: "Beginner friendly",
    duration: "5 weeks",
    progress: 12,
    accent: "blue",
    modules: [
      {
        title: "01 · From monolith to services",
        lessons: [
          { title: "When should you split a service?", duration: "10 min", kind: "Read", detail: "Explore the signals that suggest a service boundary and the costs of adding distributed complexity too early." },
          { title: "Find a domain boundary", duration: "16 min", kind: "Build", detail: "Use a simple domain mapping exercise to uncover cohesive areas of responsibility." },
        ],
      },
      ...starterModules("microservices").slice(1),
    ],
  },
]

const promptIdeas = ["AI research", "AI agents", "Microservices", "System design"]
const questions = [
  { label: "What are you working towards?", sub: "We'll shape the projects around what matters to you.", options: ["Grow in my current role", "Prepare for a new role", "Build a project of my own"] },
  { label: "Where are you starting from?", sub: "No judgement. This helps us find the right pace.", options: ["Just getting started", "I know the basics", "I have hands-on experience"] },
  { label: "How much time can you make each week?", sub: "Your plan will fit around your real schedule.", options: ["1–2 hours", "3–5 hours", "6+ hours"] },
]

export default function Page() {
  const [courses, setCourses] = useState(initialCourses)
  const [topic, setTopic] = useState("")
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<string[]>([])
  const [activeCourse, setActiveCourse] = useState(1)
  const [openModule, setOpenModule] = useState(0)
  const [openLesson, setOpenLesson] = useState("01 · Agent fundamentals::What makes an AI agent?")
  const [completed, setCompleted] = useState<string[]>([])
  const [notice, setNotice] = useState("")
  const [mobileMenu, setMobileMenu] = useState(false)
  const [view, setView] = useState<"learn" | "paths">("learn")
  const selectedCourse = useMemo(() => courses.find((course) => course.id === activeCourse) ?? courses[0], [courses, activeCourse])

  const beginQuestions = (value = topic) => {
    const cleanTopic = value.trim()
    if (!cleanTopic) {
      setNotice("Add a skill or topic to get started.")
      return
    }
    setTopic(cleanTopic)
    setAnswers([])
    setStep(1)
    setNotice("")
  }

  const generateCourse = () => {
    const titleTopic = topic.trim() || "Tech skills"
    const course: Course = {
      id: Date.now(),
      title: `${titleTopic}: your personalized learning path`,
      topic: titleTopic,
      description: `A practical plan shaped around ${answers[0]?.toLowerCase() ?? "your goals"} and your experience level.`,
      level: answers[1] === "Just getting started" ? "Beginner" : answers[1] === "I have hands-on experience" ? "Advanced" : "Intermediate",
      duration: answers[2] === "1–2 hours" ? "6 weeks" : answers[2] === "6+ hours" ? "3 weeks" : "4 weeks",
      progress: 0,
      accent: "lime",
      modules: starterModules(titleTopic),
    }
    setCourses((current) => [course, ...current])
    setActiveCourse(course.id)
    setOpenModule(0)
    setOpenLesson("")
    setStep(0)
    setView("paths")
    setNotice(`Your ${titleTopic} path is ready.`)
    window.setTimeout(() => setNotice(""), 4000)
  }

  const markComplete = (key: string) => {
    const courseId = key.split("::")[0]
    const next = completed.includes(key) ? completed.filter((item) => item !== key) : [...completed, key]
    setCompleted(next)
    setCourses((current) => current.map((course) => {
      if (String(course.id) !== courseId) return course
      const totalLessons = course.modules.reduce((total, module) => total + module.lessons.length, 0)
      const finishedLessons = next.filter((item) => item.startsWith(`${course.id}::`)).length
      return { ...course, progress: totalLessons ? Math.round((finishedLessons / totalLessons) * 100) : 0 }
    }))
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Breakthings home" onClick={() => { setView("learn"); setStep(0) }}>
          <span className="brand-mark"><Layers3 size={19} strokeWidth={2.4} /></span>
          <span>breakthings<span className="brand-period">.</span></span>
        </a>
        <button className="mobile-menu-button" aria-label="Toggle navigation" onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X size={20} /> : <Menu size={20} />}</button>
        <nav className={`main-nav ${mobileMenu ? "nav-open" : ""}`} aria-label="Main navigation">
          <button className={view === "learn" ? "nav-item active" : "nav-item"} onClick={() => { setView("learn"); setMobileMenu(false); setStep(0) }}><Compass size={17} /> Explore</button>
          <button className={view === "paths" ? "nav-item active" : "nav-item"} onClick={() => { setView("paths"); setMobileMenu(false); setStep(0) }}><BookOpen size={17} /> My paths <span className="nav-count">{courses.length}</span></button>
        </nav>
        <div className="topbar-right">
          <button className="icon-button help-button" aria-label="Help" onClick={() => setNotice("Your learning paths are personalized demo content. Ask us anything at hello@breakthings.dev.")}><CircleHelp size={19} /></button>
          <div className="profile"><span className="profile-avatar">S</span><span className="profile-name">Shravan</span><ChevronDown size={14} /></div>
        </div>
      </header>

      <div className="page-wrap" id="top">
        <section className="welcome-row">
          <div>
            <div className="eyebrow"><span className="eyebrow-dot" /> YOUR LEARNING SPACE</div>
            <h1>{view === "paths" ? "Your learning paths" : "Make your next skill yours."}</h1>
            <p className="welcome-copy">{view === "paths" ? "A little progress, consistently, goes a long way." : "Tell us what you want to learn. We'll meet you where you are."}</p>
          </div>
          <div className="streak-pill"><span className="streak-icon"><Flame size={17} /></span><span><b>4 day streak</b><small>Keep the momentum</small></span><ArrowUpRight size={15} className="streak-arrow" /></div>
        </section>

        {view === "learn" && <section className="prompt-panel">
          <div className="prompt-main">
            <div className="prompt-label"><Sparkles size={15} /> YOUR NEXT DEEP DIVE</div>
            <h2>What do you want to get good at?</h2>
            <p>Be as specific or broad as you like. Your course will be built around you.</p>
            <form className="prompt-form" onSubmit={(event) => { event.preventDefault(); beginQuestions() }}>
              <MessageSquareText size={19} className="prompt-icon" />
              <input aria-label="Skill you want to learn" value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. Build production-ready AI agents..." />
              <button type="submit" className="primary-button">Build my path <ArrowRight size={16} /></button>
            </form>
            <div className="prompt-suggestions"><span>Try</span>{promptIdeas.map((idea) => <button key={idea} onClick={() => beginQuestions(idea)}>{idea}<ArrowUpRight size={12} /></button>)}</div>
          </div>
          <div className="prompt-aside">
            <div className="orbit-icon"><Target size={27} strokeWidth={1.5} /></div>
            <span className="aside-kicker">BUILT AROUND YOU</span>
            <b>Your goals.<br />Your pace. Your path.</b>
            <span className="aside-caption">A few quick questions help us make it yours.</span>
            <div className="aside-rule"><span /></div>
            <div className="aside-meta"><span><Check size={13} /> No two paths alike</span><span><Clock3 size={13} /> Learn in small steps</span></div>
          </div>
        </section>}

        <div className="content-grid">
          <section className="courses-section">
            <div className="section-heading">
              <div><div className="section-kicker">PICK UP WHERE YOU LEFT OFF</div><h2>{view === "paths" ? "All your paths" : "Made for your next move"}</h2></div>
              <button className="text-button" onClick={() => setView(view === "paths" ? "learn" : "paths")}>{view === "paths" ? "Back to explore" : "View all paths"}<ArrowRight size={15} /></button>
            </div>

            <div className="course-list">
              {courses.map((course) => <button key={course.id} className={`course-card ${course.id === selectedCourse?.id ? "course-selected" : ""}`} onClick={() => { setActiveCourse(course.id); setOpenModule(0); setOpenLesson("") }}>
                <span className={`course-art art-${course.accent}`}><Code2 size={21} /><span className="art-lines" /></span>
                <span className="course-card-content"><span className="course-topline"><span className={`level-dot dot-${course.accent}`} />{course.level}<span className="course-separator">·</span>{course.duration}</span><strong>{course.title}</strong><span className="course-description">{course.description}</span><span className="course-progress-row"><span className="progress-track"><span style={{ width: `${course.progress}%` }} /></span><span>{course.progress}%</span></span></span>
                <span className="course-menu" onClick={(event) => { event.stopPropagation(); setNotice(`“${course.title}” is saved to your learning paths.`); window.setTimeout(() => setNotice(""), 2500) }} aria-label="Course options"><MoreHorizontal size={19} /></span>
              </button>)}
              <button className="add-course-card" onClick={() => { setView("learn"); window.scrollTo({ top: 0, behavior: "smooth" }); document.querySelector<HTMLInputElement>(".prompt-form input")?.focus() }}><span className="add-circle"><Plus size={19} /></span><span><b>Start something new</b><small>Build a path for another skill</small></span><ArrowUpRight size={16} className="add-arrow" /></button>
            </div>

            <div className="detail-panel">
              <div className="detail-heading">
                <div><span className="section-kicker">YOUR PERSONALIZED COURSE</span><h2>{selectedCourse?.title}</h2><p>{selectedCourse?.description}</p></div>
                <button className="subtle-icon" aria-label="Save course" onClick={() => setNotice("Course saved to your library.")}><Bookmark size={17} /></button>
              </div>
              <div className="course-facts"><span><span className="tiny-icon"><Layers3 size={14} /></span>{selectedCourse?.modules.length} modules</span><span><Clock3 size={14} />{selectedCourse?.duration}</span><span><TrendingUp size={14} />{selectedCourse?.level}</span></div>
              <div className="modules-list">
                {selectedCourse?.modules.map((module, moduleIndex) => {
                  const expanded = openModule === moduleIndex
                  const moduleDone = module.lessons.every((lesson) => completed.includes(`${selectedCourse.id}::${module.title}::${lesson.title}`))
                  return <div className={`module ${expanded ? "module-open" : ""}`} key={module.title}>
                    <button className="module-toggle" aria-expanded={expanded} onClick={() => setOpenModule(expanded ? -1 : moduleIndex)}>
                      <span className={`module-state ${moduleDone ? "state-done" : ""}`}>{moduleDone ? <Check size={12} /> : String(moduleIndex + 1).padStart(2, "0")}</span>
                      <span className="module-title">{module.title}</span><span className="module-count">{module.lessons.length} lessons</span><ChevronDown size={17} className="module-chevron" />
                    </button>
                    {expanded && <div className="lesson-list">{module.lessons.map((lesson) => {
                      const key = `${selectedCourse.id}::${module.title}::${lesson.title}`
                      const lessonOpen = openLesson === `${module.title}::${lesson.title}`
                      const done = completed.includes(key)
                      return <div className={`lesson-row ${lessonOpen ? "lesson-expanded" : ""}`} key={lesson.title}>
                        <button className="lesson-toggle" onClick={() => setOpenLesson(lessonOpen ? "" : `${module.title}::${lesson.title}`)}>
                          <span className={`lesson-check ${done ? "lesson-done" : ""}`}>{done && <Check size={12} />}</span>
                          <span className="lesson-info"><strong>{lesson.title}</strong><span><span>{lesson.kind}</span><i />{lesson.duration}</span></span>
                          {lesson.kind === "Watch" ? <Play size={15} className="lesson-kind-icon" /> : <ChevronDown size={15} className="lesson-chevron" />}
                        </button>
                        {lessonOpen && <div className="lesson-content"><p>{lesson.detail}</p><button className={done ? "complete-button complete-done" : "complete-button"} onClick={() => markComplete(key)}>{done ? <><Check size={14} /> Completed</> : <>Mark as complete <ArrowRight size={14} /></>}</button></div>}
                      </div>
                    })}</div>}
                  </div>
                })}
              </div>
              <button className="continue-button" onClick={() => { setOpenModule(0); setOpenLesson(`${selectedCourse?.modules[0]?.title}::${selectedCourse?.modules[0]?.lessons[0]?.title}`); document.querySelector(".detail-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }) }}><Play size={15} fill="currentColor" /> Continue learning <span>~ 10 min</span></button>
            </div>
          </section>

          <aside className="right-rail">
            <section className="rail-card goal-card"><div className="rail-title"><span className="rail-icon goal-icon"><Target size={17} /></span><span>YOUR FOCUS</span><button className="subtle-icon" aria-label="Edit focus" onClick={() => { setView("learn"); window.scrollTo({ top: 0, behavior: "smooth" }) }}><ArrowUpRight size={15} /></button></div><h3>One step at a time.</h3><p>Small, focused sessions add up to skills you can actually use.</p><div className="weekly-progress"><span className="weekly-progress-head"><b>This week</b><span>2 of 3 sessions</span></span><span className="weekly-track"><i /><i /><i /></span><small>One more session to hit your weekly goal.</small></div></section>
            <section className="rail-card insight-card"><div className="rail-title"><span className="rail-icon insight-icon"><TrendingUp size={17} /></span><span>YOUR MOMENTUM</span></div><div className="insight-number">4 <span>days</span></div><p>You&apos;re building a habit. Keep your streak going with a 10 minute lesson today.</p><button className="rail-link" onClick={() => { setOpenModule(0); setOpenLesson(`${selectedCourse?.modules[0]?.title}::${selectedCourse?.modules[0]?.lessons[0]?.title}`); document.querySelector(".detail-panel")?.scrollIntoView({ behavior: "smooth" }) }}>Jump into a lesson <ArrowDownRight size={15} /></button></section>
            <section className="rail-note"><Sparkles size={16} /><div><b>Learning should fit your life.</b><p>Your path can change as you do. Update your goals anytime.</p></div></section>
            <div className="footer-note"><span>BREAKTHINGS</span><span>Build skills. Break limits.</span></div>
          </aside>
        </div>
      </div>

      {step > 0 && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setStep(0) }}>
        <section className="question-modal" role="dialog" aria-modal="true" aria-labelledby="question-title">
          <div className="modal-top"><button className="modal-back" aria-label="Go back" onClick={() => step === 1 ? setStep(0) : setStep(step - 1)}><ArrowLeft size={18} /></button><span>LET&apos;S MAKE IT YOURS</span><button className="modal-close" aria-label="Close" onClick={() => setStep(0)}><X size={18} /></button></div>
          <div className="step-meter"><span style={{ width: `${(step / questions.length) * 100}%` }} /></div>
          <div className="modal-topic"><Sparkles size={14} /> BUILDING A PATH FOR <b>{topic}</b></div>
          {step <= questions.length ? <>
            <div className="question-count">QUESTION {step} OF {questions.length}</div>
            <h2 id="question-title">{questions[step - 1]!.label}</h2><p>{questions[step - 1]!.sub}</p>
            <div className="answer-list">{questions[step - 1]!.options.map((option) => <button key={option} className={`answer-option ${answers[step - 1] === option ? "answer-selected" : ""}`} onClick={() => setAnswers((current) => { const next = [...current]; next[step - 1] = option; return next })}><span>{option}</span><span className="answer-radio">{answers[step - 1] === option && <span />}</span></button>)}</div>
            {notice && <div className="inline-notice">{notice}</div>}
            <button className="modal-next primary-button" disabled={!answers[step - 1]} onClick={() => step < questions.length ? setStep(step + 1) : generateCourse()}>{step === questions.length ? <><Sparkles size={16} /> Generate my path</> : <>Next question <ArrowRight size={16} /></>}</button>
            <div className="modal-footnote"><Check size={13} /> Takes less than a minute</div>
          </> : null}
        </section>
      </div>}

      {notice && step === 0 && <div className="toast"><Check size={15} />{notice}<button aria-label="Dismiss" onClick={() => setNotice("")}><X size={14} /></button></div>}
    </main>
  )
}
