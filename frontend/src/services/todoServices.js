import apiClient from "./services.js";

export default {
  getTodos(listId) {
    return apiClient.get(`lists/${listId}/todos`);
  },

  createTodo(listId, todo) {
    const body = { title: todo.title };

    if (Object.prototype.hasOwnProperty.call(todo, "dueDate")) {
      body.dueDate = todo.dueDate;
    }

    return apiClient.post(`lists/${listId}/todos`, body);
  },

  updateTodo(todoId, todo) {
    const body = {};

    if (Object.prototype.hasOwnProperty.call(todo, "title")) {
      body.title = todo.title;
    }

    if (Object.prototype.hasOwnProperty.call(todo, "completed")) {
      body.completed = todo.completed;
    }

    if (Object.prototype.hasOwnProperty.call(todo, "dueDate")) {
      body.dueDate = todo.dueDate;
    }

    return apiClient.put(`todos/${todoId}`, body);
  },

  deleteTodo(todoId) {
    return apiClient.delete(`todos/${todoId}`);
  },
};
