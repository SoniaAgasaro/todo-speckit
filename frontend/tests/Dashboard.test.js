/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import listServices from "../src/services/listServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/listServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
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
  return document.querySelector(".v-overlay-container input, .v-dialog input, input");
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
