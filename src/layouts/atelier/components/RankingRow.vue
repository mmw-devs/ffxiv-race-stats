<!-- RankingRow.vue — 排名行（单支队伍：名次 / 队名 / 职业 / 血量 / 阶段） -->
<template>
  <div class="az-team" :class="medalClass" @click="onRowClick">
    <span class="az-team-rank" :class="medalClass">{{ team.rankText }}</span>
    <span class="az-team-name">
      <button
        type="button"
        class="az-team-open"
        :aria-label="'查看 ' + team.name + ' 的详情'"
        @click.stop="select"
      >
        <span class="az-name-t">{{ team.name }}</span>
      </button>
      <span class="az-region" :class="regionClass">{{ team.region.label }}</span>
    </span>
    <div class="az-team-comp">
      <!-- 分组来自名册模块，行内只负责在组间插间隔，不再硬编码 2T/2H/4DPS 位置 -->
      <template v-for="(group, gi) in team.roster" :key="group.role">
        <span v-if="gi > 0" class="az-role-gap"></span>
        <template v-for="(p, pi) in group.players" :key="group.role + '-' + pi">
          <a
            v-if="p.live"
            class="az-job is-live"
            :class="p.role"
            :href="p.streamUrl ?? undefined"
            target="_blank"
            rel="noopener"
            :title="p.streamTitle"
            @click.stop
          >{{ p.job }}</a>
          <span v-else class="az-job" :class="p.role">{{ p.job }}</span>
        </template>
      </template>
    </div>
    <span class="az-team-hp">{{ team.bossHpText }}</span>
    <span class="az-team-phase" :class="phaseClass">{{ team.phase.label }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { TeamView } from '../../../data'

const props = defineProps<{ team: TeamView }>()
const emit = defineEmits<{ (e: 'select', teamId: string): void }>()

const RANK_CLASSES = { gold: 'n1', silver: 'n2', bronze: 'n3' } as const

const medalClass = computed(() =>
  props.team.rankTier === null ? '' : RANK_CLASSES[props.team.rankTier]
)
const regionClass = computed(() =>
  props.team.region.key === null ? '' : `rg-${props.team.region.key}`
)
const phaseClass = computed(() => props.team.phase.tone ?? '')

function select(): void {
  emit('select', props.team.id)
}

/**
 * 整行可点（触屏友好），但直播链接与队名按钮自己处理点击。
 * 队名按钮承担键盘/读屏语义，行点击只是便利。
 */
function onRowClick(event: MouseEvent): void {
  const target = event.target
  if (target instanceof Element && target.closest('a, button')) return
  select()
}
</script>
