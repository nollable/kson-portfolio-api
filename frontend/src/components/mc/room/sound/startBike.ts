import type { MotorcycleCard } from '../../../../api/types'
import { type RunningEngine, startEngine } from './engine'
import { startRecording } from './recording'

type Engine = Pick<MotorcycleCard, 'engineSound' | 'engineRecording'>

export const canStart = ({ engineSound, engineRecording }: Engine) => Boolean(engineRecording) || engineSound !== 'NONE'

/** Startar hojens inspelade motor om den har en, annars det enkla ljudet. */
export const startBike = ({ engineSound, engineRecording }: Engine): RunningEngine =>
  (engineRecording ? startRecording(engineRecording, { fallback: engineSound }) : startEngine(engineSound))
