import type {
  Broadcaster,
  Content,
  Dungeon,
  Meta,
  NewsItem,
  Seo,
} from '../../types/race-data'
import type { RaceData } from '../types'
import {
  selectBroadcasterHref,
  selectPreviewBroadcasters,
} from '../domain/broadcast'
import { pad2 } from '../utils/format'
import { createRankingViews, type RankingViews } from './ranking'
import {
  formatCountdown,
  formatElapsed,
  formatLocalMonthDayTime,
  formatNewsTime,
  formatStartLabel,
  resolveStartTime,
} from '../utils/time'

export interface CtaView {
  label: string
  href: string
}

export interface MediaView {
  video: string
  poster: string
}

export interface HeroView {
  kicker: string
  lead: string
  title: string
  isLive: boolean
  primaryCta: CtaView
  secondaryCta: CtaView
  media: MediaView
}

export interface PageMetaView {
  eventName: string
  edition: string
  status: Meta['status']
  startTime: string
  startTimeLabel: string
  isLive: boolean
  dungeons: Dungeon[]
  seo: Seo
}

export interface NoticeView {
  text: string
  number: string
}

export interface NoticesView {
  items: NoticeView[]
  count: number
  hasItems: boolean
}

export interface RulesView {
  kicker: string
  title: string
  items: string[]
}

export interface BroadcasterView {
  id: string
  name: string
  platform: string
  note: string
  href: string
}

export interface BroadcastersView {
  all: BroadcasterView[]
  preview: BroadcasterView[]
  total: number
  hasMore: boolean
}

export interface NewsItemView {
  id: string
  time: string
  text: string
  urgent: boolean
}

export interface NewsRenderedItemView extends NewsItemView {
  timeText: string
}

export interface NewsView {
  items: NewsItemView[]
  count: number
  emptyText: string
}

export interface NewsRenderedView {
  items: NewsRenderedItemView[]
  count: number
  emptyText: string
}

export interface SponsorView {
  name: string
  desc: string
}

export interface SponsorsView {
  items: SponsorView[]
  count: number
}

export interface SectionContentView {
  kicker: string
  title: string
}

export type PageSectionKey = keyof Content['sections']
export type SectionsView = Record<PageSectionKey, SectionContentView>

export interface FooterView {
  eventName: string
  edition: string
  year: string
}

export interface PageViewData {
  meta: PageMetaView
  hero: HeroView
  notices: NoticesView
  rules: RulesView
  sections: SectionsView
  broadcasters: BroadcastersView
  news: NewsView
  sponsors: SponsorsView
  footer: FooterView
  ranking: RankingViews
}

/** 把一份 RaceData 整理成页面级视图数据；不包含任何 DOM 或样式类名。 */
export function createPageView(data: RaceData): PageViewData {
  const { meta, content } = data
  const isLive = selectIsLive(meta.status)

  const broadcasters = data.broadcasters.map(selectBroadcasterView)
  const previewBroadcasters = selectPreviewBroadcasters(data.broadcasters).map(
    selectBroadcasterView
  )

  const sections = Object.fromEntries(
    Object.entries(content.sections).map(([key, section]) => [
      key,
      { kicker: section.kicker, title: section.title },
    ])
  ) as SectionsView

  return {
    meta: {
      eventName: meta.eventName,
      edition: meta.edition ?? '',
      status: meta.status,
      startTime: meta.startTime ?? '',
      startTimeLabel: formatStartLabel(meta.startTime ?? ''),
      isLive,
      dungeons: meta.dungeons,
      seo: content.seo,
    },
    hero: {
      kicker: content.hero.kicker,
      lead: content.hero.lead,
      title: meta.eventName,
      isLive,
      primaryCta: {
        label: content.hero.primaryCta.label,
        href: content.hero.primaryCta.href,
      },
      secondaryCta: {
        label: content.hero.secondaryCta.label,
        href: content.hero.secondaryCta.href,
      },
      media: {
        video: content.media.heroVideo,
        poster: content.media.heroPoster,
      },
    },
    notices: {
      items: data.notices.map((text, index) => ({
        text,
        number: `N.${pad2(index + 1)}`,
      })),
      count: data.notices.length,
      hasItems: data.notices.length > 0,
    },
    rules: {
      kicker: content.rules.kicker,
      title: content.rules.title,
      items: [...content.rules.items],
    },
    sections,
    broadcasters: {
      all: broadcasters,
      preview: previewBroadcasters,
      total: broadcasters.length,
      hasMore: broadcasters.length > previewBroadcasters.length,
    },
    news: {
      items: data.news.map(selectNewsItemView),
      count: data.news.length,
      emptyText: meta.status === 'upcoming' ? '暂无速报，开赛后实时更新' : '暂无速报',
    },
    sponsors: {
      items: data.sponsors.map((sponsor) => ({ name: sponsor.name, desc: sponsor.desc })),
      count: data.sponsors.length,
    },
    footer: {
      eventName: meta.eventName,
      edition: meta.edition ?? '',
      year: selectCopyrightYear(meta),
    },
    ranking: createRankingViews(data),
  }
}

