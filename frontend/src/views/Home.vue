<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const user = Utils.getStore("user");
const loading = ref(false);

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
  <v-container class="fill-height">
    <v-row class="fill-height" align="center" justify="center">
      <v-col cols="12" sm="8" md="6">
        <v-card class="pa-8" elevation="2">
          <h1 class="text-h5 mb-6">Welcome, {{ user?.fName }}</h1>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="loading"
            @click="signOut"
          >
            Sign out
          </v-btn>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
