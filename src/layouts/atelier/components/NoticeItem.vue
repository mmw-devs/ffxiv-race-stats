<!-- NoticeItem.vue — 公告条目（hero 滚动面板 ↔ 弹窗共用同一条渲染路径） -->
<script setup lang="ts">
// 传入 number 时渲染编号（弹窗用），不传则为纯文本（hero 滚动面板用）。
defineProps<{ text: string; number?: string }>()
</script>

<template>
  <div class="az-notice-item">
    <span v-if="number" class="az-notice-no">{{ number }}</span>
    <span>{{ text }}</span>
  </div>
</template>
