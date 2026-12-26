<!-- 报纸版式榜单：队伍行内展开详情，不使用弹窗。 -->
<template>
  <div class="np-ranking">
    <div class="np-toolbar">
      <div class="np-tabs" role="group" aria-label="按副本筛选">
        <button
          type="button"
          class="np-tab"
          :class="{ 'is-active': rankingView.selectedDungeonId === null }"
          :aria-pressed="rankingView.selectedDungeonId === null"
          @click="selectDungeon(null)"
        >
          全部
        </button>
        <button
          v-for="tab in rankingView.tabs"
          :key="tab.id"
          type="button"
          class="np-tab"
          :class="{ 'is-active': rankingView.selectedDungeonId === tab.id }"
          :aria-pressed="rankingView.selectedDungeonId === tab.id"
          :title="tab.ariaLabel"
          @click="selectDungeon(tab.id)"
        >
          {{ tab.name }} <span class="np-tab-count">{{ tab.count }}</span>
        </button>
      </div>
      <div class="np-sync" :class="'is-' + syncLine.tone">
        <span>{{ syncLine.text }}</span>
        <button type="button" class="np-sync-action" :disabled="syncLine.actionDisabled" @click="emit('refresh')">
          {{ syncLine.actionLabel }}
        </button>
      </div>
    </div>

    <p v-if="rankingView.summary" class="np-summary">{{ rankingView.summary }}</p>
    <p v-if="rankingView.badge" class="np-badge" :class="'is-' + rankingView.badge.tone">
      <strong>{{ rankingView.badge.label }}</strong> · {{ rankingView.badge.note }}
    </p>

    <div v-if="rankingView.teams.length === 0" class="np-empty">
      <p>{{ rankingView.emptyText }}</p>
      <button v-if="rankingView.selectedDungeonId !== null" type="button" class="np-link-button" @click="selectDungeon(null)">查看全部</button>
    </div>

    <ol v-else class="np-team-list">
      <li v-for="team in rankingView.teams" :key="team.id" class="np-team" :class="{ 'is-open': expandedTeamId === team.id }">
        <button
          type="button"
          class="np-team-summary"
          :aria-expanded="expandedTeamId === team.id"
          :aria-controls="'np-team-' + team.id"
          @click="toggleTeam(team.id)"
        >
          <span class="np-rank" :class="team.rankTier ? 'is-' + team.rankTier : ''">{{ team.rankText }}</span>
          <span class="np-team-name">{{ team.name }}</span>
          <span class="np-team-region" :class="team.region.key ? 'rg-' + team.region.key : ''">{{ team.region.label }}</span>
          <span class="np-team-phase" :class="team.phase.tone ? 'is-' + team.phase.tone : ''">{{ team.phase.label }}</span>
          <span class="np-team-hp">{{ team.bossHpText }}</span>
          <span class="np-team-toggle">{{ expandedTeamId === team.id ? '收起' : '详情' }}</span>
        </button>

        <div v-if="expandedTeamId === team.id && selectedTeam" :id="'np-team-' + team.id" class="np-team-detail">
          <p class="np-team-kicker">{{ selectedTeam.kicker }}</p>
          <p class="np-team-live">{{ selectedTeam.liveSummary }}</p>
          <div v-for="group in selectedTeam.roster" :key="group.role" class="np-roster-group">
            <h3>{{ group.label }}</h3>
            <ul class="np-roster">
              <li v-for="player in group.players" :key="player.job" class="np-player">
                <span class="np-job">{{ player.job }}</span>
                <a v-if="player.streamUrl" class="np-stream-link" :href="player.streamUrl" target="_blank" rel="noopener" :title="player.streamTitle">直播 ↗</a>
                <span v-else class="np-no-stream">—</span>
              </li>
            </ul>
          </div>
        </div>
      </li>
    </ol>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useNow } from '../../../composables/useNow'
import type { RaceSyncState } from '../../../composables/useRaceData'
import {
  selectRankingView,
  selectSyncLineView,
  type PageMetaView,
  type RankingViews,
} from '../../../data'

const props = defineProps<{
  ranking: RankingViews
  meta: Pick<PageMetaView, 'status' | 'startTime'>
  sync: RaceSyncState
}>()
const emit = defineEmits<{ (e: 'refresh'): void }>()

const now = useNow(1000)
const selectedDungeonId = ref<string | null>(null)
const expandedTeamId = ref<string | null>(null)

const rankingView = computed(() => selectRankingView(props.ranking, selectedDungeonId.value))
const selectedTeam = computed(() =>
  expandedTeamId.value === null
    ? null
    : props.ranking.details.find((team) => team.id === expandedTeamId.value) ?? null
)
const syncLine = computed(() =>
  selectSyncLineView(
    { status: props.meta.status, startTime: props.meta.startTime, sync: props.sync },
    now.value
  )
)

function selectDungeon(dungeonId: string | null): void {
  selectedDungeonId.value = dungeonId
}

function toggleTeam(teamId: string): void {
  expandedTeamId.value = expandedTeamId.value === teamId ? null : teamId
}

// 刷新后选中的副本或展开的队伍不再存在时，回到稳定状态。
watch(() => props.ranking.tabs, (tabs) => {
  if (selectedDungeonId.value !== null && !tabs.some((tab) => tab.id === selectedDungeonId.value)) {
    selectedDungeonId.value = null
  }
})
watch(selectedTeam, (team) => {
  if (expandedTeamId.value !== null && team === null) expandedTeamId.value = null
})
</script>
