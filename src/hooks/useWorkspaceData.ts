"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getCurrentUser,
  initStore,
  onDataChange,
  type Role,
  type User,
} from "@/lib/storage";

export function useWorkspaceData(role: Role) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    setUser(getCurrentUser());
    setRevision((value) => value + 1);
  }, []);
  useEffect(() => {
    let active = true;
    const update = () => {
      if (active) refresh();
    };
    const unsubscribe = onDataChange(update);
    update();
    initStore().finally(() => {
      if (!active) return;
      const current = getCurrentUser();
      if (!current) router.replace(`/login?role=${role}`);
      else if (current.role !== role)
        router.replace(`/dashboard/${current.role}`);
      update();
      setLoading(false);
    });
    const focus = () => {
      void initStore(true).then(update);
    };
    window.addEventListener("focus", focus);
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener("focus", focus);
    };
  }, [refresh, role, router]);
  return { user, revision, loading, refresh };
}
