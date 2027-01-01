let hasClaimed = false;

export function claimSigninCallback(): boolean {
  if (hasClaimed) return false;

  hasClaimed = true;
  return true;
}
