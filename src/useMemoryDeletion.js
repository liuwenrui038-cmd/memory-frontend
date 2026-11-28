import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from './api/request'
import { useMemoryWorkspace } from './memoryWorkspace'

export function useMemoryDeletion() {
  const { notifyMemoryChange } = useMemoryWorkspace()
  const deletingId = ref(null)

  async function handleDelete(row) {
      if (deletingId.value !== null) return
      deletingId.value = row.id
      try {
          await ElMessageBox.confirm(
              `确定删除「${row.title}」吗？删除后无法恢复。`,
              '删除记录',
              {
                  confirmButtonText: '删除',
                  cancelButtonText: '取消',
                  type: 'warning'
              }
          )

          await request.delete(`/memories/${row.id}`)
          ElMessage.success('删除成功')
          notifyMemoryChange()
      } catch (error) {
          // 用户取消确认时，不执行删除
          if (error === 'cancel' || error === 'close') {
              return
          }

          console.error('删除记录失败：', error)
          ElMessage.error('删除失败，请检查后端服务')
      } finally {
          deletingId.value = null
      }
  }

  return { deletingId, handleDelete }
}
