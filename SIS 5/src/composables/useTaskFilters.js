import { computed, ref } from 'vue';
import { useTasks } from './useTasks';

export function useTaskFilters() {
  const { tasks } = useTasks();
  const search = ref('');
  const status = ref('all');
  const filteredTasks = computed(() => tasks.value.filter(task => {
    const matchesText = task.title.toLowerCase().includes(search.value.trim().toLowerCase());
    const matchesStatus = status.value === 'all' || (status.value === 'done' ? task.done : !task.done);
    return matchesText && matchesStatus;
  }));

  return { search, status, filteredTasks };
}
