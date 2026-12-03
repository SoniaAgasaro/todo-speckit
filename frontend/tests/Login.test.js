/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { flushPromises } from "@vue/test-utils";
import Login from "../src/views/Login.vue";
import authServices from "../src/services/authServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    loginUser: vi.fn(),
    registerUser: vi.fn(),
    logoutUser: vi.fn(),
  },
}));

async function submitLogin(wrapper, username, password) {
  const inputs = wrapper.findAll("input");
  await inputs[0].setValue(username);
  await inputs[1].setValue(password);
  await wrapper.get("form").trigger("submit.prevent");
  await flushPromises();
}

describe("Feature 1 — Login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with invalid password", async () => {
      authServices.loginUser.mockRejectedValue({
        response: { status: 401, data: { message: "Invalid username or password." } },
      });

      const { wrapper } = await mountWithPlugins(Login);
      await submitLogin(wrapper, "jdoe", "wrong-password");

      expect(authServices.loginUser).toHaveBeenCalledOnce();
      expect(wrapper.get(".v-alert").text()).toContain("Invalid username or password.");
      expect(wrapper.text()).toContain("Sign in");
    });

    it("User signs in with missing username", async () => {
      const { wrapper } = await mountWithPlugins(Login);
      await submitLogin(wrapper, "", "password123");

      expect(authServices.loginUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Username is required.");
    });

    it("User signs in with missing password", async () => {
      const { wrapper } = await mountWithPlugins(Login);
      await submitLogin(wrapper, "jdoe", "");

      expect(authServices.loginUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Password is required.");
    });
  });
});
