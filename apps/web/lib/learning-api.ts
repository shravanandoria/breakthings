export type CourseStage = "intake" | "clarification" | "diagnostic" | "planning" | "learning" | "finished"

export type CourseSummary = {
  id: string
  title: string | null
  goal: string | null
  stage: CourseStage
  progress: number
  module_count: number
}

export type CourseRequest = {
  goal?: string
  source_url?: string
  notes?: string
  experience?: "beginner" | "some_experience" | "experienced"
  weekly_minutes?: number
}

export type Question = {
  id: string
  prompt: string
  options: string[]
}

export type Answers = Record<string, number | null>

export type Feedback = {
  question_id: string
  selected_index: number | null
  correct_index: number
  correct: boolean
  explanation: string
}

type LessonSummary = {
  id: string
  module_index: number
  objective_index: number
  variant: "instruction" | "review"
  title: string
}

export type Lesson = LessonSummary & {
  explanation: string
  example: string
  exercise: string
  check: Question
}

export type CourseDetail = CourseSummary & {
  outline: {
    title: string
    objectives: { title: string; status: "pending" | "completed" | "gap" | "skipped" }[]
  }[]
  generation: {
    kind: "intake" | "plan" | "lesson"
    state: "queued" | "running" | "ready" | "failed"
    retryable: boolean
    error: string | null
  } | null
  clarification: string | null
  diagnostic: Question[]
  lesson: Lesson | null
  lessons: LessonSummary[]
}

export const stageLabel: Record<CourseStage, string> = {
  intake: "Getting started",
  clarification: "Goal clarification",
  diagnostic: "Skill check",
  planning: "Building your path",
  learning: "In progress",
  finished: "Finished",
}

export function courseTitle(course: CourseSummary) {
  return course.title || course.goal || "New course"
}

const apiOrigin = (process.env.NEXT_PUBLIC_BREAKTHINGS_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "")
const coursesPath = "/v1/courses"

async function request<T>(path: string, { body, idempotencyKey, ...options }: RequestInit & { idempotencyKey?: string } = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(apiOrigin + path, {
      ...options,
      cache: "no-store",
      body,
      headers: {
        ...(body && { "Content-Type": "application/json" }),
        ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }),
      },
    })
  } catch (error) {
    if (options.signal?.aborted) throw error
    throw new Error("Could not reach the course service. Try again in a moment.")
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    const detail = payload?.detail
    if (typeof detail === "string") throw new Error(detail)
    if (Array.isArray(detail)) {
      const message = detail.find((issue) => typeof issue?.msg === "string")?.msg
      if (message) throw new Error(message)
    }
    throw new Error(`The course service returned an error (${response.status}). Please try again.`)
  }

  return response.json() as Promise<T>
}

function post<T>(path: string, body?: object, idempotencyKey?: string) {
  return request<T>(path, {
    method: "POST",
    body: body && JSON.stringify(body),
    idempotencyKey,
  })
}

type CoursePosition = Pick<CourseSummary, "id" | "stage">
type Attempt = { feedback: Feedback[] }

export const learningApi = {
  list: (signal: AbortSignal) => request<{ courses: CourseSummary[] }>(coursesPath, { signal }),
  create: (body: CourseRequest, key: string) => post<CoursePosition>(coursesPath, body, key),
  detail: (id: string, signal: AbortSignal) => request<CourseDetail>(`${coursesPath}/${id}`, { signal }),
  clarify: (id: string, reply: string) => post<CoursePosition>(`${coursesPath}/${id}/clarification`, { reply }),
  diagnostic: (id: string, answers: Answers) => post<Attempt>(`${coursesPath}/${id}/diagnostic`, { answers }),
  lesson: (id: string, lessonId: string, signal: AbortSignal) =>
    request<{ lesson: Lesson; feedback: Feedback[] | null }>(`${coursesPath}/${id}/lessons/${lessonId}`, { signal }),
  attempt: (id: string, lessonId: string, answers: Answers) =>
    post<Attempt>(`${coursesPath}/${id}/lessons/${lessonId}/attempts`, { answers }),
  retry: (id: string) => post<CoursePosition>(`${coursesPath}/${id}/retry`),
}

export function requestError(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}
