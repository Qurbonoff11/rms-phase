import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { supabase } from '../../services/supabase/client';
import { authStarted, authSucceeded, authFailed, signedOut } from '../../redux/slices/authSlice';
import { fetchProfile, signOut } from './authService';

export function useAuthSession() {
  const dispatch = useDispatch();
  const [userId, setUserId] = useState(undefined); // undefined: not known yet

  useEffect(() => {
    // Only store the id here: Supabase calls inside this callback can deadlock.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (userId === undefined) return undefined;
    if (userId === null) {
      dispatch(signedOut());
      return undefined;
    }
    let active = true;
    dispatch(authStarted());
    fetchProfile(userId)
      .then((profile) => active && dispatch(authSucceeded(profile)))
      .catch((e) => {
        if (!active) return;
        dispatch(authFailed(e.message));
        signOut();
      });
    return () => { active = false; };
  }, [userId, dispatch]);
}
