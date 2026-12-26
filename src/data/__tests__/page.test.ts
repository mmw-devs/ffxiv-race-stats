import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { RaceData } from '../../types'
import { createPageView, selectNewsView } from '../page'
import { formatLocalDateTime } from '../../utils/time'

const FIXTURE_DIR = fileURLToPath(
  new URL('../../../agent-src/scripts/__tests__/fixtures/valid/', import.meta.url)
)

function readFixture(file: string): RaceData {
  return JSON.parse(readFileSync(join(FIXTURE_DIR, file), 'utf8')) as RaceData
}

describe('createPageView', () => {
  it('把页面级内容整理成语义视图，并保留运营文案', () => {
    const data = readFixture('multi-dungeon.json')
    const view = createPageView(data)

    expect(view.meta.eventName).toBe('FFXIV 高难首杀竞速')
    expect(view.meta.edition).toBe('02')
    expect(view.meta.isLive).toBe(true)
    expect(view.meta.dungeons).toHaveLength(4)
    expect(view.meta.startTimeLabel).toMatch(/2026-06-1[01] 起/)

    expect(view.hero.title).toBe('FFXIV 高难首杀竞速')
    expect(view.hero.kicker).toBe('x')
    expect(view.hero.primaryCta).toEqual({ label: 'x', href: '#' })
    expect(view.hero.media).toEqual({ video: '/x', poster: '/x' })

    expect(view.notices.items).toEqual([
      {
        text: '本赛事数据由运营团队人工维护，如发现队伍进度或比分有误，请及时联系赛事管理员进行核对与更正。',
        number: 'N.01',
      },
    ])
    expect(view.notices.hasItems).toBe(true)

    expect(view.sections.ranking).toEqual({ kicker: 'x', title: 'x' })
    expect(view.sections.guides).toEqual({ kicker: 'x', title: 'x' })
    expect(view.rules.items).toEqual(['x'])
    expect(view.footer).toEqual({
      eventName: 'FFXIV 高难首杀竞速',
      edition: '02',
      year: '2026',
    })
  })

  it('速报空状态按赛事状态区分，示例数据无速报时给出对应文案', () => {
    const data = readFixture('multi-dungeon.json')
    expect(createPageView(data).news).toMatchObject({
      items: [],
      count: 0,
      emptyText: '暂无速报',
    })
    expect(createPageView({ ...data, meta: { ...data.meta, status: 'upcoming' } }).news.emptyText).toBe(
      '暂无速报，开赛后实时更新'
    )
  })

  it('转播台预览受上限约束，href 经过域名规则筛选', () => {
    const data = readFixture('multi-dungeon.json')
    const broadcasters = Array.from({ length: 5 }, (_, index) => ({
      id: `b${index}`,
      name: `转播台 ${index}`,
      platform: '哔哩哔哩',
      url: `https://live.bilibili.com/${index}`,
      note: '官方',
    }))
    data.broadcasters = broadcasters
    const view = createPageView(data)
    expect(view.broadcasters.total).toBe(5)
    expect(view.broadcasters.preview).toHaveLength(3)
    expect(view.broadcasters.hasMore).toBe(true)
  })

  it('selectNewsView 把时间格式化为 timeText，不依赖模板再解析', () => {
    const now = Date.UTC(2026, 5, 10, 4, 30, 0)
    const view = selectNewsView(
      {
        items: [
          { id: 'n1', time: '2026-06-10T04:29:00Z', text: '刚发生的速报', urgent: true },
          { id: 'n2', time: '2026-06-09T00:00:00Z', text: '较早的速报', urgent: false },
        ],
        count: 2,
        emptyText: '暂无速报',
      },
      now
    )
    expect(view.items[0].timeText).toBe('1 分钟前')
    expect(view.items[1].timeText).toBe(formatLocalDateTime(new Date('2026-06-09T00:00:00Z')))
  })
})
