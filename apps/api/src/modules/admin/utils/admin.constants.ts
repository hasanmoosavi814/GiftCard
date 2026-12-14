export const DIRECTORY_USER_SELECT = {
  id: true,
  email: true,
  role: true,
  status: true,
  createdAt: true,
  wallet: { select: { id: true, balance: true, currency: true } },
} as const;
