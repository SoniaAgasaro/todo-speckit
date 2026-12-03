<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const loading = ref(false);
const user = computed(() => Utils.getStore("user"));
const displayName = computed(() => {
  const current = user.value;

  if (!current) {
    return "";
  }

  return [current.fName, current.lName].filter(Boolean).join(" ");
});

async function signOut() {
  loading.value = true;

  try {
    await authServices.logoutUser();
  } catch {
    // Clear the browser session even if the API call fails.
  } finally {
    Utils.removeItem("user");
    loading.value = false;
    await router.push({ name: "login" });
  }
}
</script>

<template>
  <v-app-bar color="primary" density="comfortable" flat>
    <span class="text-body-1">{{ displayName }}</span>
    <v-spacer />
    <v-btn
      variant="text"
      color="on-primary"
      class="oc-cta"
      :loading="loading"
      @click="signOut"
    >
      Sign out
    </v-btn>
  </v-app-bar>
</template>
