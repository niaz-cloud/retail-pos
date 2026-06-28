export const sanitizeUser = (user) => {
  if (!user) return user;

  const { passwordHash, resetToken, resetTokenExp, ...safeUser } = user;
  return safeUser;
};

export const sanitizeUsers = (users) => users.map((user) => sanitizeUser(user));
