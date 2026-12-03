<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();
const form = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");

const requiredName = (label) => [(value) => !!value?.trim() || `${label} is required.`];
const usernameRules = [(value) => !!value?.trim() || "Username is required."];
const passwordRules = [
  (value) => !!value || "Password is required.",
  (value) => (value && value.length >= 8) || "Password must be at least 8 characters.",
];
const confirmRules = [
  (value) => !!value || "Passwords do not match.",
  (value) => value === password.value || "Passwords do not match.",
];

async function submit() {
  errorMessage.value = "";
  const { valid } = await form.value.validate();

  if (!valid) {
    return;
  }

  loading.value = true;

  try {
    const response = await authServices.registerUser({
      fName: fName.value.trim(),
      lName: lName.value.trim(),
      email: email.value.trim(),
      username: username.value.trim(),
      password: password.value,
    });
    Utils.setStore("user", response.data);
    await router.push({ name: "home" });
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Unable to create an account.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <v-container class="fill-height">
    <v-row class="fill-height" align="center" justify="center">
      <v-col cols="12" sm="8" md="6" lg="4">
        <v-card class="pa-8" elevation="2">
          <h1 class="text-h5 mb-6">Create account</h1>
          <v-alert v-if="errorMessage" type="error" class="mb-4">{{ errorMessage }}</v-alert>
          <v-form ref="form" @submit.prevent="submit">
            <v-text-field
              v-model="fName"
              label="First name"
              :rules="requiredName('First name')"
              density="comfortable"
              rounded="lg"
            />
            <v-text-field
              v-model="lName"
              label="Last name"
              :rules="requiredName('Last name')"
              density="comfortable"
              rounded="lg"
            />
            <v-text-field
              v-model="email"
              label="Email"
              :rules="emailRules"
              density="comfortable"
              rounded="lg"
            />
            <v-text-field
              v-model="username"
              label="Username"
              :rules="usernameRules"
              density="comfortable"
              rounded="lg"
            />
            <v-text-field
              v-model="password"
              label="Password"
              type="password"
              :rules="passwordRules"
              density="comfortable"
              rounded="lg"
            />
            <v-text-field
              v-model="confirmPassword"
              label="Confirm password"
              type="password"
              :rules="confirmRules"
              density="comfortable"
              rounded="lg"
              class="mb-4"
            />
            <v-btn
              type="submit"
              color="primary"
              variant="elevated"
              class="oc-cta"
              :loading="loading"
              block
            >
              Create account
            </v-btn>
          </v-form>
          <div class="text-center mt-4">
            <router-link :to="{ name: 'login' }">Sign in</router-link>
          </div>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
