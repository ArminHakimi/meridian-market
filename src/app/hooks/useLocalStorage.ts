import { useEffect, useState } from "react";

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(initialValue);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const storedValue = window.localStorage.getItem(key);
        if (storedValue) setValue(JSON.parse(storedValue) as T);
      } catch (error) {
        console.error(`Could not read localStorage value for "${key}".`, error);
      } finally {
        setIsLoaded(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [key]);

  useEffect(() => {
    if (!isLoaded) return;

    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Could not save localStorage value for "${key}".`, error);
    }
  }, [isLoaded, key, value]);

  return [value, setValue] as const;
}
