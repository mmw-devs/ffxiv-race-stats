import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { RaceData } from '../../types'
import { createRankingView } from '../ranking'
import { selectTeamDetailView } from '../team'

const FIXTURE_DIR = fileURLToPath(
  new URL('../../../agent-src/scripts/__tests__/fixtures/valid/', import.meta.url)
)

function readFixture(file: string): RaceData {
  return JSON.parse(readFileSync(join(FIXTURE_DIR, file), 'utf8')) as RaceData
}

describe('createRankingView', () => {
  it('生成副本 tab、默认全部列表和副本说明', () => {
    const data = readFixture('multi-dungeon.json')
    const view = createRankingView(data, null)

    expect(view.tabs).toHaveLength(4)
    expect(view.tabs[0]).toMatchObject({
      id: 'M1S',
      name: '零式 1 层',
      count: 2,
      cleared: 2,
      inProgress: 1,
      total: 3,
      title: '零式 1 层 · 2 队当前在此层',
      ariaLabel: '零式 1 层，2 队当前在此层',
    })
    expect(view.selectedDungeonId).toBeNull()
    expect(view.summary).toBeNull()
    expect(view.teams.map((team) => team.id)).toEqual(['t1', 't2', 't3'])
    expect(view.emptyText).toBe('暂无队伍数据')
    expect(view.teamCount).toBe(3)
    expect(view.coverage.totalPlayers).toBe(24)
  })

  it('选中副本后按当前层过滤、聚焦阶段前缀并给出说明', () => {
    const data = readFixture('multi-dungeon.json')
    const view = createRankingView(data, 'M1S')

    expect(view.selectedDungeonId).toBe('M1S')
    expect(view.teams.map((team) => team.id)).toEqual(['t2', 't3'])
    expect(view.teams[0].phase).toEqual({ label: 'CLEAR', tone: 'clear' })
    expect(view.teams[1].phase).toEqual({ label: 'P2', tone: 'p2' })
    expect(view.summary).toBe('查看 M1S：已通过 2/3 · 2 队仍在此层（1 队已 CLEAR）')
  })

  it('选中不存在的副本时回退到全部视图', () => {
    const data = readFixture('multi-dungeon.json')
    const view = createRankingView(data, 'NOT-EXIST')
    expect(view.selectedDungeonId).toBeNull()
    expect(view.summary).toBeNull()
    expect(view.teams).toHaveLength(3)
  })

  it('未开赛时显示种子序徽标，空名单给出名单确认中文案', () => {
    const data = readFixture('multi-dungeon.json')
    data.meta.status = 'upcoming'
    data.teams = []
    const view = createRankingView(data, null)
    expect(view.badge).toEqual({
      label: '种子序',
      tone: 'seed',
      note: '未开赛，名次不代表比赛成绩',
    })
    expect(view.emptyText).toBe('参赛名单确认中')
    expect(view.tabs).toHaveLength(4)
    expect(view.tabs.every((tab) => tab.count === 0)).toBe(true)
  })

  it('榜单行提供名次档位、区服键、阶段文本和名册分组（无 CSS 类名）', () => {
    const data = readFixture('multi-dungeon.json')
    const view = createRankingView(data, null)
    const first = view.teams[0]

    expect(first).toMatchObject({
      id: 't1',
      name: 'Alpha',
      rank: 1,
      rankText: '01',
      rankTier: 'gold',
      region: { label: 'NA', key: 'na' },
      phase: { label: 'M2S · P1', tone: 'p1' },
      bossHp: 100,
      bossHpText: '100.0%',
    })
    expect(first.roster.map((group) => group.role)).toEqual(['tank', 'healer', 'dps'])
    expect(first.roster[0].players[0]).toEqual({
      job: 'PLD',
      role: 'tank',
      live: false,
      streamUrl: null,
      streamTitle: 'PLD 第一视角直播',
    })
  })
})

describe('selectTeamDetailView', () => {
  it('统计可打开的在播视角并生成直播摘要', () => {
    const data = readFixture('multi-dungeon.json')
    const team = data.teams[0]
    team.players[0].streaming = true
    team.players[0].stream = 'https://example.com/stream/1'
    team.players[1].streaming = true
    team.players[1].stream = '#'

    const view = selectTeamDetailView(team, data.meta.dungeons)
    expect(view.kicker).toBe('RANK 01 · NA')
    expect(view.liveStreamCount).toBe(1)
    expect(view.liveSummary).toBe('1 个视角正在直播')
    expect(view.roster[0].players[0]).toMatchObject({
      live: true,
      streamUrl: 'https://example.com/stream/1',
    })
    expect(view.roster[0].players[1]).toMatchObject({ live: false, streamUrl: null })
  })

  it('没有在播视角时显示暂无选手直播', () => {
    const data = readFixture('multi-dungeon.json')
    const view = selectTeamDetailView(data.teams[0], data.meta.dungeons)
    expect(view.liveStreamCount).toBe(0)
    expect(view.liveSummary).toBe('本队暂无选手直播')
  })
})
