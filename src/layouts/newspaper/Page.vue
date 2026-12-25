<!-- Page.vue — 报纸版式：头条速报前置、榜单行内展开、规则内联。 -->
<template>
  <div class="np-root" id="top">
    <header class="np-masthead">
      <div class="np-masthead-bar">
        <span>{{ folio('FRONT PAGE') }}</span>
        <span class="np-timer">{{ timer.text }}</span>
        <span v-if="view.meta.isLive" class="np-live">LIVE</span>
      </div>
      <div class="np-masthead-main">
        <p class="np-edition">{{ view.hero.kicker }}</p>
        <h1 class="np-title">{{ view.hero.title }}</h1>
      </div>
      <nav class="np-nav" aria-label="主导航">
        <a v-for="section in SECTIONS" :key="section.id" :href="'#' + section.id">{{ section.navLabel }}</a>
        <a href="#top" class="np-nav-top">回到顶部 ↑</a>
      </nav>
    </header>

    <section class="np-front">
      <div class="np-front-lead">
        <p class="np-lead-kicker">{{ view.hero.kicker }}</p>
        <p class="np-lead">{{ view.hero.lead }}</p>
        <div class="np-actions">
          <a class="np-button np-button-primary" :href="view.hero.primaryCta.href">{{ view.hero.primaryCta.label }}</a>
          <a class="np-button" :href="view.hero.secondaryCta.href">{{ view.hero.secondaryCta.label }}</a>
        </div>
      </div>

      <aside class="np-front-aside" aria-label="公告与直播概况">
        <div class="np-aside-block">
          <h2 class="np-aside-title">赛事公告</h2>
          <ol v-if="view.notices.hasItems" class="np-notice-list">
            <li v-for="notice in view.notices.items" :key="notice.number" class="np-notice">
              <span class="np-notice-number">{{ notice.number }}</span>
              <span>{{ notice.text }}</span>
            </li>
          </ol>
          <p v-else class="np-empty-text">暂无公告</p>
        </div>
        <div class="np-aside-block">
          <h2 class="np-aside-title">直播概况</h2>
          <p class="np-stat"><strong>{{ view.ranking.coverage.streamingPlayers }}</strong> / {{ view.ranking.coverage.totalPlayers }} 名选手直播中</p>
          <p class="np-stat"><strong>{{ view.ranking.coverage.teamsWithCoverage }}</strong> / {{ view.ranking.teamCount }} 支队伍有在线视角</p>
          <ul v-if="view.broadcasters.all.length > 0" class="np-broadcasters">
            <li v-for="broadcaster in view.broadcasters.all" :key="broadcaster.id" class="np-broadcaster">
              <a :href="broadcaster.href" target="_blank" rel="noopener">{{ broadcaster.name }}</a>
              <span>{{ broadcaster.platform }} · {{ broadcaster.note }}</span>
            </li>
          </ul>
          <p v-else class="np-empty-text">暂无转播台</p>
        </div>
      </aside>
    </section>

    <main class="np-sections">
      <section v-for="section in SECTIONS" :id="section.id" :key="section.id" class="np-section">
        <header class="np-section-head">
          <span class="np-section-kicker">{{ sectionHead(section.id).kicker }}</span>
          <h2 class="np-section-title">{{ sectionHead(section.id).title }}</h2>
        </header>

        <NewsLedger v-if="section.id === 'news'" :news="view.news" />
        <RankingBoard
          v-else-if="section.id === 'ranking'"
          :ranking="view.ranking"
          :meta="view.meta"
          :sync="sync"
          @refresh="emit('refresh')"
        />
        <ol v-else-if="section.id === 'sponsors'" class="np-sponsor-list">
          <li v-for="sponsor in view.sponsors.items" :key="sponsor.name" class="np-sponsor">
            <strong>{{ sponsor.name }}</strong>
            <p>{{ sponsor.desc }}</p>
          </li>
          <li v-if="view.sponsors.items.length === 0" class="np-empty-text">暂无赞助商</li>
        </ol>
        <ol v-else-if="section.id === 'rules'" class="np-rules">
          <li v-for="(rule, index) in view.rules.items" :key="index">{{ rule }}</li>
        </ol>
      </section>
    </main>

    <footer class="np-footer">
      <p>{{ view.footer.eventName }} · {{ view.footer.edition }}</p>
      <p>© {{ view.footer.year }} Race Archive</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { useTimer } from '../../composables/useTimer'
import type { RaceSyncState } from '../../composables/useRaceData'
import type { PageViewData } from '../../data'
import { selectFolio } from '../../data'
import NewsLedger from './components/NewsLedger.vue'
import RankingBoard from './components/RankingBoard.vue'
import { SECTIONS, type NewspaperSectionId } from './sections'
import './styles.css'

const props = defineProps<{ view: PageViewData; sync: RaceSyncState }>()
const emit = defineEmits<{ (e: 'refresh'): void }>()

const { timer } = useTimer(() => ({
  status: props.view.meta.status,
  startTime: props.view.meta.startTime,
}))

function folio(page: string): string {
  return selectFolio(props.view.meta, page)
}

function sectionHead(id: NewspaperSectionId): { kicker: string; title: string } {
  if (id === 'rules') return { kicker: props.view.rules.kicker, title: props.view.rules.title }
  return props.view.sections[id]
}
</script>
