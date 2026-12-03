/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import { formatDueDate } from "../src/config/validation.js";
import listServices from "../src/services/listServices.js";
import todoServices from "../src/services/todoServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/listServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
  },
}));

vi.mock("../src/services/todoServices.js", () => ({
  default: {
    getTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
  },
}));

async function mountDashboard() {
  const { wrapper } = await mountWithPlugins(Dashboard);
  await flushPromises();
  return wrapper;
}

async function clickLabel(wrapper, label) {
  const inWrapper = wrapper
    .findAll("button")
    .find((button) => button.text().trim() === label);

  if (inWrapper) {
    await inWrapper.trigger("click");
  } else {
    const button = [...document.querySelectorAll("button")].find(
      (item) => item.textContent.trim() === label,
    );

    if (!button) {
      throw new Error(`Button not found: ${label}`);
    }

    button.click();
  }

  await flushPromises();
}

async function clickIcon(wrapper, label) {
  const inWrapper = wrapper.find(`[aria-label="${label}"]`);

  if (inWrapper.exists()) {
    await inWrapper.trigger("click");
  } else {
    const button = document.querySelector(`[aria-label="${label}"]`);

    if (!button) {
      throw new Error(`Icon not found: ${label}`);
    }

    button.click();
  }

  await flushPromises();
}

function dialogInput() {
  return document.querySelector(
    '.v-overlay-container input:not([type="checkbox"]):not([type="hidden"]), .v-dialog input:not([type="checkbox"]):not([type="hidden"]), input:not([type="checkbox"]):not([type="hidden"])',
  );
}

async function setDialogInput(value) {
  const input = dialogInput();

  if (!input) {
    throw new Error("List name field not found");
  }

  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
}

describe("Feature 2 — Todo List Management", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    vi.clearAllMocks();
    listServices.getLists.mockResolvedValue({ data: [] });
    todoServices.getTodos.mockResolvedValue({ data: [] });
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      listServices.createList.mockResolvedValue({
        data: { id: 1, name: "Groceries", userId: 1 },
      });

      const wrapper = await mountDashboard();
      await clickLabel(wrapper, "+ New List");
      await setDialogInput("Groceries");
      await clickLabel(wrapper, "Create");

      expect(listServices.createList).toHaveBeenCalledWith({ name: "Groceries" });
      expect(wrapper.text()).toContain("Groceries");
      expect(document.querySelector(".v-overlay--active")).toBeNull();
    });

    it("User creates a list with an empty name", async () => {
      const wrapper = await mountDashboard();
      await clickLabel(wrapper, "+ New List");
      await setDialogInput("   ");
      await clickLabel(wrapper, "Create");

      expect(listServices.createList).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain("List name is required.");
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      listServices.getLists.mockResolvedValue({
        data: [
          { id: 1, name: "Personal", userId: 1 },
          { id: 2, name: "Work", userId: 1 },
        ],
      });

      const wrapper = await mountDashboard();

      expect(wrapper.text()).toContain("Personal");
      expect(wrapper.text()).toContain("Work");
      expect(wrapper.text()).not.toContain("Secret Project");
      expect(wrapper.findAll('[aria-label="Edit list"]')).toHaveLength(2);
      expect(wrapper.findAll('[aria-label="Delete list"]')).toHaveLength(2);
    });

    it("User has no lists", async () => {
      const wrapper = await mountDashboard();

      expect(wrapper.text()).toContain("No lists yet. Create your first list.");
    });
  });

  describe("US-2.3 — Manage list rows", () => {
    it("List rows show edit and delete actions", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 4, name: "Groceries", userId: 1 }],
      });

      const wrapper = await mountDashboard();
      const row = wrapper.findAll(".v-list-item").find((item) => item.text().includes("Groceries"));

      expect(row).toBeTruthy();
      expect(row.find('[aria-label="Edit list"]').exists()).toBe(true);
      expect(row.find('[aria-label="Delete list"]').exists()).toBe(true);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 4, name: "Groceries", userId: 1 }],
      });
      listServices.updateList.mockResolvedValue({
        data: { id: 4, name: "Shopping", userId: 1 },
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "Edit list");

      expect(dialogInput().value).toBe("Groceries");

      await setDialogInput("Shopping");
      await clickLabel(wrapper, "Save");

      expect(listServices.updateList).toHaveBeenCalledWith(4, { name: "Shopping" });
      expect(wrapper.text()).toContain("Shopping");
      expect(wrapper.text()).not.toContain("Groceries");
    });

    it("User deletes a list", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 4, name: "Groceries", userId: 1 }],
      });
      listServices.deleteList.mockResolvedValue({ data: { message: "List deleted." } });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "Delete list");
      await clickLabel(wrapper, "Delete");

      expect(listServices.deleteList).toHaveBeenCalledWith(4);
      expect(wrapper.text()).not.toContain("Groceries");
      expect(wrapper.text()).toContain("No lists yet. Create your first list.");
    });
  });
});

