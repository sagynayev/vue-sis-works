import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useTaskStore } from '../stores/tasks';

export function useTasks() {
  const store = useTaskStore();
  const { tasks } = storeToRefs(store);
  const doneCount = computed(() => tasks.value.filter(task => task.done).length);
  const openCount = computed(() => tasks.value.length - doneCount.value);
  const progress = computed(() => tasks.value.length ? Math.round(doneCount.value / tasks.value.length * 100) : 0);

  return { tasks, doneCount, openCount, progress, addTask: store.addTask, updateTask: store.updateTask, toggleTask: store.toggleTask, deleteTask: store.deleteTask };
}
