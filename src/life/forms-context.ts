import { createContext, use } from 'react'
import type { Goal, Habit, LifeEvent, Note, Task } from './model.ts'

export type LifeForm =
  | { kind: 'task'; item?: Task; due?: string }
  | { kind: 'event'; item?: LifeEvent; date?: string }
  | { kind: 'note'; item?: Note }
  | { kind: 'habit'; item?: Habit }
  | { kind: 'goal'; item?: Goal }
export const LifeFormContext = createContext<(f: LifeForm) => void>(() => {})
export const useLifeForm = () => use(LifeFormContext)