/**
 * Feature 3 — Todo List Item Management
 * Spec: features/feature-3-todo-list-item-management.md
 */
describe("Feature 3 — Todo List Item Management", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    vi.clearAllMocks();
    listServices.getLists.mockResolvedValue({ data: [] });
    todoServices.getTodos.mockResolvedValue({ data: [] });
  });

  async function clickCheckbox(label) {
    const labeled = document.querySelector(`[aria-label="${label}"]`);
    const input = labeled?.matches?.('input[type="checkbox"]')
      ? labeled
      : labeled?.querySelector?.('input[type="checkbox"]');

    if (!input) {
      throw new Error(`Checkbox not found: ${label}`);
    }

    input.click();
    await flushPromises();
  }

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.createTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          userId: 1,
          createdAt: "2026-07-02T12:05:00.000Z",
        },
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");
      await clickLabel(wrapper, "+ Add Item");
      await setDialogInput("Buy milk");
      await clickLabel(wrapper, "Add");

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, { title: "Buy milk" });
      expect(document.body.textContent).toContain("Buy milk");
      expect(document.body.textContent).toContain("Groceries — Items");
    });

    it("User adds a todo with an empty title", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");
      await clickLabel(wrapper, "+ Add Item");
      await setDialogInput("   ");
      await clickLabel(wrapper, "Add");

      expect(todoServices.createTodo).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain("Todo title is required.");
    });

    it("Add item is only available inside the items dialog", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });

      const wrapper = await mountDashboard();

      expect(wrapper.text()).not.toContain("+ Add Item");
      expect(document.body.textContent).not.toContain("+ Add Item");
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("List items dialog shows empty state", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 3, name: "Personal", userId: 1 }],
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Personal");

      expect(todoServices.getTodos).toHaveBeenCalledWith(3);
      expect(document.body.textContent).toContain("No todos in this list yet.");
    });

    it("User opens items for different lists", async () => {
      listServices.getLists.mockResolvedValue({
        data: [
          { id: 2, name: "Work", userId: 1 },
          { id: 3, name: "Personal", userId: 1 },
        ],
      });
      todoServices.getTodos.mockImplementation((listId) => {
        if (listId === 3) {
          return Promise.resolve({
            data: [{ id: 1, listId: 3, title: "Call mom", completed: false, userId: 1, createdAt: "2026-07-02T12:00:00.000Z" }],
          });
        }

        return Promise.resolve({
          data: [
            { id: 2, listId: 2, title: "Email client", completed: false, userId: 1, createdAt: "2026-07-02T12:01:00.000Z" },
            { id: 3, listId: 2, title: "Write report", completed: false, userId: 1, createdAt: "2026-07-02T12:02:00.000Z" },
          ],
        });
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Personal");

      expect(document.body.textContent).toContain("Call mom");
      expect(document.body.textContent).not.toContain("Email client");

      await clickLabel(wrapper, "Close");
      await clickIcon(wrapper, "View items for Work");

      expect(document.body.textContent).toContain("Email client");
      expect(document.body.textContent).toContain("Write report");
      expect(document.body.textContent).not.toContain("Call mom");
      expect(todoServices.getTodos).toHaveBeenCalledWith(3);
      expect(todoServices.getTodos).toHaveBeenCalledWith(2);
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [{ id: 10, listId: 1, title: "Buy milk", completed: false, userId: 1, createdAt: "2026-07-02T12:05:00.000Z" }],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: { id: 10, listId: 1, title: "Buy milk", completed: true, userId: 1, createdAt: "2026-07-02T12:05:00.000Z" },
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");
      await clickCheckbox("Mark Buy milk complete");

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: true });
      expect(document.querySelector(".todo-complete")?.textContent).toContain("Buy milk");
    });

    it("User marks a completed todo as incomplete", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [{ id: 10, listId: 1, title: "Buy milk", completed: true, userId: 1, createdAt: "2026-07-02T12:05:00.000Z" }],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: { id: 10, listId: 1, title: "Buy milk", completed: false, userId: 1, createdAt: "2026-07-02T12:05:00.000Z" },
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");
      expect(document.querySelector(".todo-complete")?.textContent).toContain("Buy milk");

      await clickCheckbox("Mark Buy milk incomplete");

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: false });
      expect(document.querySelector(".todo-complete")).toBeNull();
      expect(document.body.textContent).toContain("Buy milk");
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [{ id: 10, listId: 1, title: "Buy milk", completed: false, userId: 1, createdAt: "2026-07-02T12:05:00.000Z" }],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: { id: 10, listId: 1, title: "Buy oat milk", completed: false, userId: 1, createdAt: "2026-07-02T12:05:00.000Z" },
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");
      await clickIcon(wrapper, "Edit todo");

      expect(dialogInput().value).toBe("Buy milk");

      await setDialogInput("Buy oat milk");
      await clickLabel(wrapper, "Save");

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { title: "Buy oat milk" });
      expect(document.body.textContent).toContain("Buy oat milk");
    });

    it("User deletes a todo", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [{ id: 10, listId: 1, title: "Buy milk", completed: false, userId: 1, createdAt: "2026-07-02T12:05:00.000Z" }],
      });
      todoServices.deleteTodo.mockResolvedValue({ data: { message: "Todo deleted." } });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");
      await clickIcon(wrapper, "Delete todo");
      await clickLabel(wrapper, "Delete");

      expect(todoServices.deleteTodo).toHaveBeenCalledWith(10);
      expect(document.body.textContent).not.toContain("Buy milk");
      expect(document.body.textContent).toContain("No todos in this list yet.");
    });
  });
});

