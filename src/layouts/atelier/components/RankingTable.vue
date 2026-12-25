<!-- RankingTable.vue — 排名表格 -->
<template>
  <div class="az-ledger reveal">
    <div class="az-ledger-head">
      <span class="az-lh-rank">RANK</span>
      <span class="az-lh-team">TEAM</span>
      <span class="az-lh-comp">COMP</span>
      <span class="az-lh-hp">BOSS HP</span>
      <span class="az-lh-phase">PHASE</span>
    </div>

    <RankingRow
      v-for="team in visibleTeams"
      :key="team.id"
      :team="team"
      @select="emit('select-team', $event)"
    />

    <button
      v-if="canExpand"
      type="button"
      class="az-expand"
      :class="{ 'is-open': expanded }"
      :aria-expanded="expanded"
      @click="toggle"
    >
      {{ expanded ? '收起' : '展开全部 ' + teams.length + ' 队' }}
    </button>
  </div>
</template>

<script setup lang="ts">
import RankingRow from './RankingRow.vue'
import { useExpandableList } from '../../../composables/useExpandableList'
import type { TeamView } from '../../../data'

const props = defineProps<{ teams: TeamView[] }>()
const emit = defineEmits<{ (e: 'select-team', teamId: string): void }>()

// 过滤、排序和阶段/血量解释都由数据层完成；布局只负责默认收起与展开。
const { expanded, canExpand, visibleItems: visibleTeams, toggle } = useExpandableList(
  () => props.teams,
  15
)
</script>
