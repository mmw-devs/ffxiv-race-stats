<!-- TeamDetail.vue — 队伍详情内容（名册 / 在播视角 / 当前状态） -->
<template>
  <div class="az-team-detail">
    <div class="az-team-detail-summary">
      <span class="az-detail-rank" :class="medalClass">{{ team.rankText }}</span>
      <span class="az-region" :class="regionClass">{{ team.region.label }}</span>
      <span class="az-team-phase" :class="phaseClass">{{ team.phase.label }}</span>
      <span class="az-detail-hp">Boss {{ team.bossHpText }}</span>
    </div>

    <p class="az-detail-live">{{ team.liveSummary }}</p>

    <div class="az-roster">
      <section v-for="group in team.roster" :key="group.role" class="az-roster-group">
        <p class="az-panel-label">{{ group.label }}</p>
        <ul class="az-roster-list">
          <li
            v-for="(player, index) in group.players"
            :key="group.role + '-' + index"
            class="az-roster-player"
            :class="player.role"
          >
            <span class="az-roster-job">{{ player.job }}</span>
            <a
              v-if="player.live"
              class="az-roster-link"
              :href="player.streamUrl ?? undefined"
              target="_blank"
              rel="noopener"
            >直播中 ↗</a>
            <span v-else class="az-roster-off">未开播</span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { TeamDetailView } from '../../../data'

const props = defineProps<{ team: TeamDetailView }>()

const RANK_CLASSES = { gold: 'n1', silver: 'n2', bronze: 'n3' } as const

const medalClass = computed(() =>
  props.team.rankTier === null ? '' : RANK_CLASSES[props.team.rankTier]
)
const regionClass = computed(() =>
  props.team.region.key === null ? '' : `rg-${props.team.region.key}`
)
const phaseClass = computed(() => props.team.phase.tone ?? '')
</script>