/**
 * Feature 5 — Todo Due Date
 * Spec: features/feature-5-todo-due-date.md
 */
function localIsoDate(offsetDays) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function dateInput() {
  const input = [...document.querySelectorAll('input[type="date"]')].at(-1);

  if (!input) {
    throw new Error("Due date field not found");
  }

  return input;
}

async function setDateInput(value) {
  const input = dateInput();
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
}

describe("Feature 5 — Todo Due Date", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    vi.clearAllMocks();
    listServices.getLists.mockResolvedValue({
      data: [{ id: 1, name: "Groceries", userId: 1 }],
    });
    todoServices.getTodos.mockResolvedValue({ data: [] });
  });

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      todoServices.createTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: "2026-07-15",
          userId: 1,
        },
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");
      await clickLabel(wrapper, "+ Add Item");
      await setDialogInput("Buy milk");
      await setDateInput("2026-07-15");
      await clickLabel(wrapper, "Add");

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, {
        title: "Buy milk",
        dueDate: "2026-07-15",
      });
      expect(document.body.textContent).toContain(formatDueDate("2026-07-15"));
    });

    it("User adds a todo without a due date", async () => {
      todoServices.createTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: null,
          userId: 1,
        },
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");
      await clickLabel(wrapper, "+ Add Item");
      await setDialogInput("Buy milk");
      expect(dateInput().value).toBe("");
      await clickLabel(wrapper, "Add");

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, { title: "Buy milk" });
      expect(document.body.textContent).toContain("Buy milk");
      expect(document.querySelector(".todo-overdue")).toBeNull();
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            dueDate: null,
            userId: 1,
          },
        ],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: "2026-07-20",
          userId: 1,
        },
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");
      await clickIcon(wrapper, "Edit todo");

      expect(dateInput().value).toBe("");

      await setDateInput("2026-07-20");
      await clickLabel(wrapper, "Save");

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: "2026-07-20",
      });
      expect(document.body.textContent).toContain(formatDueDate("2026-07-20"));
    });

    it("User clears a due date when editing a todo", async () => {
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            dueDate: "2026-07-20",
            userId: 1,
          },
        ],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: null,
          userId: 1,
        },
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");
      expect(document.body.textContent).toContain(formatDueDate("2026-07-20"));
      await clickIcon(wrapper, "Edit todo");

      expect(dateInput().value).toBe("2026-07-20");

      await setDateInput("");
      await clickLabel(wrapper, "Save");

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: null,
      });
      expect(document.body.textContent).not.toContain(formatDueDate("2026-07-20"));
    });
  });

  describe("US-5.4 — Spot overdue todos", () => {
    it("Incomplete todo past due date is styled as overdue", async () => {
      const yesterday = localIsoDate(-1);
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            dueDate: yesterday,
            userId: 1,
          },
        ],
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");
      const overdue = document.querySelector(".todo-overdue");

      expect(overdue).not.toBeNull();
      expect(overdue.textContent).toContain(formatDueDate(yesterday));
      expect(overdue.classList.contains("text-error")).toBe(true);
    });

    it("Completed todo past due date is not styled as overdue", async () => {
      const yesterday = localIsoDate(-1);
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: true,
            dueDate: yesterday,
            userId: 1,
          },
        ],
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");

      expect(document.body.textContent).toContain(formatDueDate(yesterday));
      expect(document.querySelector(".todo-overdue")).toBeNull();
      expect(document.querySelector(".todo-complete")?.textContent).toContain("Buy milk");
    });

    it("A due date of today is not styled as overdue", async () => {
      const today = localIsoDate(0);
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            dueDate: today,
            userId: 1,
          },
        ],
      });

      const wrapper = await mountDashboard();
      await clickIcon(wrapper, "View items for Groceries");

      expect(document.body.textContent).toContain(formatDueDate(today));
      expect(document.querySelector(".todo-overdue")).toBeNull();
    });
  });
});
