/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { flushPromises } from "@vue/test-utils";
import Register from "../src/views/Register.vue";
import authServices from "../src/services/authServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    loginUser: vi.fn(),
    registerUser: vi.fn(),
    logoutUser: vi.fn(),
  },
}));

async function submitRegistration(wrapper, values) {
  const inputs = wrapper.findAll("input");
  const fields = [
    values.fName ?? "Jane",
    values.lName ?? "Doe",
    values.email ?? "jdoe@example.com",
    values.username ?? "jdoe",
    values.password ?? "password123",
    values.confirmPassword ?? values.password ?? "password123",
  ];

  for (let index = 0; index < fields.length; index += 1) {
    await inputs[index].setValue(fields[index]);
  }

  await wrapper.get("form").trigger("submit.prevent");
  await flushPromises();
}

describe("Feature 1 — Register", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe("US-1.1 — Registration", () => {
    it("User submits registration with invalid email format", async () => {
      const { wrapper } = await mountWithPlugins(Register);
      await submitRegistration(wrapper, { email: "notanemail" });

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Enter a valid email address.");
    });

    it("User submits registration with missing username", async () => {
      const { wrapper } = await mountWithPlugins(Register);
      await submitRegistration(wrapper, { username: "" });

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Username is required.");
    });

    it("User submits registration with password too short", async () => {
      const { wrapper } = await mountWithPlugins(Register);
      await submitRegistration(wrapper, { password: "short", confirmPassword: "short" });

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Password must be at least 8 characters.");
    });

    it("User submits registration with mismatched passwords", async () => {
      const { wrapper } = await mountWithPlugins(Register);
      await submitRegistration(wrapper, { password: "password123", confirmPassword: "different1" });

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Passwords do not match.");
    });
  });
});
