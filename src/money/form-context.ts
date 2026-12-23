import { createContext, use } from 'react'
import type { Tx, TxType } from './model.ts'
export interface TxFormState { item?: Tx; type?: TxType }
export const TxFormContext = createContext<(f: TxFormState) => void>(() => {})
export const useTxForm = () => use(TxFormContext)
