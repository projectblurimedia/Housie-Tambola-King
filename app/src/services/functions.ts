import { supabase } from '@/lib/supabase';
import { AppError } from './errors';

/** Calls an Edge Function and turns its { error: { code } } answer into an AppError with that code. */
export async function callFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) return data as T;
  const ctx = (error as { context?: Response }).context;
  let code = 'UNKNOWN_ERROR';
  try {
    const j = ctx ? await ctx.json() : null;
    if (j?.error?.code) code = j.error.code;
    else if (j?.code === 'UNAUTHORIZED_NO_AUTH_HEADER') code = 'NOT_AUTHENTICATED';
  } catch {
    if (/network|fetch/i.test(String(error.message))) code = 'NETWORK_ERROR';
  }
  throw new AppError(code);
}
