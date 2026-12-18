import { createSlice } from "@reduxjs/toolkit";

function loadStoredAuth() {
  try {
    const rawUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    return {
      user: rawUser ? JSON.parse(rawUser) : null,
      token: token || null
    };
  } catch {
    return { user: null, token: null };
  }
}

const userSlice = createSlice({
  name: "user",
  initialState: loadStoredAuth(),
  reducers: {
    setCredentials: (state, action) => {
      const { user, token } = action.payload || {};
      state.user = user || null;
      state.token = token || null;
      if (user) localStorage.setItem("user", JSON.stringify(user));
      else localStorage.removeItem("user");
      if (token) localStorage.setItem("token", token);
      else localStorage.removeItem("token");
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      localStorage.removeItem("user");
      localStorage.removeItem("token");
    }
  }
});

export const { setCredentials, logout } = userSlice.actions;
export default userSlice.reducer;
