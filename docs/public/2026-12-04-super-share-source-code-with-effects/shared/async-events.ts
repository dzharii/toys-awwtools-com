type Listener = (event: string) => void;

export function eventBus() {
  const listeners = new Set<Listener>();

  const subscribe = (listener: Listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const emit = (event: string) => {
    for (const listener of listeners) {
      listener(event);
    }
  };

  return { subscribe, emit };
}
