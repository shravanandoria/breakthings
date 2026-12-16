"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@workspace/ui/components/accordion"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Card } from "@workspace/ui/components/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/radio-group"
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/toggle-group"
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Clock3,
  Compass,
  Layers3,
  Menu,
  MessageSquareText,
  Play,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from "lucide-react"
import { CourseCard } from "@/components/course-card"
import { CourseWorkspace } from "@/components/course-workspace"
import { SectionHeading, TextActionButton } from "@/components/learning-ui"
import { courseTitle, learningApi, requestError, stageLabel, type CourseRequest, type CourseSummary } from "@/lib/learning-api"
import type { Course, Module } from "@/lib/learning-types"

const starterModules = (topic: string, goal = "a practical project"): Module[] => [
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
    title: `03 · Apply ${topic} to your goal`,
    lessons: [
      { title: `Plan for ${goal.toLowerCase()}`, duration: "18 min", kind: "Project", detail: `Turn your goal of ${goal.toLowerCase()} into a practical project plan, with tradeoffs and a clear definition of done.` },
      { title: "Finish and review your project", duration: "10 min", kind: "Review", detail: "Review your work, identify the next skill to strengthen, and capture a project you can share." },
    ],
  },
]

const exploreSeeds: { id: number; topic: string; description: string }[] = [
  { id: 101, topic: "AI Research", description: "Read papers, reproduce experiments, and understand how AI research develops." },
  { id: 102, topic: "Inference", description: "Learn model serving, latency, batching, and production inference tradeoffs." },
  { id: 103, topic: "AI Engineering", description: "Build useful AI features with evaluation, retrieval, and reliable tool use." },
  { id: 104, topic: "Maths for AI", description: "Build working intuition for linear algebra, probability, and optimization." },
  { id: 105, topic: "Microservices", description: "Design service boundaries and build resilient distributed systems." },
  { id: 106, topic: "System Design", description: "Practice designing scalable systems and explaining your tradeoffs." },
]

const exploreCourses: Course[] = exploreSeeds.map(({ id, topic, description }) => ({
  id,
  title: topic,
  topic,
  description,
  level: "Beginner friendly",
  duration: "4 weeks",
  progress: 0,
  accent: "blue",
  goal: "Build practical skills",
  startingPoint: "I know the basics",
  weeklyHours: "3–5 hours",
  modules: starterModules(topic),
}))

const promptIdeas = ["AI research", "Inference", "AI engineering", "Maths for AI", "Microservices", "System design"]
const experiences = ["beginner", "some_experience", "experienced"] as const
const weeklyMinutes = [90, 240, 360]
const questions = [
  { label: "What are you working towards?", sub: "We'll shape the projects around what matters to you.", options: ["Grow in my current role", "Prepare for a new role", "Build a project of my own"] },
  { label: "Where are you starting from?", sub: "No judgement. This helps us find the right pace.", options: ["Just getting started", "I know the basics", "I have hands-on experience"] },
  { label: "How much time can you make each week?", sub: "Your plan will fit around your real schedule.", options: ["1–2 hours", "3–5 hours", "6+ hours"] },
]

