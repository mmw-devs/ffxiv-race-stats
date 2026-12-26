import type { Dungeon, Player, Team } from '../../types/race-data'
import { stageClass } from '../../agent-src/shared/stage.mjs'
import { selectLiveStreams, selectTeamRoster, type RosterRole } from '../domain/roster'
import { isPlayerLive, selectTeamProgress } from '../domain/team'
import { formatBossHP, pad2 } from '../utils/format'
import { displayPhase, phaseStage } from '../utils/phase'

export type RankTier = 'gold' | 'silver' | 'bronze' | null

export type StageTone = 'p1' | 'p2' | 'p3' | 'p4' | 'late' | 'clear' | null

export interface RegionView {
  label: string
  key: string | null
}

export interface PhaseView {
  label: string
  tone: StageTone
}

export interface PlayerView {
  job: string
  role: Player['role']
  live: boolean
  streamUrl: string | null
  streamTitle: string
}

export interface RosterGroupView {
  role: RosterRole
  label: string
  players: PlayerView[]
}

export interface TeamView {
  id: string
  name: string
  rank: number
  rankText: string
  rankTier: RankTier
  region: RegionView
  phase: PhaseView
  roster: RosterGroupView[]
  bossHp: number
  bossHpText: string
}

export interface TeamDetailView extends TeamView {
  kicker: string
  liveStreamCount: number
  liveSummary: string
}

/** 前三名奖牌语义；其余名次为空。 */
export function selectRankTier(rank: number): RankTier {
  if (rank === 1) return 'gold'
  if (rank === 2) return 'silver'
  if (rank === 3) return 'bronze'
  return null
}

/** 区服标签文本 + 小写区服键；空值显示 "??" 且不带键。 */
export function selectRegionView(region: string): RegionView {
  const key = (region || '').toLowerCase()
  return {
    label: region || '??',
    key: key || null,
  }
}

/** 阶段的语义色档位，布局组件再把它映射到自己的 CSS 类名。 */
export function selectStageTone(phase: string): StageTone {
  const tone = stageClass(phaseStage(phase))
  return tone ? (tone as StageTone) : null
}

/** 阶段展示文本 + 语义色档位，避免组件各自解释 phase。 */
export function selectPhaseView(
  phase: string,
  dungeons: readonly Dungeon[],
  focusDungeonId: string | null = null
): PhaseView {
  return {
    label: displayPhase(phase, dungeons, focusDungeonId),
    tone: selectStageTone(phase),
  }
}

function selectPlayerView(player: Player): PlayerView {
  const live = isPlayerLive(player)
  return {
    job: player.job,
    role: player.role,
    live,
    streamUrl: live ? player.stream : null,
    streamTitle: `${player.job} 第一视角直播`,
  }
}

/** 单支队伍的榜单行视图。 */
export function selectTeamView(
  team: Team,
  dungeons: readonly Dungeon[],
  focusDungeonId: string | null = null
): TeamView {
  const progress = selectTeamProgress(team)
  return {
    id: team.id,
    name: team.name,
    rank: team.rank,
    rankText: pad2(team.rank),
    rankTier: selectRankTier(team.rank),
    region: selectRegionView(team.region),
    phase: selectPhaseView(progress.phase, dungeons, focusDungeonId),
    roster: selectTeamRoster(team.players).map((group) => ({
      role: group.role,
      label: group.label,
      players: group.players.map(selectPlayerView),
    })),
    bossHp: progress.bossHP,
    bossHpText: formatBossHP(progress.bossHP),
  }
}

/** 队伍详情视图：在榜单行视图之外补充标题眉题和直播摘要。 */
export function selectTeamDetailView(team: Team, dungeons: readonly Dungeon[]): TeamDetailView {
  const base = selectTeamView(team, dungeons, null)
  const liveStreamCount = selectLiveStreams(team).length
  return {
    ...base,
    kicker: `RANK ${pad2(team.rank)} · ${team.region}`,
    liveStreamCount,
    liveSummary:
      liveStreamCount > 0 ? `${liveStreamCount} 个视角正在直播` : '本队暂无选手直播',
  }
}
