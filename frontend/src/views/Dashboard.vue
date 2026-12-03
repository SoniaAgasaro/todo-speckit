<script setup>
import { onMounted, ref } from "vue";
import { formatDueDate, isTodoOverdue, optionalDueDateRules, toDateInputValue } from "../config/validation.js";
import listServices from "../services/listServices.js";
import todoServices from "../services/todoServices.js";

const lists = ref([]);
const loading = ref(false);
const loadError = ref("");
const dialogError = ref("");
const saving = ref(false);
const addDialog = ref(false);
const editDialog = ref(false);
const deleteDialog = ref(false);
const addName = ref("");
const editName = ref("");
const editing = ref(null);
const deleting = ref(null);
const addForm = ref(null);
const editForm = ref(null);

const itemsDialog = ref(false);
const activeList = ref(null);
const todos = ref([]);
const todosLoading = ref(false);
const todoLoadError = ref("");
const todoDialogError = ref("");
const addItemDialog = ref(false);
const editItemDialog = ref(false);
const deleteItemDialog = ref(false);
const addTitle = ref("");
const addDueDate = ref("");
const editTitle = ref("");
const editDueDate = ref("");
const editingTodo = ref(null);
const deletingTodo = ref(null);
const addItemForm = ref(null);
const editItemForm = ref(null);

const nameRules = [(value) => !!String(value ?? "").trim() || "List name is required."];
const titleRules = [(value) => !!String(value ?? "").trim() || "Todo title is required."];

function sortLists(rows) {
  return [...rows].sort((left, right) =>
    left.name.localeCompare(right.name, undefined, { sensitivity: "base" }),
  );
}

function sortTodos(rows) {
  return [...rows].sort((left, right) => {
    if (left.completed !== right.completed) {
      return left.completed ? 1 : -1;
    }

    const leftTime = new Date(left.createdAt).getTime();
    const rightTime = new Date(right.createdAt).getTime();

    if (leftTime !== rightTime) {
      return leftTime - rightTime;
    }

    return left.id - right.id;
  });
}

function apiMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

async function loadLists() {
  loading.value = true;
  loadError.value = "";

  try {
    const response = await listServices.getLists();
    lists.value = sortLists(response.data);
  } catch (error) {
    loadError.value = apiMessage(error, "Could not load lists.");
  } finally {
    loading.value = false;
  }
}

function openAdd() {
  addName.value = "";
  dialogError.value = "";
  addDialog.value = true;
}

async function createList() {
  const result = await addForm.value?.validate();

  if (!result?.valid) {
    return;
  }

  saving.value = true;
  dialogError.value = "";

  try {
    const response = await listServices.createList({ name: addName.value.trim() });
    lists.value = sortLists([...lists.value, response.data]);
    addDialog.value = false;
    addName.value = "";
  } catch (error) {
    dialogError.value = apiMessage(error, "Could not create the list.");
  } finally {
    saving.value = false;
  }
}

function openEdit(list) {
  editing.value = list;
  editName.value = list.name;
  dialogError.value = "";
  editDialog.value = true;
}

async function saveList() {
  const result = await editForm.value?.validate();

  if (!result?.valid || !editing.value) {
    return;
  }

  saving.value = true;
  dialogError.value = "";

  try {
    const response = await listServices.updateList(editing.value.id, {
      name: editName.value.trim(),
    });
    lists.value = sortLists(
      lists.value.map((list) => (list.id === editing.value.id ? response.data : list)),
    );
    if (activeList.value?.id === response.data.id) {
      activeList.value = response.data;
    }
    editDialog.value = false;
    editing.value = null;
  } catch (error) {
    dialogError.value = apiMessage(error, "Could not rename the list.");
  } finally {
    saving.value = false;
  }
}

function openDelete(list) {
  deleting.value = list;
  dialogError.value = "";
  deleteDialog.value = true;
}

async function confirmDelete() {
  if (!deleting.value) {
    return;
  }

  saving.value = true;
  dialogError.value = "";

  try {
    await listServices.deleteList(deleting.value.id);
    if (activeList.value?.id === deleting.value.id) {
      closeItems();
    }
    lists.value = lists.value.filter((list) => list.id !== deleting.value.id);
    deleteDialog.value = false;
    deleting.value = null;
  } catch (error) {
    dialogError.value = apiMessage(error, "Could not delete the list.");
  } finally {
    saving.value = false;
  }
}

async function loadTodos(listId) {
  todosLoading.value = true;
  todoLoadError.value = "";

  try {
    const response = await todoServices.getTodos(listId);
    todos.value = sortTodos(response.data);
  } catch (error) {
    todos.value = [];
    todoLoadError.value = apiMessage(error, "Could not load todos.");
  } finally {
    todosLoading.value = false;
  }
}

