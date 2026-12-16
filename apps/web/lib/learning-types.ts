export type Lesson = { title: string; duration: string; kind: string; detail: string }
export type Module = { title: string; lessons: Lesson[] }
export type Course = {
  id: number
  title: string
  topic: string
  description: string
  level: string
  duration: string
  progress: number
  accent: string
  modules: Module[]
  goal?: string
  startingPoint?: string
  weeklyHours?: string
}
