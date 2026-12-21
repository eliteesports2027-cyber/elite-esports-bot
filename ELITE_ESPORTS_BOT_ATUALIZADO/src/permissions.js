function isAdmin(i) {
  if (i.memberPermissions?.has("Administrator")) return true;
  const roleId = process.env.ADMIN_ROLE_ID;
  return Boolean(roleId && i.member?.roles?.cache?.has(roleId));
}
module.exports = { isAdmin };
