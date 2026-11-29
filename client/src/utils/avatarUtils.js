/**
 * @module utils/avatarUtils
 * @description Safe avatar URL normalization enforcing strict HTTPS/HTTP/Blob/Data-Image allowlists
 * with zero local `/uploads` filesystem assumptions (Protocols 43, 77).
 */

/**
 * Resolves a validated, safe avatar URL for `<Avatar src>` rendering.
 * Strips unsafe URI schemes (`javascript:`, `vbscript:`) and legacy relative upload paths.
 *
 * @function getAvatarUrl
 * @param {string|null|undefined} avatar - Raw avatar URL or image data URI persisted on User.
 * @returns {string|null} Safe avatar source string, or null when missing/unsafe.
 */
export const getAvatarUrl = (avatar) => {
  if (!avatar || typeof avatar !== 'string') {
    return null;
  }

  const trimmed = avatar.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'https:' || protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
};

/**
 * Derives 1-2 uppercase avatar fallback initials cleanly from user metadata or email.
 *
 * @function getInitials
 * @param {{ firstName?: string, lastName?: string, email?: string } | null | undefined} user - Authenticated user profile.
 * @returns {string} Uppercase fallback initials (`'OP'` when empty).
 */
export const getInitials = (user) => {
  const first = user?.firstName?.[0] || '';
  const last = user?.lastName?.[0] || '';
  const initials = `${first}${last}`.toUpperCase();
  if (initials) return initials;
  return (user?.email?.[0] || 'O').toUpperCase();
};

export default { getAvatarUrl, getInitials };
