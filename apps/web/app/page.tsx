"use client"

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import { Button } from "@workspace/ui/components/button"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@workspace/ui/components/accordion"
import { Badge } from "@workspace/ui/components/badge"
import { Card } from "@workspace/ui/components/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock3,
  Layers3,
  MessageSquareText,
  Play,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react"
import { AppHeader, ProfileAvatar, type AppView } from "@/components/app-header"
import { CourseCard, StartCourseCard } from "@/components/course-card"
import { CourseWorkspace } from "@/components/course-workspace"
import { InfoCard, PageHeading, SectionHeading, TextActionButton } from "@/components/learning-ui"
import { courseTitle, learningApi, requestError, stageLabel, type CourseRequest, type CourseSummary } from "@/lib/learning-api"
import type { Course, Module } from "@/lib/learning-types"

const starterModules = (topic: string, goal = "a practical project"): Module[] => [
  {
    title: `The ${topic} landscape`,
    lessons: [
      { title: `What ${topic} is (and what it isn't)`, duration: "8 min", kind: "Read", detail: `Build a clear mental model of ${topic}, where it fits in modern software, and the problems it is best suited to solve.` },
      { title: "Map the moving parts", duration: "12 min", kind: "Watch", detail: "Walk through the core concepts and see how the pieces connect in a small, real world example." },
      { title: "Quick knowledge check", duration: "5 min", kind: "Practice", detail: "A short set of questions to check your understanding before moving on." },
    ],
  },
  {
    title: "Build your foundations",
    lessons: [
      { title: "Set up a practical workspace", duration: "15 min", kind: "Build", detail: "Get a lightweight development environment ready and follow along with a guided first exercise." },
      { title: "Your first working example", duration: "20 min", kind: "Build", detail: "Put the essential ideas into practice with a small project designed around your current level." },
    ],
  },
  {
    title: `Apply ${topic} to your goal`,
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

const exploreCourses: Omit<Course, "progress">[] = exploreSeeds.map(({ id, topic, description }) => ({
  id,
  title: topic,
  topic,
  description,
  level: "Beginner friendly",
  duration: "4 weeks",
  accent: "blue",
  goal: "Build practical skills",
  startingPoint: "I know the basics",
  weeklyHours: "3–5 hours",
  modules: starterModules(topic),
}))

const promptIdeas = ["AI research", "Inference", "AI engineering", "Maths for AI", "Microservices", "System design"]
const experiences = [
  { value: "beginner", label: "Beginner" },
  { value: "some_experience", label: "I know the basics" },
  { value: "experienced", label: "Advanced" },
] as const

const pageHeadings = {
  learn: { title: "Make your next skill yours.", description: "Tell us what you want to learn. We'll meet you where you are." },
  paths: { title: "Your learning paths", description: "Pick up where you left off." },
  explore: { title: "Explore courses", description: "Start with a course path, then make it your own." },
  profile: { title: "Your profile", description: "Your learning goals and course activity." },
} satisfies Record<AppView, { title: string; description: string }>

export default function Page() {
  const [courses, setCourses] = useState<CourseSummary[]>([])
  const [listRequest, setListRequest] = useState(0)
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState("")
  const [topic, setTopic] = useState("")
  const [setupOpen, setSetupOpen] = useState(false)
  const [activeCourse, setActiveCourse] = useState<string>()
  const [previewId, setPreviewId] = useState(exploreCourses[0]!.id)
  const [openModule, setOpenModule] = useState(0)
  const [openLesson, setOpenLesson] = useState("")
  const [notice, setNotice] = useState("")
  const [creating, setCreating] = useState(false)
  const [view, setView] = useState<AppView>("learn")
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

  function closeSetup() {
    if (creationInFlight.current) return
    setSetupOpen(false)
    setNotice("")
  }

  function navigate(nextView: AppView) {
    setView(nextView)
    closeSetup()
    window.scrollTo({ top: 0 })
  }

  function openSetup(value = topic) {
    const cleanTopic = value.trim()
    if (!cleanTopic) {
      setNotice("Add a learning goal or course link to get started.")
      return
    }
    setTopic(cleanTopic)
    setSetupOpen(true)
    setNotice("")
  }

  async function generateCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (creationInFlight.current) return
    const preferences = new FormData(event.currentTarget)
    const isSource = /^https?:\/\//i.test(topic)
    const request: CourseRequest = {
      ...(isSource ? { source_url: topic } : { goal: topic }),
      experience: experiences.find(({ value }) => value === preferences.get("experience"))?.value,
      weekly_minutes: Number(preferences.get("weekly_minutes")),
      notes: preferences.get("notes")?.toString(),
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
      setSetupOpen(false)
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
    window.requestAnimationFrame(() => {
      const previewPanel = document.getElementById("course-preview")
      previewPanel?.focus({ preventScroll: true })
      previewPanel?.scrollIntoView({ block: "start", behavior: "instant" })
    })
  }

  function startFromPreview(courseTopic: string) {
    setView("learn")
    window.scrollTo({ top: 0 })
    openSetup(courseTopic)
  }

  return (
    <div className="app-shell">
      <AppHeader view={view} courseCount={courses.length} onNavigate={navigate} />

      <main className="page-container page-wrap">
        <PageHeading {...pageHeadings[view]} />

        {view === "learn" && <Card className="prompt-panel">
          <div className="prompt-main">
            <SectionHeading title="What do you want to get good at?" description="Describe a learning goal or paste a YouTube playlist or Udemy course link." />
            <form className="prompt-form" onSubmit={(event) => { event.preventDefault(); openSetup() }}>
              <div className="prompt-input">
                <MessageSquareText className="prompt-icon" size={18} aria-hidden="true" />
                <Input id="course-goal" aria-label="Learning goal or course link"
                  aria-invalid={Boolean(notice && !setupOpen)} aria-describedby={notice && !setupOpen ? "goal-error" : undefined}
                  value={topic} maxLength={3000} onChange={(event) => { setTopic(event.target.value); setNotice("") }}
                  placeholder="e.g. Learn React hooks by building a search form" />
              </div>
              <Button type="submit" size="lg">Build my path <ArrowRight /></Button>
            </form>
            {notice && !setupOpen && <p className="inline-notice" id="goal-error" role="alert">{notice}</p>}
            <div className="prompt-suggestions"><span>Try</span>{promptIdeas.map((idea) => <Button key={idea} variant="outline" size="sm" onClick={() => openSetup(idea)}>{idea}<ArrowUpRight size={12} /></Button>)}</div>
          </div>
          <aside className="prompt-aside" aria-label="Course personalization">
            <span className="info-card-icon tone-lime"><Target size={22} /></span>
            <h3>Your goals. Your pace.</h3>
            <p>Choose your experience level and weekly study time to get a personalized syllabus.</p>
          </aside>
        </Card>}

        {view !== "profile" && <div className="content-grid">
          <section className="courses-section">
            {view === "paths" && selectedCourse && <CourseWorkspace key={selectedCourse.id} summary={selectedCourse} onUpdate={updateCourse} />}

            <SectionHeading
              title={view === "explore" ? "Popular courses" : view === "paths" ? "Saved courses" : "Your learning paths"}
              action={<TextActionButton onClick={() => navigate(view === "paths" ? "explore" : "paths")}>{view === "paths" ? "Explore courses" : "View my paths"}<ArrowRight /></TextActionButton>}
            />

            <div className="course-list">
              {view === "explore" ? exploreCourses.map((course) => (
                <CourseCard key={course.id} course={course} selected={course.id === preview.id}
                  onSelect={() => selectPreview(course.id)} onSave={() => startFromPreview(course.topic)}
                  saveLabel={`Build a path for ${course.title}`} />
              )) : (
                <>
                  {listLoading && <p className="course-list-message" role="status">Loading your paths…</p>}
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
                    }} selected={view === "paths" ? course.id === selectedCourse?.id : undefined} onSelect={() => {
                      setActiveCourse(course.id)
                      navigate("paths")
                    }} />
                  ))}
                  <StartCourseCard onClick={() => {
                    navigate("learn")
                    window.requestAnimationFrame(() => document.getElementById("course-goal")?.focus())
                  }} />
                </>
              )}
            </div>

            {view === "explore" && <Card className="panel course-preview" id="course-preview" role="region" aria-label="Course preview" tabIndex={-1}>
              <SectionHeading eyebrow="Course preview" title={preview.title} description={preview.description} />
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
              <Button className="panel-action" size="lg" onClick={() => startFromPreview(preview.topic)}><Plus /> Build a path for this topic</Button>
            </Card>}
          </section>

          <aside className="right-rail">
            {view === "paths" && selectedCourse && <InfoCard title="Your learning plan" icon={<Sparkles size={18} />}>
              <p>{selectedCourse.goal || courseTitle(selectedCourse)}</p>
              <dl className="facts-list">
                <div><dt>Stage</dt><dd>{stageLabel[selectedCourse.stage]}</dd></div>
                <div><dt>Course progress</dt><dd>{selectedCourse.progress}%</dd></div>
              </dl>
            </InfoCard>}
            <InfoCard title="How your course works" icon={<BookOpen size={18} />} tone="blue">
              <p>Your goal and experience shape the syllabus. Lessons combine worked examples and hands-on practice, with a short check to guide what comes next.</p>
              {view !== "explore" && <TextActionButton onClick={() => navigate("explore")}>Browse course ideas <ArrowRight /></TextActionButton>}
            </InfoCard>
          </aside>
        </div>}

        {view === "profile" && <div className="content-grid">
          <Card className="panel profile-panel">
            <div className="profile-summary"><ProfileAvatar large /><SectionHeading title="Shravan" /></div>
            {listError ? <div className="course-list-message"><p role="alert">{listError}</p><Button variant="outline" onClick={reloadCourses}>Reload paths</Button></div>
              : listLoading ? <p className="course-list-message" role="status">Loading your paths…</p>
                : <dl className="facts-list">
                  <div><dt>Courses</dt><dd>{courses.length} in your paths</dd></div>
                  <div><dt>Finished courses</dt><dd>{courses.filter((course) => course.stage === "finished").length}</dd></div>
                  <div className="profile-focus"><dt>Current focus</dt><dd>{selectedCourse ? courseTitle(selectedCourse) : "Not set yet"}</dd></div>
                </dl>}
            <Button className="panel-action" size="lg" onClick={() => navigate("learn")}><Sparkles /> Create a personalized course</Button>
          </Card>
        </div>}
      </main>

      {setupOpen && <Dialog open onOpenChange={(open) => { if (!open) closeSetup() }}>
        <DialogContent className="course-setup-dialog" showCloseButton={!creating}>
          <DialogHeader className="pr-8">
            <DialogTitle className="text-xl">Set up your course</DialogTitle>
            <DialogDescription className="wrap-anywhere">{topic}</DialogDescription>
          </DialogHeader>
          <form className="course-setup-form" onSubmit={generateCourse}>
            <div>
              <Label htmlFor="course-experience">Experience with this topic</Label>
              <select id="course-experience" name="experience" defaultValue="" required disabled={creating}>
                <option value="" disabled>Choose your experience</option>
                {experiences.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="course-weekly-time">Study time per week</Label>
              <select id="course-weekly-time" name="weekly_minutes" defaultValue="" required disabled={creating}>
                <option value="" disabled>Choose your weekly study time</option>
                <option value="90">1–2 hours</option>
                <option value="240">3–5 hours</option>
                <option value="360">6+ hours</option>
              </select>
            </div>
            <div>
              <Label htmlFor="course-purpose">What are you working toward?</Label>
              <select id="course-purpose" name="notes" defaultValue="" required disabled={creating}>
                <option value="" disabled>Choose your focus</option>
                <option>Grow in my current role</option>
                <option>Prepare for a new role</option>
                <option>Build a project of my own</option>
              </select>
            </div>
            {notice && <p className="inline-notice" role="alert">{notice}</p>}
            <Button type="submit" size="lg" disabled={creating}>
              {creating ? "Starting syllabus generation…" : <><Sparkles /> Generate syllabus</>}
            </Button>
          </form>
        </DialogContent>
      </Dialog>}
    </div>
  )
}
