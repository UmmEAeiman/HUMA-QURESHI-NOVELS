"use client";

import React, { createContext, useContext } from "react";

interface UserIdContextType {
  userId: string | null;
  isLoading: boolean;
}

const UserIdContext = createContext<UserIdContextType | undefined>(undefined);

// Login/premium are disabled on the public website. Keep the context API for
// existing components, but do not call NextAuth: there is no session to load
// and the disabled auth endpoint must not be requested on public pages.
export function UserIdProvider({ children }: { children: React.ReactNode }) {
  return (
    <UserIdContext.Provider value={{ userId: null, isLoading: false }}>
      {children}
    </UserIdContext.Provider>
  );
}

export function useUserId() {
  const context = useContext(UserIdContext);
  if (context === undefined) {
    throw new Error("useUserId must be used within a UserIdProvider");
  }
  return context;
}
