-- Production shape of the tenancy rule that src/store.ts imitates in memory.
-- The application role cannot bypass RLS; the tenant is set per transaction
-- from the verified token: SET LOCAL app.tenant_id = '<from token>'.

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON bookings
  USING (tenant_id = current_setting('app.tenant_id')::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id')::uuid);

-- app_user is NOT the table owner and has no BYPASSRLS.
GRANT SELECT, INSERT, UPDATE ON bookings TO app_user;
