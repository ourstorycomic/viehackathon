import assert from "node:assert/strict";

class MemoryStorage {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}
const target = new EventTarget();
const originalWindow = globalThis.window;
const originalChannel = globalThis.BroadcastChannel;
const originalWebSocket = globalThis.WebSocket;
Object.assign(globalThis, {
  WebSocket: class {
    constructor() {
      throw new Error(
        "Auth notification test must never open a network connection",
      );
    }
  },
  window: Object.assign(target, {
    localStorage: new MemoryStorage(),
    sessionStorage: new MemoryStorage(),
  }),
  BroadcastChannel: class {
    postMessage() {}
    close() {}
    addEventListener() {}
    removeEventListener() {}
  },
});
process.env.NEXT_PUBLIC_SUPABASE_URL ||= "https://placeholder.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||= "test-only-public-placeholder";
async function run() {
  try {
    const { syncUser, setSession, logout, getCurrentUser, onDataChange } =
      await import("../src/lib/storage");
    const observed: (string | null)[] = [];
    const off = onDataChange(() => observed.push(getCurrentUser()?.id ?? null));
    const user = (id: string) => ({
      id,
      name: id,
      email: `${id}@example.invalid`,
      password: "",
      role: "student" as const,
      createdAt: 1,
    });
    syncUser(user("fixture-a"));
    setSession("fixture-a");
    syncUser(user("fixture-b"));
    setSession("fixture-b");
    logout();
    window.localStorage.setItem("simlab_session", JSON.stringify("fixture-a"));
    target.dispatchEvent(Object.assign(new Event("storage"), { key: "simlab_session" }));
    window.localStorage.removeItem("simlab_session");
    target.dispatchEvent(Object.assign(new Event("storage"), { key: "simlab_session" }));
    off();
    assert.deepEqual(
      observed,
      ["fixture-a", "fixture-b", null, "fixture-a", null],
      "same-tab and cross-tab login, account switch and logout must update identity immediately",
    );
    console.log(
      "PASS auth events: onboarding, navigation and daily questions observe same-tab and cross-tab account changes",
    );
  } finally {
    Object.assign(globalThis, {
      window: originalWindow,
      BroadcastChannel: originalChannel,
      WebSocket: originalWebSocket,
    });
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
