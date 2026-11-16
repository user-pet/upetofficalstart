// This module is substituted only by the isolated design-preview build.
export const auth = null;
export const firestore = null;
export const firebaseConfigured = false;
export const persistAuthLocally = () =>
  Promise.reject(
    new Error("Account actions are unavailable in the design preview."),
  );
