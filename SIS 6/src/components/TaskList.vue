<template>
  <div class="list-heading">
    <h2>my tasks</h2>
    <span>{{ filteredTasks.length }} shown</span>
  </div>
  <div class="filters">
    <a-input v-model:value="search" placeholder="search tasks" allow-clear />
    <a-select v-model:value="status" class="status-select">
      <a-select-option value="all">all tasks</a-select-option>
      <a-select-option value="open">open</a-select-option>
      <a-select-option value="done">done</a-select-option>
    </a-select>
  </div>
  <a-empty v-if="filteredTasks.length === 0" description="no tasks here" />
  <div v-else class="task-list">
    <a-card v-for="task in filteredTasks" :key="task.id" class="task-card">
      <div class="task-main">
        <a-checkbox :checked="task.done" @change="toggleTask(task.id)" />
        <div class="task-text">
          <h3 :class="{ finished: task.done }">{{ task.title }}</h3>
          <p v-if="task.description">{{ task.description }}</p>
          <div class="task-meta">
            <a-tag :color="task.priority === 'high' ? 'red' : task.priority === 'medium' ? 'blue' : 'green'">{{ task.priority }}</a-tag>
            <span v-if="task.dueDate">due {{ task.dueDate }}</span>
            <span>{{ task.done ? 'done' : 'open' }}</span>
          </div>
        </div>
        <div class="task-actions">
          <a-button size="small" @click="$emit('edit', task)">edit</a-button>
          <a-popconfirm title="delete this task?" ok-text="yes" cancel-text="no" @confirm="deleteTask(task.id)">
            <a-button size="small" danger>delete</a-button>
          </a-popconfirm>
        </div>
      </div>
    </a-card>
  </div>
</template>

<script setup>
import { useTasks } from '../composables/useTasks';
import { useTaskFilters } from '../composables/useTaskFilters';

defineEmits(['edit']);
const { toggleTask, deleteTask } = useTasks();
const { search, status, filteredTasks } = useTaskFilters();
</script>
