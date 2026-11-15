<template>
  <a-modal :open="open" :title="task ? 'edit task' : 'new task'" :footer="null" @cancel="$emit('close')">
    <form class="task-form" @submit.prevent="save">
      <label for="task-title">title</label>
      <a-input id="task-title" v-model:value="title" maxlength="80" placeholder="what do you need to do?" />
      <label for="task-description">notes</label>
      <a-textarea id="task-description" v-model:value="description" :rows="3" maxlength="300" placeholder="a bit more detail" />
      <label for="task-priority">priority</label>
      <a-select id="task-priority" v-model:value="priority">
        <a-select-option value="low">low</a-select-option>
        <a-select-option value="medium">medium</a-select-option>
        <a-select-option value="high">high</a-select-option>
      </a-select>
      <label for="task-date">due date</label>
      <input id="task-date" v-model="dueDate" type="date" class="date-input" />
      <p v-if="error" class="error">{{ error }}</p>
      <div class="form-actions">
        <a-button @click="$emit('close')">cancel</a-button>
        <a-button type="primary" html-type="submit">save task</a-button>
      </div>
    </form>
  </a-modal>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useTasks } from '../composables/useTasks';

const props = defineProps({ open: Boolean, task: { type: Object, default: null } });
const emit = defineEmits(['close']);
const { addTask, updateTask } = useTasks();
const title = ref('');
const description = ref('');
const priority = ref('medium');
const dueDate = ref('');
const error = ref('');

watch(() => props.open, open => {
  if (!open) return;
  title.value = props.task?.title || '';
  description.value = props.task?.description || '';
  priority.value = props.task?.priority || 'medium';
  dueDate.value = props.task?.dueDate || '';
  error.value = '';
});

function save() {
  if (!title.value.trim()) {
    error.value = 'please write a title.';
    return;
  }
  const fields = { title: title.value.trim(), description: description.value.trim(), priority: priority.value, dueDate: dueDate.value };
  if (props.task) updateTask(props.task.id, fields);
  else addTask(fields);
  emit('close');
}
</script>
