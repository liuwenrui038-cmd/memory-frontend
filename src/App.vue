<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MemoryEditorDrawer from './components/MemoryEditorDrawer.vue'
import { provideMemoryWorkspace } from './memoryWorkspace'

const route = useRoute()
const narrowScreen = window.matchMedia('(max-width: 700px)')
const sidebarOpen = ref(!narrowScreen.matches)
const pageContent = ref(null)
const editor = ref(null)

function openEditor(record) {
  if (narrowScreen.matches) sidebarOpen.value = false
  editor.value?.open(record)
}

const { notifyMemoryChange } = provideMemoryWorkspace(openEditor)

watch(() => route.path, () => {
  if (pageContent.value) pageContent.value.scrollTop = 0
  if (narrowScreen.matches) sidebarOpen.value = false
})

const menuItems = [
  { path: '/home', label: '首页', icon: '⌂' },
  { path: '/memories', label: '全部作品', icon: '▤' },
  { path: '/timeline', label: '时间线', icon: '◷' },
  { path: '/calendar', label: '月历', icon: '▦' },
  { path: '/tags', label: '标签档案室', icon: '◇' }
]
</script>

<template>
  <div class="app-layout" :class="{ 'sidebar-open': sidebarOpen }" @keydown.esc="narrowScreen.matches && (sidebarOpen = false)">
  
    <aside id="memory-sidebar" class="sidebar" :class="{ collapsed: !sidebarOpen }">
      <div class="brand">
        <div class="brand-icon">M</div>
        <span v-if="sidebarOpen">Memory</span>
      </div>

      <button
        type="button"
        class="sidebar-create"
        aria-label="新增记录"
        aria-haspopup="dialog"
        :title="sidebarOpen ? undefined : '新增记录'"
        @click="openEditor()"
      >
        <span aria-hidden="true">＋</span>
        <span v-if="sidebarOpen">新增记录</span>
      </button>

      <nav class="menu" aria-label="主导航">
        <RouterLink
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          class="menu-item"
          :class="{ active: route.path === item.path || route.path.startsWith(item.path + '/') }"
          :aria-label="item.label"
          :title="sidebarOpen ? undefined : item.label"
        >
          <span class="menu-icon" aria-hidden="true">{{ item.icon }}</span>
          <span v-if="sidebarOpen">{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="sidebar-bottom">
        <button
          class="collapse-button"
          type="button"
          aria-controls="memory-sidebar"
          :aria-expanded="sidebarOpen"
          :aria-label="sidebarOpen ? '收起侧边栏' : '展开侧边栏'"
          @click="sidebarOpen = !sidebarOpen"
        >
          <span aria-hidden="true">{{ sidebarOpen ? '←' : '→' }}</span>
          <span v-if="sidebarOpen">收起侧边栏</span>
        </button>
      </div>
    </aside>

    <div v-if="sidebarOpen" class="sidebar-backdrop" aria-hidden="true" @click="sidebarOpen = false" />

    <div class="main-area">
      <header class="topbar">
        <span class="breadcrumb">Memory / {{ route.meta.title || '我的空间' }}</span>
      </header>

      <main ref="pageContent" class="page-content" aria-label="页面内容" tabindex="0">
        <RouterView />
      </main>
    </div>
    <MemoryEditorDrawer ref="editor" @saved="notifyMemoryChange" />
  </div>
</template>

<style scoped>
.app-layout {
  position: relative;
  display: grid;
  grid-template-columns: var(--sidebar-rail-width) minmax(0, 1fr);
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
}

.app-layout.sidebar-open {
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
}

.sidebar {
  display: flex;
  grid-area: 1 / 1;
  min-height: 0;
  flex-direction: column;
  gap: var(--space-6);
  padding: var(--space-4) var(--space-3);
  background: var(--color-sidebar);
  border-inline-end: 1px solid var(--color-divider);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2);
  color: var(--color-text);
  font-size: 18px;
  font-weight: 650;
  white-space: nowrap;
}

.brand-icon {
  display: grid;
  flex: 0 0 32px;
  height: 32px;
  place-items: center;
  border-radius: var(--radius-sm);
  background: var(--color-text);
  color: var(--color-surface);
  font-family: Georgia, serif;
}

.menu {
  display: flex;
  min-height: 0;
  flex-direction: column;
  gap: var(--space-1);
  overflow: auto;
  overscroll-behavior: contain;
}

.menu-item,
.collapse-button {
  display: flex;
  min-height: 40px;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-3);
  padding: 0 var(--space-2);
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  font-size: 14px;
  white-space: nowrap;
}

.menu-item:hover,
.menu-item.active,
.collapse-button:hover {
  background: var(--color-interactive);
  color: var(--color-text);
}

.menu-item.active { font-weight: 600; }

.menu-icon {
  display: grid;
  width: 22px;
  flex-shrink: 0;
  place-items: center;
  font-size: 19px;
}

.sidebar-bottom { margin-top: auto; }

.sidebar-create {
  display: flex;
  min-height: 40px;
  align-items: center;
  gap: var(--space-2);
  padding-inline: var(--space-2);
  border: 0;
  border-radius: var(--radius-md);
  background: var(--color-text);
  color: var(--color-surface);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.sidebar-create:hover { background: var(--color-control-hover); }

.collapse-button {
  width: 100%;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.collapsed :is(.brand, .menu-item, .collapse-button, .sidebar-create) {
  justify-content: center;
  padding-inline: 0;
}

.sidebar-backdrop { display: none; }

.main-area {
  display: grid;
  grid-area: 1 / 2;
  min-width: 0;
  min-height: 0;
  grid-template-rows: auto minmax(0, 1fr);
}

.topbar {
  display: flex;
  min-height: var(--topbar-height);
  align-items: center;
  padding: var(--space-2) var(--page-gutter);
  border-bottom: 1px solid var(--color-divider);
  background: var(--color-surface);
}

.breadcrumb {
  color: var(--color-text-secondary);
  font-size: 13px;
  overflow-wrap: anywhere;
}

.page-content {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding: var(--page-gutter);
}

@media (max-width: 700px) {
  .app-layout.sidebar-open {
    grid-template-columns: var(--sidebar-rail-width) minmax(0, 1fr);
  }

  .sidebar { padding-inline: var(--space-2); }

  .sidebar-open .sidebar {
    position: absolute;
    z-index: 3;
    inset-block: 0;
    inset-inline-start: 0;
    width: min(var(--sidebar-width), 78vw);
  }

  .sidebar-open .sidebar-backdrop {
    position: absolute;
    z-index: 2;
    display: block;
    inset: 0;
    background: var(--color-overlay);
  }
}
</style>
