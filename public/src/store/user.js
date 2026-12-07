import { createSlice } from "@reduxjs/toolkit";

const savedLocation =
  typeof window !== "undefined" ? localStorage.getItem("location") || "" : "";

const userInitialState = {
  user: { name: "User", email: "", profileImg: "" },
  location: savedLocation,
};

const userSclice = createSlice({
  name: "userSlice",
  initialState: userInitialState,
  reducers: {
    setLocation(state, action) {
      state.location = action.payload.location;
    },
    setUserData(state, action) {
      state.user = action.payload.userData;
    },
  },
});

export const userAction = userSclice.actions;

export default userSclice.reducer;