async function openItems(list) {
  activeList.value = list;
  todos.value = [];
  todoLoadError.value = "";
  todoDialogError.value = "";
  addItemDialog.value = false;
  editItemDialog.value = false;
  deleteItemDialog.value = false;
  itemsDialog.value = true;
  await loadTodos(list.id);
}

function closeItems() {
  itemsDialog.value = false;
  addItemDialog.value = false;
  editItemDialog.value = false;
  deleteItemDialog.value = false;
  activeList.value = null;
  todos.value = [];
  todoLoadError.value = "";
  todoDialogError.value = "";
}

function openAddItem() {
  addTitle.value = "";
  addDueDate.value = "";
  todoDialogError.value = "";
  addItemDialog.value = true;
}

function dueDateChange(currentDueDate, inputValue) {
  const next = inputValue || null;
  const current = toDateInputValue(currentDueDate) || null;

  if (next === current) {
    return {};
  }

  return { dueDate: next };
}

async function createTodo() {
  const result = await addItemForm.value?.validate();

  if (!result?.valid || !activeList.value) {
    return;
  }

  saving.value = true;
  todoDialogError.value = "";

  try {
    const payload = { title: addTitle.value.trim() };

    if (addDueDate.value) {
      payload.dueDate = addDueDate.value;
    }

    const response = await todoServices.createTodo(activeList.value.id, payload);
    todos.value = sortTodos([...todos.value, response.data]);
    addItemDialog.value = false;
    addTitle.value = "";
    addDueDate.value = "";
  } catch (error) {
    todoDialogError.value = apiMessage(error, "Could not create the todo.");
  } finally {
    saving.value = false;
  }
}

function openEditTodo(todo) {
  editingTodo.value = todo;
  editTitle.value = todo.title;
  editDueDate.value = toDateInputValue(todo.dueDate);
  todoDialogError.value = "";
  editItemDialog.value = true;
}

async function saveTodo() {
  const result = await editItemForm.value?.validate();

  if (!result?.valid || !editingTodo.value) {
    return;
  }

  saving.value = true;
  todoDialogError.value = "";

  try {
    const response = await todoServices.updateTodo(editingTodo.value.id, {
      title: editTitle.value.trim(),
      ...dueDateChange(editingTodo.value.dueDate, editDueDate.value),
    });
    todos.value = sortTodos(
      todos.value.map((todo) => (todo.id === editingTodo.value.id ? response.data : todo)),
    );
    editItemDialog.value = false;
    editingTodo.value = null;
  } catch (error) {
    todoDialogError.value = apiMessage(error, "Could not update the todo.");
  } finally {
    saving.value = false;
  }
}

function openDeleteTodo(todo) {
  deletingTodo.value = todo;
  todoDialogError.value = "";
  deleteItemDialog.value = true;
}

async function confirmDeleteTodo() {
  if (!deletingTodo.value) {
    return;
  }

  saving.value = true;
  todoDialogError.value = "";

  try {
    await todoServices.deleteTodo(deletingTodo.value.id);
    todos.value = todos.value.filter((todo) => todo.id !== deletingTodo.value.id);
    deleteItemDialog.value = false;
    deletingTodo.value = null;
  } catch (error) {
    todoDialogError.value = apiMessage(error, "Could not delete the todo.");
  } finally {
    saving.value = false;
  }
}

async function setCompleted(todo, completed) {
  todoDialogError.value = "";

  try {
    const response = await todoServices.updateTodo(todo.id, { completed });
    todos.value = sortTodos(
      todos.value.map((item) => (item.id === todo.id ? response.data : item)),
    );
  } catch (error) {
    todoLoadError.value = apiMessage(error, "Could not update the todo.");
  }
}

onMounted(loadLists);
</script>

