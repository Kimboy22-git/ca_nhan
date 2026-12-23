import { createContext, use } from 'react'

export interface ConfirmOptions { title: string; body: string; action: string; danger?: boolean }
export interface Feedback { toast: (text: string, bad?: boolean) => void; confirm: (o: ConfirmOptions) => Promise<boolean> }
export const FeedbackContext = createContext<Feedback>({ toast: () => {}, confirm: async () => false })
export const useFeedback = () => use(FeedbackContext)
