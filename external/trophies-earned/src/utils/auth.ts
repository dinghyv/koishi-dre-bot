import { getUserFriendsAccountIds } from 'psn-api';

export async function checkLoginStatus(accessToken: string): Promise<{ ok: boolean, friendCount?: number }> {
  try {
    const response = await getUserFriendsAccountIds({ accessToken }, 'me');
    return { ok: true, friendCount: response.totalItemCount };
  } catch {
    return { ok: false };
  }
}