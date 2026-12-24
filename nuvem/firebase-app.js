let app = null;
export const initializeApp = (o) => (app = app || { options: o || {} });
export const getApp = () => app || initializeApp();
