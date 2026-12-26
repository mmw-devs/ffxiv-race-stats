import type { Meta } from '../../types/race-data'
import type { Coverage, RaceData } from '../types'
import { selectCoverage } from '../domain/coverage'
import {
  filterTeamsByDungeon,
  selectDungeonTabs,
  type DungeonTab,
} from '../domain/dungeon'
import { selectRankingMode } from '../domain/status'
import { formatLocalTime, resolveStartTime } from '../utils/time'
import { sortTeamsByRank } from '../utils/ranking'
import {
  selectTeamDetailView,
  selectTeamView,
  type TeamDetailView,
  type TeamView,
} from './team'

export interface RankTabView extends DungeonTab {
  title: string
  ariaLabel: string
}

export interface RankingBadgeView {
  label: string
  tone: 'seed' | 'final'
  note: string
}

export interface RankingView {
  tabs: RankTabView[]
  selectedDungeonId: string | null
  summary: string | null
  badge: RankingBadgeView | null
  teams: TeamView[]
  details: TeamDetailView[]
  emptyText: string
  coverage: Coverage
  teamCount: number
}

/** 页面级榜单数据：布局只按自己的界面状态挑选，不自行过滤或排序。 */
export interface RankingViews {
  tabs: RankTabView[]
  all: RankingView
  byDungeon: Record<string, RankingView>
  details: TeamDetailView[]
  coverage: Coverage
  teamCount: number
}

export interface SyncTone {
  tone: 'neutral' | 'accent' | 'error'
}

export interface SyncLineView {
  text: string
  tone: 'neutral' | 'accent' | 'error'
  actionLabel: string
  actionDisabled: boolean
}

export interface SyncLineInput {
  status: Meta['status']
  startTime?: string
  sync: {
    refreshing: boolean
    lastSyncedAt: number | null
    lastManualAt: number | null
    error: string | null
  }
}

function buildRankingTabs(data: RaceData): RankTabView[] {
  return selectDungeonTabs(data.teams, data.meta.dungeons).map((tab) => ({
    ...tab,
    title: `${tab.name} · ${tab.count} 队当前在此层`,
    ariaLabel: `${tab.name}，${tab.count} 队当前在此层`,
  }))
}

function buildRankingView(
  data: RaceData,
  selectedDungeonId: string | null,
  tabs: RankTabView[]
): RankingView {
  const { teams, meta } = data

  // 刷新后选中的副本不存在时按「全部」处理，避免展示过期筛选。
  const effectiveSelectedId =
    selectedDungeonId !== null && tabs.some((tab) => tab.id === selectedDungeonId)
      ? selectedDungeonId
      : null
  const activeTab =
    effectiveSelectedId === null
      ? null
      : tabs.find((tab) => tab.id === effectiveSelectedId) ?? null

  const visibleTeams = sortTeamsByRank(
    filterTeamsByDungeon(teams, meta.dungeons, effectiveSelectedId)
  )
  const allTeams = sortTeamsByRank(teams)

  return {
    tabs,
    selectedDungeonId: effectiveSelectedId,
    summary: selectDungeonSummary(activeTab),
    badge: selectRankingBadge(meta.status),
    teams: visibleTeams.map((team) =>
      selectTeamView(team, meta.dungeons, effectiveSelectedId)
    ),
    details: allTeams.map((team) => selectTeamDetailView(team, meta.dungeons)),
    emptyText: selectRankingEmptyText(meta.status, teams.length, effectiveSelectedId),
    coverage: selectCoverage(teams),
    teamCount: teams.length,
  }
}

/**
 * 页面级榜单视图数据：一次性算好「全部」和每个副本的视图。
 * 布局持有 selectedDungeonId 这类界面状态，只通过 selectRankingView 挑选结果。
 */
export function createRankingViews(data: RaceData): RankingViews {
  const tabs = buildRankingTabs(data)
  const all = buildRankingView(data, null, tabs)
  const byDungeon = Object.fromEntries(
    tabs.map((tab) => [tab.id, buildRankingView(data, tab.id, tabs)])
  ) as Record<string, RankingView>

  return {
    tabs,
    all,
    byDungeon,
    details: all.details,
    coverage: selectCoverage(data.teams),
    teamCount: data.teams.length,
  }
}

