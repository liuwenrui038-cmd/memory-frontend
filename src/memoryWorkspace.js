import { inject, provide, readonly, ref } from 'vue'

const key = Symbol('memory workspace')

export function provideMemoryWorkspace(openEditor) {
  const revision = ref(0)
  const notifyMemoryChange = () => { revision.value++ }
  provide(key, { openEditor, revision: readonly(revision), notifyMemoryChange })
  return { notifyMemoryChange }
}

export function useMemoryWorkspace() {
  return inject(key)
}
