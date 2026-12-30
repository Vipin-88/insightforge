import { createAction, createFeature, createReducer, on, props } from '@ngrx/store';
import { AuthUser } from '../auth.types';

export const sessionRestored = createAction('[Auth] Session restored', props<{ user: AuthUser }>());
export const sessionCleared = createAction('[Auth] Session cleared');

export const authFeature = createFeature({
  name: 'auth',
  reducer: createReducer(
    { user: null as AuthUser | null },
    on(sessionRestored, (_state, { user }) => ({ user })),
    on(sessionCleared, () => ({ user: null })),
  ),
});
