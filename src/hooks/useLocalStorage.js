import { useEffect, useState } from 'react';

/**
 * React state hook backed by window.localStorage.
 * Reads the initial value safely inside try/catch and falls back to initialValue.
 */
export function useLocalStorage(key, initialValue) {
  const resolveInitial = () =>
    typeof initialValue === 'function' ? initialValue() : initialValue;

  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item !== null ? JSON.parse(item) : resolveInitial();
    } catch (error) {
      console.warn(`Failed to read localStorage key "${key}":`, error);
      return resolveInitial();
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch (error) {
      console.warn(`Failed to write localStorage key "${key}":`, error);
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
}