/** 按布局传入的界面状态挑选榜单视图；未知副本回退「全部」。 */
export function selectRankingView(
  ranking: RankingViews,
  selectedDungeonId: string | null
): RankingView {
  if (selectedDungeonId === null) return ranking.all
  return ranking.byDungeon[selectedDungeonId] ?? ranking.all
}

/**
 * 单个榜单视图：副本切换、过滤、排序、计数、空状态、徽标与详情都在这里算好。
 * 调试与测试可直接调用；页面渲染使用 createRankingViews + selectRankingView。
 */
export function createRankingView(
  data: RaceData,
  selectedDungeonId: string | null
): RankingView {
  return buildRankingView(data, selectedDungeonId, buildRankingTabs(data))
}

/** 选中副本后的列表说明：已通过 / 仍在此层 / 已 CLEAR 等待进入下一层。 */
export function selectDungeonSummary(tab: DungeonTab | null): string | null {
  if (!tab) return null

  const waitingClear = tab.count - tab.inProgress
  const clearNote = waitingClear > 0 ? `（${waitingClear} 队已 CLEAR）` : ''
  return `查看 ${tab.id}：已通过 ${tab.cleared}/${tab.total} · ${tab.count} 队仍在此层${clearNote}`
}

/** 榜单语义徽标：未开赛「种子序」、已结束「最终成绩」，进行中不显示。 */
export function selectRankingBadge(status: Meta['status']): RankingBadgeView | null {
  const mode = selectRankingMode(status)
  if (mode === 'seed') {
    return { label: '种子序', tone: 'seed', note: '未开赛，名次不代表比赛成绩' }
  }
  if (mode === 'final') {
    return { label: '最终成绩', tone: 'final', note: '赛事已结束' }
  }
  return null
}

/** 榜单空状态文案：未开赛且还没有队伍时，提示名单确认中。 */
export function selectRankingEmptyText(
  status: Meta['status'],
  teamCount: number,
  dungeonId: string | null
): string {
  if (teamCount === 0 && status === 'upcoming') return '参赛名单确认中'
  return dungeonId === null ? '暂无队伍数据' : '该副本暂无队伍'
}

/**
 * 排行榜上方状态行的唯一来源。
 *
 * 负责「未开赛为什么要手动刷新」「已结束为什么不再自动检查」「刷新失败」等
 * 全部文案分支，组件模板只渲染结果。
 */
export function selectSyncLineView(input: SyncLineInput, now: number): SyncLineView {
  const { status, sync } = input
  const action = { actionLabel: '立即刷新', actionDisabled: sync.refreshing }

  if (sync.refreshing) return { text: '正在同步…', tone: 'neutral', ...action }

  if (sync.error !== null) {
    return status === 'live'
      ? { text: '同步失败，正在重试', tone: 'error', ...action }
      : { text: '刷新失败，请稍后重试', tone: 'error', ...action }
  }

  if (status === 'ended') {
    return { text: '赛事已结束 · 已停止自动检查', tone: 'neutral', ...action }
  }

  if (status === 'upcoming') {
    const start = resolveStartTime(input.startTime, now)
    // 首屏 load 也会写 lastSyncedAt；只有用户/自动 refresh 才算「最近检查」。
    if (sync.lastManualAt !== null) {
      return {
        text: `未开赛 · 最近检查 ${formatLocalTime(sync.lastManualAt)}`,
        tone: 'neutral',
        ...action,
      }
    }
    if (start.kind === 'passed') {
      return { text: '开赛时间已到 · 请刷新获取比赛状态', tone: 'accent', ...action }
    }
    if (start.kind === 'unknown') {
      return { text: '未开赛 · 开赛时间待定，可手动刷新', tone: 'neutral', ...action }
    }
    return { text: '未开赛 · 开赛后请点「立即刷新」', tone: 'neutral', ...action }
  }

  if (sync.lastSyncedAt !== null) {
    return { text: `已同步 ${formatLocalTime(sync.lastSyncedAt)}`, tone: 'neutral', ...action }
  }
  return { text: '等待首次同步', tone: 'neutral', ...action }
}
