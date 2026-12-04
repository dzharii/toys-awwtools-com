type Listener = (event: string) => void;

export function eventBus() {
  const /*<anchor id="listeners">*/listeners/*</anchor>*/ = new Set<Listener>();

  const subscribe = (listener: Listener) => {
    listeners.add(/*<note ref="subscription-note">*/listener/*</note>*/);
    return () => listeners.delete(listener);
  };

  const /*<anchor id="dispatch">*/emit/*</anchor>*/ = (event: string) => {
    for (const listener of listeners) {
      listener(event);
    }
  };

  return { subscribe, emit };
}
