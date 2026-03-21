import type { DebtDetail } from '../../api/client'
import type { OnMoveStage } from './stages/ProsrochkaPanel'
import { ProsrochkaPanel } from './stages/ProsrochkaPanel'
import { PretenziyaPanel } from './stages/PretenziyaPanel'
import { SudPanel } from './stages/SudPanel'
import { IspolneniePanel } from './stages/IspolneniePanel'

type Props = {
  debt: DebtDetail
  onMoveStage: OnMoveStage
}

export function StageActionPanel({ debt, onMoveStage }: Props) {
  const stage = debt.stage_name ?? ''

  if (stage === 'overdue')   return <ProsrochkaPanel   debt={debt} onMoveStage={onMoveStage} />
  if (stage === 'claim')     return <PretenziyaPanel   debt={debt} onMoveStage={onMoveStage} />
  if (stage === 'court')     return <SudPanel          debt={debt} onMoveStage={onMoveStage} />
  if (stage === 'execution') return <IspolneniePanel   debt={debt} onMoveStage={onMoveStage} />
  return null
}
