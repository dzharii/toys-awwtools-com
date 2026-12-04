// Subscribe to the values you care about.
export function signal(initialValue) {
  let value = initialValue;
  const listeners = new Set();

  return {
    get() {
      return value;
    },
    set(next) {
      if (Object.is(value, next)) return;
      value = next;
      for (const notify of listeners) {
        /*<span class="aurora">*/notify(value)/*</span>*/;
      }
    },
    subscribe(notify) {
      listeners.add(notify);
      return () => /*<span class="underline">*/listeners.delete(notify)/*</span>*/;
    },
  };
}
