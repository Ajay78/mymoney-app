-- Enforce exactly one owner workspace membership per verified principal.
-- INSERT OR IGNORE in the provisioning batch makes concurrent first visits safe.
CREATE UNIQUE INDEX workspace_one_owner_membership_per_principal
  ON workspace_memberships(principal_id)
  WHERE role = 'owner';
