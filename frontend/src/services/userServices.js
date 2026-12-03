import apiClient from "./services.js";

export default {
  getUser(userId) {
    return apiClient.get(`users/${userId}`);
  },

  updateUser(userId, profile) {
    const body = {
      fName: profile.fName,
      lName: profile.lName,
      email: profile.email,
      username: profile.username,
    };

    if (profile.password) {
      body.password = profile.password;
    }

    return apiClient.put(`users/${userId}`, body);
  },
};
