<template>
  <a-layout class="app-layout">
    <a-layout-header class="header">
      <div class="header-inner"><span>sis 5</span><span>my task board</span></div>
    </a-layout-header>
    <a-layout-content class="content">
      <div class="page-top">
        <div><p class="eyebrow">keep things simple</p><h1>my tasks</h1><p>write it down, get it done.</p></div>
        <a-button type="primary" size="large" @click="newTask">+ new task</a-button>
      </div>
      <div class="stats">
        <a-card><a-statistic title="all tasks" :value="tasks.length" /></a-card>
        <a-card><a-statistic title="still open" :value="openCount" /></a-card>
        <a-card><a-statistic title="finished" :value="doneCount" /></a-card>
      </div>
      <a-card class="progress-card"><span>progress</span><a-progress :percent="progress" /></a-card>
      <TaskList @edit="editTask" />
      <TaskForm :open="formOpen" :task="selectedTask" @close="formOpen = false" />
    </a-layout-content>
    <a-layout-footer class="footer">sis 5 · vue 3 + pinia</a-layout-footer>
  </a-layout>
</template>

<script setup>
import { ref } from 'vue';
import { useTasks } from './composables/useTasks';
import TaskList from './components/TaskList.vue';
import TaskForm from './components/TaskForm.vue';

const { tasks, doneCount, openCount, progress } = useTasks();
const formOpen = ref(false);
const selectedTask = ref(null);

function newTask() {
  selectedTask.value = null;
  formOpen.value = true;
}

function editTask(task) {
  selectedTask.value = task;
  formOpen.value = true;
}
</script>
