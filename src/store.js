import { create } from "zustand";

/* The access token lives in memory only. After a page reload the refresh cookie
 (httpOnly, set by auth-service) is used to get a new one.*/
export const useAuth = create((set) => ({
    token:null,
    setToken: (token) => set({token}),
})) 

// Email (sub) and role are read from the JWT payload. This only reads it, the gateway verifies it.
export const claims = (token) => token ? JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) : {}