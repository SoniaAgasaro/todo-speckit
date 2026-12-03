/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import { flushPromises } from "@vue/test-utils";
import MenuBar from "../src/components/MenuBar.vue";
import authServices from "../src/services/authServices.js";
import userServices from "../src/services/userServices.js";
import Utils from "../src/config/utils.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    logoutUser: vi.fn(),
    loginUser: vi.fn(),
    registerUser: vi.fn(),
  },
}));

vi.mock("../src/services/userServices.js", () => ({
  default: {
    getUser: vi.fn(),
    updateUser: vi.fn(),
  },
}));

const signedInUser = {
  userId: 1,
  fName: "Jane",
  lName: "Doe",
  email: "jdoe@example.com",
  username: "jdoe",
  role: "worker",
  token: "session-token",
};

function fields() {
  return [...document.querySelectorAll('input:not([type="checkbox"]):not([type="hidden"])')];
}

async function setField(index, value) {
  const input = fields()[index];

  if (!input) {
    throw new Error(`Field ${index} not found`);
  }

  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
}

async function clickLabel(label) {
  const button = [...document.querySelectorAll("button")].find(
    (item) => item.textContent.trim() === label,
  );
  const match = button || [...document.querySelectorAll(".v-list-item")].find(
    (item) => item.textContent.trim() === label,
  );

  if (!match) {
    throw new Error(`Control not found: ${label}`);
  }

  match.click();
  await flushPromises();
}

async function openProfile(wrapper) {
  await wrapper.get('[aria-label="Profile"]').trigger("click");
  await flushPromises();
}

async function mountMenu() {
  Utils.setStore("user", signedInUser);
  userServices.getUser.mockResolvedValue({
    data: {
      id: 1,
      fName: "Jane",
      lName: "Doe",
      email: "jdoe@example.com",
      username: "jdoe",
      role: "worker",
    },
  });
  const { wrapper, router } = await mountWithPlugins({
    components: { MenuBar },
    template: "<v-app><MenuBar /></v-app>",
  });
  await flushPromises();
  return { wrapper, router };
}

describe("Feature 4 — User Profile Management", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    localStorage.clear();
    vi.clearAllMocks();
    authServices.logoutUser.mockResolvedValue({ data: { message: "Signed out." } });
  });

  describe("US-4.1 — View profile from the menu bar", () => {
    it("User opens the profile dropdown from the menu bar", async () => {
      const { wrapper } = await mountMenu();
      await openProfile(wrapper);

      expect(document.body.textContent).toContain("Jane Doe");
      expect(document.body.textContent).toContain("jdoe");
      expect(document.body.textContent).toContain("jdoe@example.com");
      expect(document.body.textContent).toContain("Edit Profile");
      expect(document.body.textContent).toContain("Log out");
    });
  });

  describe("US-4.2 — Edit profile", () => {
    it("User opens the edit profile dialog", async () => {
      const { wrapper } = await mountMenu();
      await openProfile(wrapper);
      await clickLabel("Edit Profile");

      expect(document.body.textContent).toContain("Edit Profile");
      expect(fields()[0].value).toBe("Jane");
      expect(fields()[1].value).toBe("Doe");
      expect(fields()[2].value).toBe("jdoe@example.com");
      expect(fields()[3].value).toBe("jdoe");
      expect(fields()[4].value).toBe("");
      expect(fields()[5].value).toBe("");
    });

    it("User cancels the edit profile dialog", async () => {
      const { wrapper } = await mountMenu();
      await openProfile(wrapper);
      await clickLabel("Edit Profile");
      await setField(0, "Changed");
      await clickLabel("Cancel");

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(Utils.getStore("user").fName).toBe("Jane");
      expect(document.querySelector(".v-overlay--active")).toBeNull();
    });

    it("User saves profile changes", async () => {
      userServices.updateUser.mockResolvedValue({
        data: {
          id: 1,
          fName: "Janet",
          lName: "Doe",
          email: "janet@example.com",
          username: "janet",
          role: "worker",
        },
      });

      const { wrapper } = await mountMenu();
      await openProfile(wrapper);
      await clickLabel("Edit Profile");
      await setField(0, "Janet");
      await setField(2, "janet@example.com");
      await setField(3, "janet");
      await clickLabel("Save");

      expect(userServices.updateUser).toHaveBeenCalledWith(1, {
        fName: "Janet",
        lName: "Doe",
        email: "janet@example.com",
        username: "janet",
      });
      expect(Utils.getStore("user")).toMatchObject({
        userId: 1,
        fName: "Janet",
        lName: "Doe",
        email: "janet@example.com",
        username: "janet",
        token: "session-token",
      });
      expect(Utils.getStore("user").password).toBeUndefined();
      expect(document.querySelector(".v-overlay--active")).toBeNull();

      await openProfile(wrapper);
      expect(document.body.textContent).toContain("Janet Doe");
      expect(document.body.textContent).toContain("janet");
      expect(document.body.textContent).toContain("janet@example.com");
    });

    it("User saves profile with invalid email format", async () => {
      const { wrapper } = await mountMenu();
      await openProfile(wrapper);
      await clickLabel("Edit Profile");
      await setField(2, "notanemail");
      await clickLabel("Save");

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain("Enter a valid email address.");
    });

    it("User saves profile with mismatched passwords", async () => {
      const { wrapper } = await mountMenu();
      await openProfile(wrapper);
      await clickLabel("Edit Profile");
      await setField(4, "newpassword123");
      await setField(5, "different123");
      await clickLabel("Save");

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain("Passwords do not match.");
    });

    it("User saves profile with a password that is too short", async () => {
      const { wrapper } = await mountMenu();
      await openProfile(wrapper);
      await clickLabel("Edit Profile");
      await setField(4, "short");
      await setField(5, "short");
      await clickLabel("Save");

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain("Password must be at least 8 characters.");
    });

    it("Profile update API returns an error", async () => {
      userServices.updateUser.mockRejectedValue({
        response: { status: 400, data: { message: "Username is already taken." } },
      });

      const { wrapper } = await mountMenu();
      await openProfile(wrapper);
      await clickLabel("Edit Profile");
      await clickLabel("Save");

      expect(document.body.textContent).toContain("Username is already taken.");
      expect(document.body.textContent).toContain("Edit Profile");
      expect(document.querySelector(".v-overlay--active")).not.toBeNull();
    });
  });

  describe("US-4.3 — Log out from profile", () => {
    it("User logs out from the profile dropdown", async () => {
      const { wrapper, router } = await mountMenu();
      const push = vi.spyOn(router, "push");
      await openProfile(wrapper);
      await clickLabel("Log out");
      await router.isReady();

      expect(authServices.logoutUser).toHaveBeenCalledOnce();
      expect(Utils.getStore("user")).toBeNull();
      expect(push).toHaveBeenCalledWith({ name: "login" });
      await Promise.all(push.mock.results.map((result) => result.value));
      await router.isReady();
      expect(router.currentRoute.value.name).toBe("login");
    });
  });

  describe("US-4.4 — Single logout entry point", () => {
    it("Menu bar does not show Sign out", async () => {
      const { wrapper } = await mountMenu();

      expect(wrapper.text()).not.toContain("Sign out");
      expect(document.body.textContent).not.toContain("Sign out");
    });
  });
});