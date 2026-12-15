import { query } from '@/lib/db';
import { hashPassword } from '@/lib/password.mjs';
import { EMAIL_RE, PASSWORD_MAX, PASSWORD_MIN, checkOrigin, createSession } from '@/lib/auth';
import { HANDLE_RE, dbError, fail, json, liteFor, readBody } from '@/lib/users';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// POST /api/auth/signup   body { name, handle, email, password }  -> creates the account and signs it in
export async function POST(req) {
  const blocked = checkOrigin(req); if (blocked) return blocked;
  const b = await readBody(req);
  if (!b) return fail(400, 'JSON məzmunu göndərin');

  const name = String(b.name ?? '').trim(), handle = String(b.handle ?? '').trim().toLowerCase().replace(/^@/, '');
  const email = String(b.email ?? '').trim().toLowerCase(), password = String(b.password ?? '');
  const fields = {};
  if (!name || name.length > 100) fields.name = 'Adınızı daxil edin (ən çox 100 simvol)';
  if (!HANDLE_RE.test(handle)) fields.handle = 'İstifadəçi adı: 3–30 simvol, kiçik hərflər, rəqəmlər, nöqtələr və alt xətlər';
  if (!EMAIL_RE.test(email) || email.length > 255) fields.email = 'Düzgün e-poçt ünvanı daxil edin';
  if (password.length < PASSWORD_MIN) fields.password = `Ən azı ${PASSWORD_MIN} simvol istifadə edin`;
  else if (password.length > PASSWORD_MAX) fields.password = `Ən çox ${PASSWORD_MAX} simvol istifadə edin`;
  if (Object.keys(fields).length) return fail(400, 'Qeyd olunan sahələri düzəldin', { fields });

  try {
    const hash = await hashPassword(password);
    const { rows } = await query(
      `INSERT INTO users (handle, display_name, email, password_hash) VALUES ($1, $2, $3, $4)
       RETURNING user_id, handle, display_name, email, bio, location, avatar_url, banner_url, banner_hue, favourite_team_id, is_author, created_at, updated_at`,
      [handle, name, email, hash]);
    await createSession(rows[0].user_id);
    return json(await liteFor(rows[0]), 201);
  } catch (err) {
    if (err.code === '23505') {
      const which = /email/i.test(err.constraint || '') ? 'email' : 'handle';
      return fail(409, 'Qeyd olunan sahələri düzəldin', { fields: { [which]: which === 'email' ? 'Bu e-poçt ünvanı ilə artıq hesab var. Daxil olmağa çalışın.' : 'Bu istifadəçi adı tutulub' } });
    }
    return dbError(err);
  }
}