<template>
  <v-container class="py-8">
    <v-row>
      <v-col cols="12" md="8" offset-md="2">
        <v-card rounded="lg">
          <v-card-item>
            <v-card-title>
              <h1 class="text-h5">My Lists</h1>
            </v-card-title>
            <template #append>
              <v-btn color="primary" variant="elevated" class="oc-cta" @click="openAdd">
                + New List
              </v-btn>
            </template>
          </v-card-item>
          <v-card-text>
            <v-alert v-if="loadError" type="error" class="mb-4">{{ loadError }}</v-alert>
            <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />
            <p v-else-if="!loadError && lists.length === 0">
              No lists yet. Create your first list.
            </p>
            <v-list v-else-if="!loading" lines="one">
              <v-list-item v-for="list in lists" :key="list.id" :title="list.name">
                <template #append>
                  <v-btn
                    icon
                    size="small"
                    variant="text"
                    :aria-label="`View items for ${list.name}`"
                    @click="openItems(list)"
                  >
                    <v-icon icon="mdi-format-list-checks" />
                  </v-btn>
                  <v-btn
                    icon
                    size="small"
                    variant="text"
                    aria-label="Edit list"
                    @click="openEdit(list)"
                  >
                    <v-icon icon="mdi-pencil" />
                  </v-btn>
                  <v-btn
                    icon
                    size="small"
                    variant="text"
                    aria-label="Delete list"
                    @click="openDelete(list)"
                  >
                    <v-icon icon="mdi-delete" />
                  </v-btn>
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="addDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-title>New list</v-card-title>
        <v-card-text>
          <v-alert v-if="dialogError" type="error" class="mb-4">{{ dialogError }}</v-alert>
          <v-form ref="addForm" @submit.prevent="createList">
            <v-text-field v-model="addName" label="List name" :rules="nameRules" />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="addDialog = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
            @click="createList"
          >
            Create
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-title>Rename list</v-card-title>
        <v-card-text>
          <v-alert v-if="dialogError" type="error" class="mb-4">{{ dialogError }}</v-alert>
          <v-form ref="editForm" @submit.prevent="saveList">
            <v-text-field v-model="editName" label="List name" :rules="nameRules" />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="editDialog = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
            @click="saveList"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-title>Delete list</v-card-title>
        <v-card-text>
          <v-alert v-if="dialogError" type="error" class="mb-4">{{ dialogError }}</v-alert>
          <p>Delete "{{ deleting?.name }}"?</p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="deleteDialog = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
            @click="confirmDelete"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="itemsDialog" max-width="640">
      <v-card rounded="lg">
        <v-card-item>
          <v-card-title>{{ activeList?.name }} — Items</v-card-title>
          <template #append>
            <v-btn color="primary" variant="elevated" class="oc-cta" @click="openAddItem">
              + Add Item
            </v-btn>
          </template>
        </v-card-item>
        <v-card-text>
          <v-alert v-if="todoLoadError" type="error" class="mb-4">{{ todoLoadError }}</v-alert>
          <v-progress-linear v-if="todosLoading" indeterminate color="primary" class="mb-4" />
          <p v-else-if="!todoLoadError && todos.length === 0">No todos in this list yet.</p>
          <v-list v-else-if="!todosLoading" lines="one">
            <v-list-item v-for="todo in todos" :key="todo.id">
              <template #prepend>
                <v-checkbox
                  :model-value="todo.completed"
                  hide-details
                  density="compact"
                  color="primary"
                  :aria-label="
                    todo.completed
                      ? `Mark ${todo.title} incomplete`
                      : `Mark ${todo.title} complete`
                  "
                  @update:model-value="(value) => setCompleted(todo, value === true)"
                />
              </template>
              <v-list-item-title>
                <span :class="{ 'todo-complete': todo.completed }">{{ todo.title }}</span>
                <span
                  v-if="todo.dueDate"
                  class="ms-2"
                  :class="{ 'text-error todo-overdue': isTodoOverdue(todo) }"
                >
                  {{ formatDueDate(toDateInputValue(todo.dueDate)) }}
                </span>
              </v-list-item-title>
              <template #append>
                <v-btn
                  icon
                  size="small"
                  variant="text"
                  aria-label="Edit todo"
                  @click="openEditTodo(todo)"
                >
                  <v-icon icon="mdi-pencil" />
                </v-btn>
                <v-btn
                  icon
                  size="small"
                  variant="text"
                  aria-label="Delete todo"
                  @click="openDeleteTodo(todo)"
                >
                  <v-icon icon="mdi-delete" />
                </v-btn>
              </template>
            </v-list-item>
          </v-list>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="closeItems">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="addItemDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-title>Add item</v-card-title>
        <v-card-text>
          <v-alert v-if="todoDialogError" type="error" class="mb-4">{{ todoDialogError }}</v-alert>
          <v-form ref="addItemForm" @submit.prevent="createTodo">
            <v-text-field v-model="addTitle" label="Todo title" :rules="titleRules" />
            <v-text-field
              v-model="addDueDate"
              label="Due date"
              type="date"
              :rules="optionalDueDateRules"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="addItemDialog = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
            @click="createTodo"
          >
            Add
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editItemDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-title>Edit item</v-card-title>
        <v-card-text>
          <v-alert v-if="todoDialogError" type="error" class="mb-4">{{ todoDialogError }}</v-alert>
          <v-form ref="editItemForm" @submit.prevent="saveTodo">
            <v-text-field v-model="editTitle" label="Todo title" :rules="titleRules" />
            <v-text-field
              v-model="editDueDate"
              label="Due date"
              type="date"
              :rules="optionalDueDateRules"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="editItemDialog = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
            @click="saveTodo"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteItemDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-title>Delete item</v-card-title>
        <v-card-text>
          <v-alert v-if="todoDialogError" type="error" class="mb-4">{{ todoDialogError }}</v-alert>
          <p>Delete "{{ deletingTodo?.title }}"?</p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="deleteItemDialog = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
            @click="confirmDeleteTodo"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<style scoped>
.todo-complete {
  text-decoration: line-through;
  opacity: 0.72;
}
</style>
