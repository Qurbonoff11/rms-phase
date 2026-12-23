import { createSlice } from '@reduxjs/toolkit';

const authSlice = createSlice({
  name: 'auth',
  initialState: { status: 'loading', profile: null, error: '' },
  reducers: {
    authStarted: (state) => { state.status = 'loading'; state.error = ''; },
    authSucceeded: (state, { payload }) => { state.status = 'ready'; state.profile = payload; },
    authFailed: (state, { payload }) => { state.error = payload; },
    signedOut: (state) => { state.status = 'guest'; state.profile = null; },
  },
});

export const { authStarted, authSucceeded, authFailed, signedOut } = authSlice.actions;
export default authSlice.reducer;
