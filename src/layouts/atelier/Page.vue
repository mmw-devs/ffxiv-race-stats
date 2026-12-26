<!-- Page.vue — Atelier Zero 版式的页面主体（导航 / 章节 / 弹窗） -->
<template>
  <div class="az-root">
    <NavBar
      :meta="view.meta"
      @open-rules="openModal('rules')"
    />

    <main>
      <HeroSection
        :meta="view.meta"
        :notices="view.notices"
        :hero="view.hero"
        @open-notices="openModal('notices')"
      />

      <PageSection
        v-for="section in SECTIONS"
        :key="section.id"
        :id="section.id"
        :index="section.index"
        :kicker="view.sections[section.id].kicker"
        :title="view.sections[section.id].title"
        :folio="folio(section.page)"
      >
        <template v-if="section.id === 'ranking'">
          <ConsoleBar
            :meta="view.meta"
            :coverage="view.ranking.coverage"
            :team-count="view.ranking.teamCount"
            :broadcasters="view.broadcasters"
            @open-broadcast="openModal('broadcast')"
          />
          <RankingToolbar
            :tabs="rankingView.tabs"
            :selected="rankingView.selectedDungeonId"
            @select="selectDungeon"
          >
            <template #sync>
              <RankingSync
                :status="view.meta.status"
                :start-time="view.meta.startTime"
                :sync="sync"
                @refresh="emit('refresh')"
              />
            </template>
          </RankingToolbar>
          <p v-if="rankingView.summary" class="az-dungeon-summary">{{ rankingView.summary }}</p>
          <p v-if="rankingView.badge" class="az-ranking-mode" :class="rankingView.badge.tone">
            <span class="az-ranking-mode-tag">{{ rankingView.badge.label }}</span>
            <span class="az-ranking-mode-note">{{ rankingView.badge.note }}</span>
          </p>
          <div class="az-main-grid">
            <RankingTable
              v-if="rankingView.teams.length > 0"
              :teams="rankingView.teams"
              @select-team="openTeam"
            />
            <div v-else class="az-dungeon-empty">
              <p>{{ rankingView.emptyText }}</p>
              <button v-if="rankingView.selectedDungeonId !== null" type="button" class="az-expand" @click="selectDungeon(null)">查看全部</button>
            </div>
          </div>
        </template>
        <NewsTicker v-else-if="section.id === 'news'" :news="view.news" />
        <SponsorsCard v-else-if="section.id === 'sponsors'" :sponsors="view.sponsors" />
        <GuidesSection v-else-if="section.id === 'guides'" />
      </PageSection>
    </main>

    <AppFooter
      :event-name="view.footer.eventName"
      :edition="view.footer.edition"
      :year="view.footer.year"
    />

    <BackToTop />

    <!-- 赛事规则弹窗 -->
    <Modal
      :open="activeModal === 'rules'"
      id="rules"
      :title="view.rules.title"
      :kicker="view.rules.kicker"
      :folio="folio('P.00')"
      @close="closeModal"
    >
      <ol class="az-rules">
        <li v-for="(rule, index) in view.rules.items" :key="index">{{ rule }}</li>
      </ol>
    </Modal>

    <!-- 合作转播台弹窗 -->
    <Modal
      :open="activeModal === 'broadcast'"
      id="broadcast"
      title="合作转播台"
      kicker="COVERAGE"
      :folio="folio('P.00')"
      wide
      @close="closeModal"
    >
      <div class="az-broadcast-modal-list">
        <BroadcastItem v-for="(b, i) in view.broadcasters.all" :key="b.id" :broadcaster="b" :index="i" />
      </div>
    </Modal>

    <!-- 赛事公告弹窗 -->
    <Modal
      :open="activeModal === 'notices'"
      id="notices"
      title="赛事公告"
      kicker="NOTICE"
      :folio="folio('P.00')"
      @close="closeModal"
    >
      <div class="az-notice-modal-list">
        <NoticeItem v-for="(n, i) in view.notices.items" :key="i" :text="n.text" :number="n.number" />
      </div>
    </Modal>

    <!-- 队伍详情弹窗 -->
    <Modal
      :open="selectedTeam !== null"
      id="team"
      :title="selectedTeam?.name ?? ''"
      :kicker="selectedTeam?.kicker ?? ''"
      :folio="folio('P.01')"
      wide
      @close="closeTeam"
    >
      <TeamDetail v-if="selectedTeam" :team="selectedTeam" />
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import NavBar from './components/NavBar.vue'
import HeroSection from './components/HeroSection.vue'
import PageSection from './components/PageSection.vue'
import ConsoleBar from './components/ConsoleBar.vue'
import RankingTable from './components/RankingTable.vue'
import RankingToolbar from './components/RankingToolbar.vue'
import RankingSync from './components/RankingSync.vue'
import NewsTicker from './components/NewsTicker.vue'
import SponsorsCard from './components/SponsorsCard.vue'
import GuidesSection from './components/GuidesSection.vue'
import AppFooter from './components/AppFooter.vue'
import Modal from './components/Modal.vue'
import BackToTop from './components/BackToTop.vue'
import BroadcastItem from './components/BroadcastItem.vue'
import NoticeItem from './components/NoticeItem.vue'
import TeamDetail from './components/TeamDetail.vue'
import { SECTIONS } from './sections'
import { selectFolio, selectRankingView, type PageViewData } from '../../data'
import type { RaceSyncState } from '../../composables/useRaceData'
import { usePageMotion } from './composables/usePageMotion'
import { usePageSeo } from './composables/usePageSeo'
import { useReveal } from './composables/useReveal'
import './styles/global.css'

