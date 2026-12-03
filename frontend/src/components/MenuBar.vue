<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import userServices from "../services/userServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();
const menu = ref(false);
const editDialog = ref(false);
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref("");
const user = ref(Utils.getStore("user"));
const form = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");

const fullName = computed(() => {
  const current = user.value;

  if (!current) {
    return "";
  }

  return [current.fName, current.lName].filter(Boolean).join(" ");
});

const nameRules = (label) => [(value) => !!value?.trim() || `${label} is required.`];
const usernameRules = [(value) => !!value?.trim() || "Username is required."];
const passwordRules = [
  (value) => {
    if (!value && !confirmPassword.value) {
      return true;
    }

    return (value && value.length >= 8) || "Password must be at least 8 characters.";
  },
];
const confirmRules = [
  (value) => {
    if (!password.value && !value) {
      return true;
    }

    return value === password.value || "Passwords do not match.";
  },
];

function refreshUser() {
  user.value = Utils.getStore("user");
}

async function signOut() {
  loading.value = true;

  try {
    await authServices.logoutUser();
  } catch {
    // Clear the browser session even if the API call fails.
  } finally {
    Utils.removeItem("user");
    user.value = null;
    loading.value = false;
    menu.value = false;
    await router.push({ name: "login" });
  }
}

function applyProfile(profile) {
  fName.value = profile?.fName || "";
  lName.value = profile?.lName || "";
  email.value = profile?.email || "";
  username.value = profile?.username || "";
}

async function openEdit() {
  errorMessage.value = "";
  password.value = "";
  confirmPassword.value = "";
  applyProfile(user.value);
  menu.value = false;
  editDialog.value = true;

  if (!user.value?.userId) {
    return;
  }

  try {
    const response = await userServices.getUser(user.value.userId);
    applyProfile(response.data);
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not load the profile.";
  }
}

function cancelEdit() {
  editDialog.value = false;
  errorMessage.value = "";
  password.value = "";
  confirmPassword.value = "";
}

async function saveProfile() {
  errorMessage.value = "";
  const result = await form.value?.validate();

  if (!result?.valid || !user.value?.userId) {
    return;
  }

  saving.value = true;

  try {
    const payload = {
      fName: fName.value.trim(),
      lName: lName.value.trim(),
      email: email.value.trim(),
      username: username.value.trim(),
    };

    if (password.value) {
      payload.password = password.value;
    }

    const response = await userServices.updateUser(user.value.userId, payload);
    const profile = response.data;
    const current = Utils.getStore("user") || {};

    Utils.setStore("user", {
      ...current,
      userId: profile.id,
      fName: profile.fName,
      lName: profile.lName,
      email: profile.email,
      username: profile.username,
      role: profile.role,
    });
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    editDialog.value = false;
    password.value = "";
    confirmPassword.value = "";
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not update the profile.";
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  window.addEventListener("user-logged-in", refreshUser);
});

onUnmounted(() => {
  window.removeEventListener("user-logged-in", refreshUser);
});
</script>

<template>
  <v-app-bar color="primary" density="comfortable" flat>
    <v-spacer />
    <v-menu v-model="menu" location="bottom end">
      <template #activator="{ props }">
        <v-btn
          v-bind="props"
          icon
          variant="text"
          color="on-primary"
          aria-label="Profile"
        >
          <v-icon icon="mdi-account-circle" />
        </v-btn>
      </template>
      <v-list rounded="lg">
        <v-list-item>
          <v-list-item-title>{{ fullName }}</v-list-item-title>
          <v-list-item-subtitle>
            <div>{{ user?.username }}</div>
            <div>{{ user?.email }}</div>
          </v-list-item-subtitle>
        </v-list-item>
        <v-list-item>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            @click="openEdit"
          >
            Edit Profile
          </v-btn>
        </v-list-item>
        <v-list-item title="Log out" :disabled="loading" @click="signOut" />
      </v-list>
    </v-menu>
  </v-app-bar>

  <v-dialog v-model="editDialog" max-width="480">
    <v-card rounded="lg">
      <v-card-title>Edit Profile</v-card-title>
      <v-card-text>
        <v-alert v-if="errorMessage" type="error" class="mb-4">{{ errorMessage }}</v-alert>
        <v-form ref="form" @submit.prevent="saveProfile">
          <v-text-field v-model="fName" label="First name" :rules="nameRules('First name')" />
          <v-text-field v-model="lName" label="Last name" :rules="nameRules('Last name')" />
          <v-text-field v-model="email" label="Email" :rules="emailRules" />
          <v-text-field v-model="username" label="Username" :rules="usernameRules" />
          <v-text-field
            v-model="password"
            label="New password"
            type="password"
            :rules="passwordRules"
          />
          <v-text-field
            v-model="confirmPassword"
            label="Confirm password"
            type="password"
            :rules="confirmRules"
          />
        </v-form>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn color="secondary" variant="text" @click="cancelEdit">Cancel</v-btn>
        <v-btn
          color="primary"
          variant="elevated"
          class="oc-cta"
          :loading="saving"
          @click="saveProfile"
        >
          Save
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