function selectBroadcasterView(broadcaster: Broadcaster): BroadcasterView {
  return {
    id: broadcaster.id,
    name: broadcaster.name,
    platform: broadcaster.platform,
    note: broadcaster.note,
    href: selectBroadcasterHref(broadcaster),
  }
}

function selectNewsItemView(item: NewsItem): NewsItemView {
  return {
    id: item.id,
    time: item.time,
    text: item.text,
    urgent: item.urgent,
  }
}

/** 速报时间依赖当前时刻；模板只渲染返回的 timeText。 */
export function selectNewsView(news: NewsView, now: number): NewsRenderedView {
  return {
    items: news.items.map((item) => ({
      ...item,
      timeText: formatNewsTime(item.time, now),
    })),
    count: news.count,
    emptyText: news.emptyText,
  }
}

/** LIVE 徽标是否显示。 */
export function selectIsLive(status: Meta['status']): boolean {
  return status === 'live'
}

/** 页面 folio 统一格式：VOL.<edition> · <page>。 */
export function selectFolio(meta: Pick<Meta, 'edition'>, page: string): string {
  return `VOL.${meta.edition ?? ''} · ${page}`
}

/** 页脚版权年份：优先取赛事开赛年份，未知时回退当前年。 */
export function selectCopyrightYear(meta: Pick<Meta, 'startTime'>): string {
  const start = meta.startTime && meta.startTime !== '-' ? Date.parse(meta.startTime) : NaN
  return String(Number.isNaN(start) ? new Date().getFullYear() : new Date(start).getUTCFullYear())
}

export type TimerKind = 'countdown' | 'elapsed' | 'ended' | 'unknown' | 'waiting'

export interface TimerView {
  kind: TimerKind
  text: string
}

/** 超过这个时长就不再显示秒级倒计时，改成「日期时间 开赛」。 */
const COUNTDOWN_DATE_THRESHOLD_MS = 24 * 60 * 60 * 1000

/**
 * 计时器语义的唯一来源：未开赛倒计时、进行中已开赛时长、已结束“已结束”。
 *
 * 导航与控制台都消费这个视图，只决定排版，不再各自计算时间。
 */
export function selectTimerView(meta: Pick<Meta, 'status' | 'startTime'>, now: number): TimerView {
  if (meta.status === 'ended') return { kind: 'ended', text: '已结束' }

  const start = resolveStartTime(meta.startTime, now)

  if (start.kind === 'unknown') {
    return meta.status === 'upcoming'
      ? { kind: 'unknown', text: '开赛时间待定' }
      : { kind: 'unknown', text: '开赛时间未知' }
  }

  if (meta.status === 'upcoming') {
    if (start.kind === 'future') {
      return start.msUntil > COUNTDOWN_DATE_THRESHOLD_MS
        ? { kind: 'countdown', text: `${formatLocalMonthDayTime(start.start)} 开赛` }
        : { kind: 'countdown', text: `距开赛 ${formatCountdown(start.msUntil)}` }
    }
    // 本地时间已过开赛时刻，但页面数据仍是未开赛：等待用户刷新。
    return { kind: 'waiting', text: '等待开赛' }
  }

  // 进行中：开赛时间在未来（提前开赛）时仍显示倒计时。
  if (start.kind === 'future') {
    return { kind: 'countdown', text: `距开赛 ${formatCountdown(start.msUntil)}` }
  }
  return { kind: 'elapsed', text: formatElapsed(now - start.start.getTime()) }
}