const props = defineProps<{ view: PageViewData; sync: RaceSyncState }>()
const emit = defineEmits<{ (e: 'refresh'): void }>()

// SEO 只在版式挂载（data ready）后执行，避免空 content 读取。
usePageSeo(() => props.view.meta.seo)

// 页面动效由本版式拥有；滚动复用 useScroll 的共享 rAF。
usePageMotion()

// 页面挂载后统一注册 reveal；版式只在 ready 时挂载，DOM 已就绪。
const { setup: setupReveal } = useReveal()
onMounted(() => setupReveal())

// 弹窗状态：同时间最多打开一个
type ModalKey = 'rules' | 'broadcast' | 'notices' | null
const activeModal = ref<ModalKey>(null)
function openModal(key: Exclude<ModalKey, null>): void { activeModal.value = key }
function closeModal(): void { activeModal.value = null }

// 队伍详情：只存队伍 id，内容每次从最新数据读取（刷新后自动跟随/失效）。
const selectedTeamId = ref<string | null>(null)
const selectedTeam = computed(() =>
  selectedTeamId.value === null
    ? null
    : props.view.ranking.details.find((team) => team.id === selectedTeamId.value) ?? null
)

function openTeam(teamId: string): void {
  activeModal.value = null
  selectedTeamId.value = teamId
}
function closeTeam(): void {
  selectedTeamId.value = null
}

// 刷新后队伍被删除时自动关闭；换层/改名则弹窗内容就地更新。
watch(selectedTeam, (team) => {
  if (selectedTeamId.value !== null && team === null) selectedTeamId.value = null
})

/** 页面 folio 统一格式，避免各 section 手拼 VOL/P.xx。 */
function folio(page: string): string {
  return selectFolio(props.view.meta, page)
}

// 副本切换：界面状态只在本版式；过滤、排序和计数全部来自数据层。
const selectedDungeonId = ref<string | null>(null)
const rankingView = computed(() =>
  selectRankingView(props.view.ranking, selectedDungeonId.value)
)

function selectDungeon(dungeonId: string | null): void {
  selectedDungeonId.value = dungeonId
}

// 刷新后副本列表变化：选中的层不存在时回到「全部」。
watch(() => props.view.ranking.tabs, (tabs) => {
  if (selectedDungeonId.value !== null && !tabs.some((tab) => tab.id === selectedDungeonId.value)) {
    selectedDungeonId.value = null
  }
})
</script>
