import { useCallback, useEffect, useRef, useState } from 'react';

function useStateCallback<T>(
  initialState: T,
): [T, (state: T, cb?: (nextState: T) => void) => void] {
  const [state, setState] = useState<T>(initialState);
  const cbRef = useRef<((nextState: T) => void) | null>(null);

  const setStateCallback = useCallback((nextState: T, cb?: (state: T) => void) => {
    cbRef.current = cb ?? null;
    setState(nextState);
  }, []);

  useEffect(() => {
    if (cbRef.current) {
      cbRef.current(state);
      cbRef.current = null;
    }
  }, [state]);

  return [state, setStateCallback];
}

export default useStateCallback;
