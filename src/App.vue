<!-- App.vue — 根组件：只负责数据状态（loading / error / ready）与当前版式选择 -->
<template>
  <div v-if="state.status === 'error'" class="az-error" role="alert">
    <strong>数据加载失败</strong>
    <p>{{ state.message }}</p>
    <button class="az-error-reload" @click="reload">重新加载</button>
  </div>
  <div v-else-if="state.status === 'loading'" class="az-loading">加载中…</div>
  <component
    :is="ActiveLayout"
    v-else-if="state.status === 'ready' && pageView"
    :view="pageView"
    :sync="sync"
    @refresh="refresh"
  />
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { createPageView } from './data'
import { ActiveLayout } from './layouts'
import { useRaceData } from './composables/useRaceData'
import { useRaceDataRefresh } from './composables/useRaceDataRefresh'

const { state, sync, load, refresh } = useRaceData()

// 页面视图数据由数据层统一生成；版式只接收这份数据，不再直接触碰 RaceData。
const pageView = computed(() =>
  state.value.status === 'ready' ? createPageView(state.value.data) : null
)

// 只有数据就绪且赛事进行中才会真的启动定时器；未开赛/已结束不轮询。
useRaceDataRefresh({
  ready: () => state.value.status === 'ready',
  status: () => (state.value.status === 'ready' ? state.value.data.meta.status : null),
  sync,
  refresh,
})

function reload(): void {
  void load()
}

onMounted(load)
</script>
