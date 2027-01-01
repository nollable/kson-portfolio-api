import { lazy } from 'react'
import type { ComponentType } from 'react'
import LoadError from './LoadError'

/** En del av deployerna som hämtas först när den behövs. */
export const lazyView = <P extends object>(load: () => Promise<{ default: ComponentType<P> }>) =>
  lazy(() => load().catch(() => ({ default: LoadError as ComponentType<P> })))
