import apiClient from "./services.js";

export default {
  getTodos(listId) {
    return apiClient.get(`lists/${listId}/todos`);
  },

  createTodo(listId, todo) {
    return apiClient.post(`lists/${listId}/todos`, { title: todo.title });
  },

  updateTodo(todoId, todo) {
    const body = {};

    if (Object.prototype.hasOwnProperty.call(todo, "title")) {
      body.title = todo.title;
    }

    if (Object.prototype.hasOwnProperty.call(todo, "completed")) {
      body.completed = todo.completed;
    }

    return apiClient.put(`todos/${todoId}`, body);
  },

  deleteTodo(todoId) {
    return apiClient.delete(`todos/${todoId}`);
  },
};
