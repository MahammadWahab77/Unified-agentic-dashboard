import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const preDashboardUsers = sqliteTable("pre_dashboard_users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  full_name: text("full_name").notNull(),
  registered_mobile: text("registered_mobile").notNull(),
  normalized_mobile: text("normalized_mobile").notNull().unique(),
  email: text("email"),
  role: text("role").notNull(), // PRE, SM, MANAGER, ADMIN
  sf_user_id: text("sf_user_id"),
  sf_user_name: text("sf_user_name"),
  manager_user_id: text("manager_user_id"),
  sm_user_id: text("sm_user_id"),
  team_name: text("team_name"),
  current_team: text("current_team"),
  access_scope: text("access_scope").notNull(), // SELF, TEAM, MANAGER_TEAM, ALL
  is_active: integer("is_active", { mode: 'boolean' }).notNull().default(true),
  created_at: integer("created_at", { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updated_at: integer("updated_at", { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  last_login_at: integer("last_login_at", { mode: 'timestamp' }),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  user_id: integer("user_id"),
  role: text("role"),
  action: text("action").notNull(),
  record_id: text("record_id"),
  timestamp: integer("timestamp", { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  ip_address: text("ip_address"),
  device_info: text("device_info"),
  status: text("status").notNull(),
  error_message: text("error_message"),
});
