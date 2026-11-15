import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

const sampleTasks = [
  { id: 1, title: 'finish the vue lesson', description: 'go through the examples from class', priority: 'high', dueDate: '', done: false },
  { id: 2, title: 'read my notes', description: 'check the stuff i wrote down yesterday', priority: 'medium', dueDate: '', done: true },
  { id: 3, title: 'send the homework', description: 'upload it before the deadline', priority: 'low', dueDate: '', done: false }
];

function savedTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem('sis5-tasks'));
    if (Array.isArray(saved)) return saved;
  } catch {
    return sampleTasks;
  }
  return sampleTasks;
}

export const useTaskStore = defineStore('tasks', () => {
  const tasks = ref(savedTasks());

  watch(tasks, value => {
    try {
      localStorage.setItem('sis5-tasks', JSON.stringify(value));
    } catch {
      return;
    }
  }, { deep: true });

  function addTask(fields) {
    const id = tasks.value.length ? Math.max(...tasks.value.map(task => task.id)) + 1 : 1;
    tasks.value.unshift({ id, ...fields, done: false });
  }

  function updateTask(id, fields) {
    const task = tasks.value.find(item => item.id === id);
    if (task) Object.assign(task, fields);
  }

  function toggleTask(id) {
    const task = tasks.value.find(item => item.id === id);
    if (task) task.done = !task.done;
  }

  function deleteTask(id) {
    tasks.value = tasks.value.filter(task => task.id !== id);
  }

  return { tasks, addTask, updateTask, toggleTask, deleteTask };
});
