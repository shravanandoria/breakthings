import { useEffect, useRef, useState } from "react"
import { ArrowLeft, Check, Layers3 } from "lucide-react"
import Markdown from "react-markdown"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@workspace/ui/components/accordion"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Label } from "@workspace/ui/components/label"
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/radio-group"
import {
  courseTitle,
  learningApi,
  requestError,
  type Answers,
  type CourseDetail,
  type CourseSummary,
  type Feedback,
  type Lesson,
  type Question,
} from "@/lib/learning-api"

type CheckResult = { questions: Question[]; feedback: Feedback[] }

const generationMessage = {
  intake: "Preparing your skill check…",
  plan: "Building your course outline…",
  lesson: "Preparing your next lesson…",
}

const objectiveStatus = {
  pending: "Upcoming",
  completed: "Completed",
  gap: "Needs practice",
  skipped: "Skipped",
}

export function CourseWorkspace({
  summary,
  onUpdate,
}: {
  summary: CourseSummary
  onUpdate: (course: CourseSummary) => void
}) {
  const id = summary.id
  const [snapshot, setSnapshot] = useState<{ course: CourseDetail; version: number }>()
  const [version, setVersion] = useState(0)
  const [loadError, setLoadError] = useState("")
  const [actionError, setActionError] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [reply, setReply] = useState("")
  const [result, setResult] = useState<CheckResult>()
  const [historyId, setHistoryId] = useState<string>()
  const inFlight = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>

    async function loadCourse() {
      try {
        const course = await learningApi.detail(id, controller.signal)
        if (controller.signal.aborted) return
        setSnapshot({ course, version })
        setLoadError("")
        onUpdate(course)
        if (course.generation?.state === "queued" || course.generation?.state === "running") {
          timer = setTimeout(loadCourse, 2000)
        }
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(requestError(error))
      }
    }

    void loadCourse()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [id, onUpdate, version])

  function refresh() {
    setLoadError("")
    setVersion((current) => current + 1)
  }

  async function runAction(action: () => Promise<unknown>) {
    if (inFlight.current) return
    inFlight.current = true
    setSubmitting(true)
    setActionError("")
    try {
      await action()
      refresh()
    } catch (error) {
      setActionError(requestError(error))
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  const course = snapshot?.course
  const generation = course?.generation
  const currentLesson = course?.lesson
  const title = courseTitle(course ?? summary)
  const goal = (course ?? summary).goal
  const outline = course?.outline ?? []

  function renderStep() {
    if (historyId) return (
      <>
        <Button variant="outline" onClick={() => setHistoryId(undefined)}><ArrowLeft size={15} /> Back to course</Button>
        <LessonHistory key={historyId} courseId={id} lessonId={historyId} />
      </>
    )
    if (result) return (
      <>
        <h3>Answer feedback</h3>
        <AnswerFeedback {...result} />
        <Button className="primary-button" onClick={() => setResult(undefined)}>Continue</Button>
      </>
    )
    if (loadError) return (
      <>
        <p role="alert">{loadError}</p>
        <Button variant="outline" onClick={refresh}>Reload course</Button>
      </>
    )
    if (!course || snapshot.version !== version) return <p role="status">Loading your course?</p>
    if (generation?.state === "failed") return (
      <>
        <h3>Course generation paused</h3>
        <p role="alert">{generation.error || "The course service could not finish this step."}</p>
        {generation.retryable && (
          <Button className="primary-button" disabled={submitting} onClick={() => runAction(() => learningApi.retry(id))}>
            {submitting ? "Retrying?" : "Retry generation"}
          </Button>
        )}
      </>
    )
    if (generation?.state === "queued" || generation?.state === "running") {
      return <p role="status">{generationMessage[generation.kind]} You can come back to this path anytime.</p>
    }
    if (course.stage === "clarification" && course.clarification) return (
      <form onSubmit={(event) => {
        event.preventDefault()
        if (reply.trim()) void runAction(() => learningApi.clarify(id, reply.trim()))
      }}>
        <Label htmlFor="course-clarification">{course.clarification}</Label>
        <textarea id="course-clarification" value={reply} onChange={(event) => setReply(event.target.value)}
          placeholder="Describe what you'd like to be able to do" rows={3} maxLength={3000} required disabled={submitting} />
        <Button className="primary-button" type="submit" disabled={!reply.trim() || submitting}>
          {submitting ? "Submitting?" : "Send reply"}
        </Button>
      </form>
    )
    if (course.stage === "diagnostic") return (
      <>
        <h3>Check your starting point</h3>
        <p>Answer each question to help tailor your course. You can choose ?I?m not sure? at any point.</p>
        <KnowledgeCheck questions={course.diagnostic} submitting={submitting} label="Submit skill check" onSubmit={(answers) =>
          runAction(async () => {
            const attempt = await learningApi.diagnostic(id, answers)
            setResult({ questions: course.diagnostic, feedback: attempt.feedback })
          })
        } />
      </>
    )
    if (course.stage === "learning" && currentLesson) return (
      <>
        <LessonContent lesson={currentLesson} />
        <h3>Lesson check</h3>
        <KnowledgeCheck key={currentLesson.id} questions={[currentLesson.check]} submitting={submitting} label="Submit answer" onSubmit={(answers) =>
          runAction(async () => {
            const attempt = await learningApi.attempt(id, currentLesson.id, answers)
            setResult({ questions: [currentLesson.check], feedback: attempt.feedback })
          })
        } />
      </>
    )
    if (course.stage === "finished") {
      return <p role="status"><Check size={17} /> Course finished. You can revisit your lessons below.</p>
    }
    return <Button variant="outline" onClick={refresh}>Check course status</Button>
  }

  return (
    <Card className="detail-panel course-workspace" id="course-workspace">
      <div className="detail-heading">
        <div>
          <span className="section-kicker">YOUR PERSONALIZED COURSE</span>
          <h2>{title}</h2>
          {goal && goal !== title && <p>{goal}</p>}
        </div>
        {outline.length > 0 && <Badge variant="secondary">{course?.progress}% complete</Badge>}
      </div>

      <div className="course-workspace-step">
        {renderStep()}
        {actionError && <p role="alert">{actionError}</p>}
      </div>

      {outline.length > 0 && (
        <>
          <div className="course-facts"><span><Layers3 size={14} /> Course outline</span></div>
          <Accordion className="modules-list" defaultValue={[String(currentLesson?.module_index ?? 0)]}>
            {outline.map((module, moduleIndex) => (
              <AccordionItem className="module" key={moduleIndex} value={String(moduleIndex)}>
                <AccordionTrigger className="module-toggle">
                  <span className="module-title">{module.title}</span>
                </AccordionTrigger>
                <AccordionContent className="course-objectives">
                  {module.objectives.map((objective, objectiveIndex) => {
                    const lessons = course?.lessons.filter((lesson) =>
                      lesson.module_index === moduleIndex && lesson.objective_index === objectiveIndex && lesson.id !== currentLesson?.id
                    )
                    const isCurrent = currentLesson?.module_index === moduleIndex && currentLesson.objective_index === objectiveIndex
                    return (
                      <div key={objectiveIndex}>
                        <div className="course-objective-title">
                          <strong>{objective.title}</strong>
                          <Badge variant="secondary">{isCurrent ? "Current lesson" : objectiveStatus[objective.status]}</Badge>
                        </div>
                        {lessons?.map((lesson) => (
                          <Button key={lesson.id} variant="ghost" className="rail-link" aria-pressed={lesson.id === historyId} onClick={() => {
                            setHistoryId(lesson.id)
                            document.getElementById("course-workspace")?.scrollIntoView({ behavior: "smooth" })
                          }}>
                            {lesson.title}{lesson.variant === "review" ? " (review)" : ""}
                          </Button>
                        ))}
                      </div>
                    )
                  })}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </>
      )}
    </Card>
  )
}

function KnowledgeCheck({ questions, submitting, label, onSubmit }: {
  questions: Question[]
  submitting: boolean
  label: string
  onSubmit: (answers: Answers) => void
}) {
  const [answers, setAnswers] = useState<Answers>({})
  const ready = questions.length > 0 && questions.every(({ id }) => answers[id] !== undefined)

  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      if (ready && !submitting) onSubmit(answers)
    }}>
      {questions.map((question) => (
        <div className="course-question" key={question.id}>
          <div id={`question-${question.id}`} className="course-markdown">
            <CourseMarkdown>{question.prompt}</CourseMarkdown>
          </div>
          <RadioGroup className="answer-list" aria-labelledby={`question-${question.id}`}
            value={answers[question.id] === undefined ? "" : String(answers[question.id])}
            onValueChange={(value) => setAnswers((current) => ({ ...current, [question.id]: value === "null" ? null : Number(value) }))}>
            {[...question.options, "I’m not sure"].map((option, index) => {
              const choice = index === question.options.length ? null : index
              const id = `${question.id}-${index}`
              return (
                <Label key={id} htmlFor={id} className={`answer-option ${answers[question.id] === choice ? "answer-selected" : ""}`}>
                  <span>{option}</span>
                  <RadioGroupItem id={id} value={String(choice)} disabled={submitting} />
                </Label>
              )
            })}
          </RadioGroup>
        </div>
      ))}
      <Button className="primary-button" type="submit" disabled={!ready || submitting}>{submitting ? "Submitting…" : label}</Button>
    </form>
  )
}

function AnswerFeedback({ questions, feedback }: CheckResult) {
  return (
    <div className="course-feedback">
      {questions.map((question) => {
        const answer = feedback.find((item) => item.question_id === question.id)
        if (!answer) return null
        return (
          <div key={question.id} className="course-markdown">
            <CourseMarkdown>{question.prompt}</CourseMarkdown>
            <p><strong>{answer.correct ? "Correct" : answer.selected_index === null ? "Unsure" : "Incorrect"}</strong></p>
            <p>Your answer · {answer.selected_index === null ? "I’m not sure" : question.options[answer.selected_index]}</p>
            {!answer.correct && <p>Correct answer · {question.options[answer.correct_index]}</p>}
            <CourseMarkdown>{answer.explanation}</CourseMarkdown>
          </div>
        )
      })}
    </div>
  )
}

function CourseMarkdown({ children }: { children: string }) {
  return <Markdown skipHtml disallowedElements={["img"]}>{children}</Markdown>
}

function LessonContent({ lesson }: { lesson: Lesson }) {
  return (
    <div className="course-lesson">
      {lesson.variant === "review" && <Badge variant="outline">Review lesson</Badge>}
      <h3>{lesson.title}</h3>
      <div className="course-markdown"><CourseMarkdown>{lesson.explanation}</CourseMarkdown></div>
      <h4>Worked example</h4>
      <div className="course-markdown"><CourseMarkdown>{lesson.example}</CourseMarkdown></div>
      <h4>Try it yourself</h4>
      <div className="course-markdown"><CourseMarkdown>{lesson.exercise}</CourseMarkdown></div>
    </div>
  )
}

function LessonHistory({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const [previous, setPrevious] = useState<{ lesson: Lesson; feedback: Feedback[] | null }>()
  const [error, setError] = useState("")
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    learningApi.lesson(courseId, lessonId, controller.signal).then((data) => {
      if (!controller.signal.aborted) setPrevious(data)
    }).catch((error) => {
      if (!controller.signal.aborted) setError(requestError(error))
    })
    return () => controller.abort()
  }, [courseId, lessonId, version])

  if (error) return (
    <>
      <p role="alert">{error}</p>
      <Button variant="outline" onClick={() => { setError(""); setVersion((current) => current + 1) }}>Reload lesson</Button>
    </>
  )
  if (!previous) return <p role="status">Loading lesson…</p>
  return (
    <>
      <LessonContent lesson={previous.lesson} />
      {previous.feedback && <AnswerFeedback questions={[previous.lesson.check]} feedback={previous.feedback} />}
    </>
  )
}