export default function Page() {
  const [courses, setCourses] = useState<CourseSummary[]>([])
  const [listRequest, setListRequest] = useState(0)
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState("")
  const [topic, setTopic] = useState("")
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [activeCourse, setActiveCourse] = useState<string>()
  const [previewId, setPreviewId] = useState(exploreCourses[0]!.id)
  const [openModule, setOpenModule] = useState(0)
  const [openLesson, setOpenLesson] = useState("")
  const [notice, setNotice] = useState("")
  const [creating, setCreating] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [view, setView] = useState<"learn" | "paths" | "explore" | "profile">("learn")
  const creation = useRef<{ body: string; key: string } | null>(null)
  const creationInFlight = useRef(false)
  const selectedCourse = courses.find((course) => course.id === activeCourse) ?? courses[0]
  const preview = exploreCourses.find((course) => course.id === previewId) ?? exploreCourses[0]!

  useEffect(() => {
    const controller = new AbortController()
    learningApi.list(controller.signal).then(({ courses }) => {
      if (controller.signal.aborted) return
      setCourses((current) => {
        const byId = new Map(current.map((course) => [course.id, course]))
        return [...current.filter((course) => !courses.some(({ id }) => id === course.id)),
          ...courses.map((course) => byId.get(course.id) ?? course)]
      })
    }).catch((error) => {
      if (!controller.signal.aborted) setListError(requestError(error))
    }).finally(() => {
      if (!controller.signal.aborted) setListLoading(false)
    })
    return () => controller.abort()
  }, [listRequest])

  const updateCourse = useCallback((course: CourseSummary) => {
    setCourses((current) => current.map((item) => item.id === course.id ? course : item))
  }, [])

  function reloadCourses() {
    setListError("")
    setListLoading(true)
    setListRequest((current) => current + 1)
  }

  function closeQuestions() {
    if (creationInFlight.current) return
    setStep(0)
    setNotice("")
  }

  function beginQuestions(value = topic) {
    const cleanTopic = value.trim()
    if (!cleanTopic) {
      setNotice("Add a learning goal or course link to get started.")
      return
    }
    setTopic(cleanTopic)
    setAnswers([])
    setStep(1)
    setNotice("")
  }

  async function generateCourse() {
    if (creationInFlight.current) return
    const isSource = /^https?:\/\//i.test(topic)
    const request: CourseRequest = {
      ...(isSource ? { source_url: topic } : { goal: topic }),
      notes: questions[0]!.options[answers[0] ?? -1],
      experience: experiences[answers[1] ?? -1],
      weekly_minutes: weeklyMinutes[answers[2] ?? -1],
    }

    setCreating(true)
    setNotice("")
    creationInFlight.current = true
    try {
      const body = JSON.stringify(request)
      if (creation.current?.body !== body) {
        creation.current = { body, key: window.crypto.randomUUID() }
      }
      const course = await learningApi.create(request, creation.current.key)
      creation.current = null
      setCourses((current) => current.some(({ id }) => id === course.id) ? current : [
        { ...course, title: null, goal: request.goal ?? null, progress: 0, module_count: 0 },
        ...current,
      ])
      setActiveCourse(course.id)
      setStep(0)
      setView("paths")
      window.scrollTo({ top: 0 })
    } catch (error) {
      setNotice(requestError(error))
    } finally {
      creationInFlight.current = false
      setCreating(false)
    }
  }

  function selectPreview(id: number) {
    setPreviewId(id)
    setOpenModule(0)
    setOpenLesson("")
  }

  function startFromPreview(course: Course) {
    setView("learn")
    beginQuestions(course.topic)
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Breakthings home" onClick={() => { setView("learn"); closeQuestions() }}>
          <span className="brand-mark"><Layers3 size={19} strokeWidth={2.4} /></span>
          <span>breakthings<span className="brand-period">.</span></span>
        </a>
        <Button className="mobile-menu-button" variant="outline" size="icon" aria-label="Toggle navigation" onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X size={20} /> : <Menu size={20} />}</Button>
        <ToggleGroup value={[view === "profile" ? "learn" : view]} multiple={false} spacing={0} onValueChange={(value) => {
          const nextView = (value[0] ?? (view === "profile" ? "learn" : view)) as "learn" | "paths" | "explore"
          setView(nextView)
          setMobileMenu(false)
          closeQuestions()
        }} className={`main-nav main-nav-list ${mobileMenu ? "nav-open" : ""}`} aria-label="Main navigation">
          <ToggleGroupItem value="learn" className="nav-item" data-active={(view === "profile" ? "learn" : view) === "learn" ? "true" : undefined}><Sparkles size={16} /> Create a course</ToggleGroupItem>
          <ToggleGroupItem value="paths" className="nav-item" data-active={(view === "profile" ? "learn" : view) === "paths" ? "true" : undefined}><BookOpen size={17} /> My paths <Badge variant="secondary" className="nav-count">{courses.length}</Badge></ToggleGroupItem>
          <ToggleGroupItem value="explore" className="nav-item" data-active={view === "explore" ? "true" : undefined}><Compass size={17} /> Explore</ToggleGroupItem>
        </ToggleGroup>
        <div className="topbar-right">
          <Button className="profile profile-button" variant="ghost" onClick={() => { setView("profile"); setMobileMenu(false); closeQuestions() }} aria-label="Open profile"><Avatar className="profile-avatar"><AvatarFallback>S</AvatarFallback></Avatar><span className="profile-name">Shravan</span><ChevronDown size={14} /></Button>
        </div>
      </header>

      <div className="page-wrap" id="top">
        <section className="welcome-row">
          <div>
            <div className="eyebrow"><span className="eyebrow-dot" /> YOUR LEARNING SPACE</div>
            <h1>{view === "paths" ? "Your learning paths" : view === "explore" ? "Explore courses" : view === "profile" ? "Your profile" : "Make your next skill yours."}</h1>
            <p className="welcome-copy">{view === "paths" ? "Pick up where you left off." : view === "explore" ? "Start with a course path, then make it your own." : view === "profile" ? "Your learning goals and course activity." : "Tell us what you want to learn. We'll meet you where you are."}</p>
          </div>
        </section>

        {view === "learn" && <section className="prompt-panel">
          <div className="prompt-main">
            <div className="prompt-label"><Sparkles size={15} /> YOUR NEXT DEEP DIVE</div>
            <h2>What do you want to get good at?</h2>
            <p>Describe a learning goal or paste a YouTube playlist or Udemy course link.</p>
            <form className="prompt-form" onSubmit={(event) => { event.preventDefault(); beginQuestions() }}>
              <MessageSquareText size={19} className="prompt-icon" />
              <Input id="course-goal" aria-label="Learning goal or course link" value={topic} maxLength={3000} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. Learn React hooks by building a search form" />
              <Button type="submit" className="primary-button">Build my path <ArrowRight size={16} /></Button>
            </form>
            <div className="prompt-suggestions"><span>Try</span>{promptIdeas.map((idea) => <Button key={idea} variant="outline" size="sm" onClick={() => beginQuestions(idea)}>{idea}<ArrowUpRight size={12} /></Button>)}</div>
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

        {view !== "profile" && <div className={`content-grid ${view === "paths" ? "content-grid-paths" : ""}`}>
          <section className="courses-section">
            {view === "paths" && selectedCourse && <CourseWorkspace key={selectedCourse.id} summary={selectedCourse} onUpdate={updateCourse} />}

            <SectionHeading
              eyebrow={view === "explore" ? "COURSE IDEAS" : "PICK UP WHERE YOU LEFT OFF"}
              title={view === "explore" ? "Popular courses" : "Your learning paths"}
              action={<TextActionButton onClick={() => setView(view === "paths" ? "explore" : "paths")}>{view === "paths" ? "Explore courses" : "View my paths"}<ArrowRight size={15} /></TextActionButton>}
            />

            <div className="course-list">
              {view === "explore" ? exploreCourses.map((course) => (
                <CourseCard key={course.id} course={course} selected={course.id === preview.id}
                  onSelect={() => selectPreview(course.id)} onSave={() => startFromPreview(course)}
                  saveLabel={`Build a path for ${course.title}`} />
              )) : (
                <>
                  {listLoading && <p className="course-list-message" role="status">Loading your paths?</p>}
                  {listError && <div className="course-list-message"><p role="alert">{listError}</p><Button variant="outline" onClick={reloadCourses}>Reload paths</Button></div>}
                  {!listLoading && !listError && courses.length === 0 && <p className="course-list-message">Your courses will appear here after you create them.</p>}
                  {courses.map((course) => (
                    <CourseCard key={course.id} course={{
                      title: courseTitle(course),
                      description: course.title ? course.goal ?? "" : "",
                      level: stageLabel[course.stage],
                      duration: course.module_count ? `${course.module_count} modules` : undefined,
                      progress: course.progress,
                      accent: "lime",
                    }} selected={view === "paths" && course.id === selectedCourse?.id} onSelect={() => {
                      setActiveCourse(course.id)
                      setView("paths")
                      window.scrollTo({ top: 0, behavior: "smooth" })
                    }} />
                  ))}
                  <Button variant="outline" className="add-course-card" onClick={() => {
                    setView("learn")
                    window.requestAnimationFrame(() => document.getElementById("course-goal")?.focus())
                  }}>
                    <span className="add-circle"><Plus size={19} /></span>
                    <span><b>Start something new</b><small>Build a path for another skill</small></span>
                    <ArrowUpRight size={16} className="add-arrow" />
                  </Button>
                </>
              )}
            </div>

            {view === "explore" && <Card className="detail-panel">
              <div className="detail-heading">
                <div><span className="section-kicker">COURSE PREVIEW</span><h2>{preview.title}</h2><p>{preview.description}</p></div>
              </div>
              <div className="course-facts"><span><Layers3 size={14} />{preview.modules.length} modules</span><span><Clock3 size={14} />{preview.duration}</span><span><TrendingUp size={14} />{preview.level}</span></div>
              <Accordion className="modules-list" value={openModule >= 0 ? [String(openModule)] : []}
                onValueChange={(value) => setOpenModule(value.length ? Number(value[0]) : -1)}>
                {preview.modules.map((module, moduleIndex) => (
                  <AccordionItem className="module" key={module.title} value={String(moduleIndex)}>
                    <AccordionTrigger className="module-toggle">
                      <span className="module-state">{String(moduleIndex + 1).padStart(2, "0")}</span>
                      <span className="module-title">{module.title}</span><Badge variant="secondary" className="module-count">{module.lessons.length} lessons</Badge>
                    </AccordionTrigger>
                    <AccordionContent className="lesson-list">
                      <Accordion value={openLesson.startsWith(`${module.title}::`) ? [openLesson] : []}
                        onValueChange={(value) => setOpenLesson(value[0] ?? "")} className="lesson-accordion">
                        {module.lessons.map((lesson) => (
                          <AccordionItem className="lesson-row" key={lesson.title} value={`${module.title}::${lesson.title}`}>
                            <AccordionTrigger className="lesson-toggle">
                              <span className="lesson-info"><strong>{lesson.title}</strong><span><Badge variant="outline">{lesson.kind}</Badge><i />{lesson.duration}</span></span>
                              {lesson.kind === "Watch" && <Play size={15} className="lesson-kind-icon" />}
                            </AccordionTrigger>
                            <AccordionContent className="lesson-content"><p>{lesson.detail}</p></AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <Button className="continue-button" onClick={() => startFromPreview(preview)}><Plus size={15} /> Build a path for this topic</Button>
            </Card>}
          </section>

          <aside className="right-rail">
            {view === "paths" && selectedCourse && <Card className="rail-card goal-card">
              <div className="rail-title"><span className="rail-icon goal-icon"><Sparkles size={17} /></span><span>YOUR LEARNING PLAN</span></div>
              <h3>{selectedCourse.goal || courseTitle(selectedCourse)}</h3>
              <div className="weekly-progress">
                <span className="weekly-progress-head"><b>Stage</b><span>{stageLabel[selectedCourse.stage]}</span></span>
                <span className="weekly-progress-head"><b>Course progress</b><span>{selectedCourse.progress}%</span></span>
              </div>
            </Card>}
            <Card className="rail-card insight-card"><div className="rail-title"><span className="rail-icon insight-icon"><BookOpen size={17} /></span><span>HOW YOUR COURSE WORKS</span></div><p className="rail-description">Your skill check sets the starting point. Lessons combine worked examples, hands-on practice, and a check to guide what comes next.</p>{view !== "explore" && <Button className="rail-link" variant="ghost" onClick={() => setView("explore")}>Browse course ideas <ArrowRight size={14} /></Button>}</Card>
          </aside>
        </div>}

        {view === "profile" && <Card className="detail-panel profile-panel">
          <div className="profile-summary"><Avatar className="profile-avatar profile-avatar-large"><AvatarFallback>S</AvatarFallback></Avatar><div><h2>Shravan</h2><p>Learning profile</p></div></div>
          {listError ? <div className="course-list-message"><p role="alert">{listError}</p><Button variant="outline" onClick={reloadCourses}>Reload paths</Button></div>
            : listLoading ? <p className="course-list-message" role="status">Loading your paths?</p>
              : <div className="profile-facts"><div><span>Courses</span><b>{courses.length} in your paths</b></div><div><span>Finished courses</span><b>{courses.filter((course) => course.stage === "finished").length}</b></div><div><span>Current focus</span><b>{selectedCourse ? courseTitle(selectedCourse) : "Not set yet"}</b></div></div>}
          <Button className="continue-button" onClick={() => setView("learn")}><Sparkles size={15} /> Create a personalized course</Button>
        </Card>}
      </div>

      {step > 0 && <Dialog open onOpenChange={(open) => { if (!open) closeQuestions() }}>
        <DialogContent className="question-modal" showCloseButton={false}>
          <div className="modal-top"><Button variant="ghost" size="icon" className="modal-back" aria-label="Go back" disabled={creating} onClick={() => step === 1 ? closeQuestions() : setStep(step - 1)}><ArrowLeft size={18} /></Button><span>LET&apos;S MAKE IT YOURS</span><Button variant="ghost" size="icon" className="modal-close" aria-label="Close" disabled={creating} onClick={closeQuestions}><X size={18} /></Button></div>
          <div className="step-meter"><span style={{ width: `${(step / questions.length) * 100}%` }} /></div>
          <div className="modal-topic"><Sparkles size={14} /> BUILDING A PATH FOR <b>{topic}</b></div>
          {step <= questions.length ? <>
            <div className="question-count">QUESTION {step} OF {questions.length}</div>
            <DialogHeader className="question-heading">
              <DialogTitle id="question-title" className="question-title">{questions[step - 1]!.label}</DialogTitle>
              <DialogDescription className="question-description">{questions[step - 1]!.sub}</DialogDescription>
            </DialogHeader>
            <RadioGroup
              className="answer-list"
              value={String(answers[step - 1] ?? "")}
              onValueChange={(value) => setAnswers((current) => { const next = [...current]; next[step - 1] = Number(value); return next })}
            >{questions[step - 1]!.options.map((option, optionIndex) => <Label key={option} className={`answer-option ${answers[step - 1] === optionIndex ? "answer-selected" : ""}`} htmlFor={`answer-${step}-${optionIndex}`}><span>{option}</span><RadioGroupItem id={`answer-${step}-${optionIndex}`} value={String(optionIndex)} disabled={creating} /></Label>)}</RadioGroup>
            {notice && <div className="inline-notice" role="alert">{notice}</div>}
            <Button className="modal-next primary-button" disabled={creating || answers[step - 1] === undefined} onClick={() => step < questions.length ? setStep(step + 1) : generateCourse()}>{creating ? "Creating your course…" : step === questions.length ? <><Sparkles size={16} /> Generate my path</> : <>Next question <ArrowRight size={16} /></>}</Button>
            <div className="modal-footnote"><Check size={13} /> Takes less than a minute</div>
          </> : null}
        </DialogContent>
      </Dialog>}

      {notice && step === 0 && <div className="toast" role="alert">{notice}<button aria-label="Dismiss" onClick={() => setNotice("")}><X size={14} /></button></div>}
    </main>
  )
}
