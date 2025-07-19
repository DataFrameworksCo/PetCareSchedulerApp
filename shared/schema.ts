import { pgTable, text, serial, integer, timestamp, boolean, varchar, jsonb, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Organizations table for multi-tenant support
export const organizations = pgTable("organizations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  subdomain: text("subdomain").notNull().unique(), // Subdomain identifier (e.g., 'purrfectleapampered')
  industry: text("industry").notNull().default('grooming'), // 'grooming', 'veterinary', 'boarding', 'daycare'
  adminUsername: text("admin_username").notNull(),
  adminPassword: text("admin_password").notNull(), // hashed password
  description: text("description"),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  website: text("website"),
  settings: jsonb("settings"),
  // Subscription and management fields
  subscriptionStatus: text("subscription_status").default("trial"), // 'trial', 'active', 'canceled', 'suspended'
  subscriptionPlan: text("subscription_plan").default("basic"), // 'basic', 'professional', 'enterprise'
  subscriptionEndDate: timestamp("subscription_end_date"),
  maxUsers: integer("max_users").default(5),
  maxClients: integer("max_clients").default(100),
  monthlyRevenue: integer("monthly_revenue").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone").notNull(),
  address: text("address"),
  notes: text("notes"),
  alternateContactName: text("alternate_contact_name"),
  alternateContactPhone: text("alternate_contact_phone"),
  
  // Communication preferences
  reminderPreference: text("reminder_preference").default("both"), // 'sms', 'email', 'both', 'none'
  reminderTiming: integer("reminder_timing").default(24), // Hours before appointment
  
  // Loyalty program
  totalVisits: integer("total_visits").default(0),
  loyaltyPoints: integer("loyalty_points").default(0),
  vipStatus: boolean("vip_status").default(false),
  firstVisit: timestamp("first_visit"),
  lastVisit: timestamp("last_visit"),
});

export const pets = pgTable("pets", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  clientId: integer("client_id").notNull(),
  name: text("name").notNull(),
  breed: text("breed").notNull(),
  gender: text("gender"), // 'male', 'female', 'male_neutered', 'female_spayed'
  color: text("color"), // 'black', 'brown', 'white', 'gray', 'golden', 'mixed', etc.
  age: integer("age"),
  ageUnit: text("age_unit").default("years"), // "years" or "months"
  birthDate: timestamp("birth_date"), // Optional birthday for automatic age calculation
  weight: text("weight"),
  specialNotes: text("special_notes"),
  tags: jsonb("tags"), // Array of tag IDs
  deceased: boolean("deceased").default(false),
  deceasedDate: timestamp("deceased_date"),
  
  // New features
  photos: jsonb("photos"), // Array of photo URLs/paths
  lastGroomingDate: timestamp("last_grooming_date"),
  groomingFrequency: integer("grooming_frequency"), // Recommended days between grooming
  quickAlerts: jsonb("quick_alerts"), // Array of staff alerts: [{text: "Aggressive", color: "red", priority: "high"}]
  loyaltyVisits: integer("loyalty_visits").default(0), // Track visits for loyalty program
  preferredGroomer: integer("preferred_groomer").references(() => users.id),
});

export const appointments = pgTable("appointments", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  clientId: integer("client_id"), // Made optional for walk-ins
  petId: integer("pet_id"), // Made optional for walk-ins
  locationId: integer("location_id").notNull().references(() => locations.id),
  type: text("type").notNull(), // 'grooming', 'boarding', 'veterinary', 'checkup', 'surgery', 'vaccination', 'daycare'
  date: text("date").notNull(), // ISO date string
  time: text("time").notNull(),
  duration: text("duration").notNull(),
  status: text("status").notNull().default("scheduled"), // 'scheduled', 'checked-in', 'in-progress', 'completed', 'cancelled', 'no-show', 'late'
  notes: text("notes"),
  price: text("price"),
  paymentMethod: text("payment_method"), // 'cash', 'card', 'check', 'other'
  paymentStatus: text("payment_status").default("pending"), // 'pending', 'paid', 'partial', 'refunded'
  checkedInAt: timestamp("checked_in_at"),
  checkedOutAt: timestamp("checked_out_at"),
  serviceNotes: text("service_notes"), // Notes about the actual service performed
  totalAmount: text("total_amount"), // Final amount charged
  healthNotes: text("health_notes"), // Health conditions, medications, behavioral notes
  emergencyContact: text("emergency_contact"), // Emergency contact name and phone
  
  // Enhanced payment breakdown
  serviceFee: text("service_fee").default("0.00"), // Base service fee
  taxAmount: text("tax_amount").default("0.00"), // Tax amount
  tipAmount: text("tip_amount").default("0.00"), // Tip amount
  
  // Late appointment tracking
  isLate: boolean("is_late").default(false),
  lateAcknowledgedAt: timestamp("late_acknowledged_at"),
  lateAcknowledgedBy: integer("late_acknowledged_by").references(() => users.id),
  
  // Walk-in appointment fields
  isWalkIn: boolean("is_walk_in").default(false),
  walkInClientName: text("walk_in_client_name"), // Temporary client name for walk-ins
  walkInPetName: text("walk_in_pet_name"), // Temporary pet name for walk-ins
  walkInPetBreed: text("walk_in_pet_breed"), // Temporary pet breed for walk-ins
  walkInPetGender: text("walk_in_pet_gender"), // Pet gender: 'male', 'female', 'male_neutered', 'female_spayed'
  walkInContactNumber: text("walk_in_contact_number"), // Temporary contact number for walk-ins
  
  // Color coding for appointment visualization
  color: text("color").default("#3b82f6"), // Default blue color, hex format
  
  // Multi-service booking support
  isMultiService: boolean("is_multi_service").default(false),
  parentAppointmentId: integer("parent_appointment_id").references(() => appointments.id),
  serviceBundle: jsonb("service_bundle"), // Array of services: [{type: 'grooming', date: '2024-01-01', time: '10:00', duration: '60'}, {type: 'boarding', startDate: '2024-01-01', endDate: '2024-01-03'}]
  
  // Date range support for boarding
  endDate: text("end_date"), // For boarding services that span multiple days
  boardingDays: integer("boarding_days"), // Number of days for boarding
  
  // Grooming services for boarding appointments
  groomingServices: jsonb("grooming_services"), // Array of grooming services: ["full-grooming", "nail-trim", "teeth-cleaning"]
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User management tables
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  username: varchar("username", { length: 50 }).notNull(),
  password: text("password").notNull(), // hashed password
  email: varchar("email", { length: 255 }),
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  isActive: boolean("is_active").default(true),
  themePreference: text("theme_preference").default("light"), // User's preferred theme
  // 2FA fields
  twoFactorSecret: text("two_factor_secret"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  twoFactorBackupCodes: jsonb("two_factor_backup_codes"), // Array of backup codes
  twoFactorMethod: text("two_factor_method"), // 'email', 'phone', 'authenticator'
  phoneNumber: varchar("phone_number", { length: 20 }), // Phone number for SMS 2FA
  twoFactorVerificationCode: varchar("two_factor_verification_code", { length: 10 }), // Temporary verification code
  twoFactorCodeExpires: timestamp("two_factor_code_expires"), // When the verification code expires
  requirePasswordChange: boolean("require_password_change").default(false), // User must change password on next login
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  name: varchar("name", { length: 50 }).notNull(),
  description: text("description"),
  permissions: jsonb("permissions").notNull(), // JSON object with permission flags
  createdAt: timestamp("created_at").defaultNow(),
});

export const userRoles = pgTable("user_roles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  roleId: integer("role_id").notNull(),
  assignedAt: timestamp("assigned_at").defaultNow(),
});

// Sessions table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Support tickets system
export const tickets = pgTable("tickets", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id),
  userId: integer("user_id").references(() => users.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  priority: text("priority").notNull().default("medium"), // 'low', 'medium', 'high', 'urgent'
  status: text("status").notNull().default("open"), // 'open', 'in_progress', 'resolved', 'closed'
  category: text("category").notNull().default("general"), // 'general', 'bug', 'feature', 'billing', 'technical'
  submittedBy: text("submitted_by").notNull(), // Username of submitter
  assignedTo: text("assigned_to"), // Super admin username
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Ticket responses/conversation thread
export const ticketResponses = pgTable("ticket_responses", {
  id: serial("id").primaryKey(),
  ticketId: integer("ticket_id").notNull().references(() => tickets.id),
  message: text("message").notNull(),
  isFromSupport: boolean("is_from_support").notNull().default(false), // true if from super admin
  authorName: text("author_name").notNull(),
  authorEmail: text("author_email"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Notifications system
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id),
  userId: integer("user_id").references(() => users.id),
  type: text("type").notNull(), // 'ticket_reply', 'system_update', 'newsletter', 'subscription'
  title: text("title").notNull(),
  message: text("message").notNull(),
  read: boolean("read").notNull().default(false),
  relatedTicketId: integer("related_ticket_id").references(() => tickets.id),
  createdAt: timestamp("created_at").defaultNow(),
});



export const userQuickActions = pgTable("user_quick_actions", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  color: text("color").notNull().default("#3b82f6"),
  action: text("action").notNull(), // 'add_client', 'schedule_appointment', 'boarding_checkout', 'custom'
  actionData: jsonb("action_data"), // Custom data for the action
  order: integer("order").notNull().default(0),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Reports table for custom reports
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  reportType: varchar("report_type", { length: 50 }).notNull(), // 'appointments', 'clients', 'revenue', 'custom', 'end_of_day', 'end_of_week'
  filters: jsonb("filters"), // JSON object with filter criteria
  columns: jsonb("columns"), // JSON array of column names to include
  createdBy: integer("created_by").notNull(),
  isPublic: boolean("is_public").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// End of Day/Week reports table
export const periodicReports = pgTable("periodic_reports", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  reportType: varchar("report_type", { length: 20 }).notNull(), // 'end_of_day', 'end_of_week'
  reportDate: varchar("report_date", { length: 10 }).notNull(), // Date in YYYY-MM-DD format
  weekStartDate: varchar("week_start_date", { length: 10 }), // Only for weekly reports
  weekEndDate: varchar("week_end_date", { length: 10 }), // Only for weekly reports
  
  // Automatically calculated metrics
  totalAppointments: integer("total_appointments").default(0),
  completedAppointments: integer("completed_appointments").default(0),
  cancelledAppointments: integer("cancelled_appointments").default(0),
  noShowAppointments: integer("no_show_appointments").default(0),
  totalRevenue: varchar("total_revenue", { length: 20 }).default("0.00"), // Store as string for precision
  groomingRevenue: varchar("grooming_revenue", { length: 20 }).default("0.00"),
  boardingRevenue: varchar("boarding_revenue", { length: 20 }).default("0.00"),
  newClients: integer("new_clients").default(0),
  
  // Manual entry fields
  expenses: varchar("expenses", { length: 20 }).default("0.00"),
  notes: text("notes"),
  staffNotes: text("staff_notes"),
  inventoryNotes: text("inventory_notes"),
  maintenanceIssues: text("maintenance_issues"),
  
  // Status and metadata
  isAutoGenerated: boolean("is_auto_generated").default(true),
  isFinalized: boolean("is_finalized").default(false),
  createdBy: integer("created_by").references(() => users.id),
  finalizedBy: integer("finalized_by").references(() => users.id),
  finalizedAt: timestamp("finalized_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Custom breeds system
export const customBreeds = pgTable("custom_breeds", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  name: varchar("name", { length: 100 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Service Templates for quick appointment booking
export const serviceTemplates = pgTable("service_templates", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  name: text("name").notNull(), // "Full Grooming - Large Dog"
  type: text("type").notNull(), // 'grooming', 'boarding', etc.
  duration: text("duration").notNull(), // "120" (minutes)
  basePrice: text("base_price").notNull(), // "75.00"
  description: text("description"),
  breedCategories: jsonb("breed_categories"), // Array: ["large", "medium"] or specific breeds
  services: jsonb("services"), // Array: ["bath", "cut", "nails", "ears"]
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Waitlist for when appointments are full
export const waitlist = pgTable("waitlist", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  clientId: integer("client_id").notNull().references(() => clients.id),
  petId: integer("pet_id").notNull().references(() => pets.id),
  preferredDate: text("preferred_date"), // "2024-01-15"
  preferredTime: text("preferred_time"), // "morning", "afternoon", "anytime", or specific time
  serviceType: text("service_type").notNull(),
  urgency: text("urgency").default("normal"), // "urgent", "normal", "flexible"
  notes: text("notes"),
  notified: boolean("notified").default(false), // Has client been notified of opening?
  createdAt: timestamp("created_at").defaultNow(),
});

// Recurring Appointments
export const recurringAppointments = pgTable("recurring_appointments", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  clientId: integer("client_id").notNull().references(() => clients.id),
  petId: integer("pet_id").notNull().references(() => pets.id),
  serviceTemplateId: integer("service_template_id").references(() => serviceTemplates.id),
  frequency: text("frequency").notNull(), // "weekly", "biweekly", "monthly", "6-weeks", "8-weeks"
  dayOfWeek: integer("day_of_week"), // 0-6 (Sunday-Saturday), null for specific date
  preferredTime: text("preferred_time"), // "10:00"
  startDate: text("start_date").notNull(),
  endDate: text("end_date"), // Optional end date
  isActive: boolean("is_active").default(true),
  nextScheduledDate: text("next_scheduled_date"),
  autoBook: boolean("auto_book").default(false), // Automatically create appointments
  lastBooked: timestamp("last_booked"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Appointment Reminders Log
export const appointmentReminders = pgTable("appointment_reminders", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  appointmentId: integer("appointment_id").notNull().references(() => appointments.id),
  reminderType: text("reminder_type").notNull(), // 'sms', 'email'
  status: text("status").notNull().default("pending"), // 'pending', 'sent', 'failed'
  scheduledFor: timestamp("scheduled_for").notNull(),
  sentAt: timestamp("sent_at"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tags system
export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  name: varchar("name", { length: 100 }).notNull(),
  color: varchar("color", { length: 7 }).notNull(), // Hex color code
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tag associations
export const clientTags = pgTable("client_tags", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const petTags = pgTable("pet_tags", {
  id: serial("id").primaryKey(),
  petId: integer("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
  tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const appointmentTags = pgTable("appointment_tags", {
  id: serial("id").primaryKey(),
  appointmentId: integer("appointment_id").notNull().references(() => appointments.id, { onDelete: "cascade" }),
  tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Business hours and closures
export const businessHours = pgTable("business_hours", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  dayOfWeek: integer("day_of_week").notNull(), // 0 = Sunday, 1 = Monday, etc.
  openTime: text("open_time"), // null = closed
  closeTime: text("close_time"), // null = closed
  isOpen: boolean("is_open").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const closureDates = pgTable("closure_dates", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  date: text("date").notNull(), // ISO date string
  reason: text("reason").notNull(),
  type: text("type").notNull().default("vacation"), // 'vacation', 'holiday', 'maintenance', 'emergency'
  isRecurring: boolean("is_recurring").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  name: text("name").notNull(),
  address: text("address").notNull(),
  phone: text("phone"),
  email: text("email"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const clientsRelations = relations(clients, ({ many }) => ({
  pets: many(pets),
  appointments: many(appointments),
}));

export const petsRelations = relations(pets, ({ one, many }) => ({
  client: one(clients, {
    fields: [pets.clientId],
    references: [clients.id],
  }),
  appointments: many(appointments),
}));

// Square Payments
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  appointmentId: integer("appointment_id").references(() => appointments.id),
  squarePaymentId: text("square_payment_id").unique(),
  amount: text("amount").notNull(), // Store as text to avoid precision issues
  currency: text("currency").default("USD"),
  status: text("status").notNull(), // PENDING, COMPLETED, FAILED, REFUNDED
  paymentMethod: text("payment_method"), // CARD, CASH, etc.
  receiptUrl: text("receipt_url"),
  refundedAmount: text("refunded_amount").default("0"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Square Invoices
export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  appointmentId: integer("appointment_id").references(() => appointments.id),
  squareInvoiceId: text("square_invoice_id").unique(),
  invoiceNumber: text("invoice_number").notNull(),
  status: text("status").notNull(), // DRAFT, UNPAID, PAID, PARTIALLY_PAID, CANCELED
  totalAmount: text("total_amount").notNull(),
  dueDate: timestamp("due_date"),
  sentAt: timestamp("sent_at"),
  paidAt: timestamp("paid_at"),
  publicUrl: text("public_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const appointmentsRelations = relations(appointments, ({ one, many }) => ({
  client: one(clients, {
    fields: [appointments.clientId],
    references: [clients.id],
  }),
  pet: one(pets, {
    fields: [appointments.petId],
    references: [pets.id],
  }),
  location: one(locations, {
    fields: [appointments.locationId],
    references: [locations.id],
  }),
  payments: many(payments),
  invoices: many(invoices),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  appointment: one(appointments, {
    fields: [payments.appointmentId],
    references: [appointments.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  appointment: one(appointments, {
    fields: [invoices.appointmentId],
    references: [appointments.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  userRoles: many(userRoles),
  reports: many(reports),
  quickActions: many(userQuickActions),
  periodicReports: many(periodicReports),
}));

export const userQuickActionsRelations = relations(userQuickActions, ({ one }) => ({
  user: one(users, {
    fields: [userQuickActions.userId],
    references: [users.id],
  }),
}));

export const rolesRelations = relations(roles, ({ many }) => ({
  userRoles: many(userRoles),
}));

export const userRolesRelations = relations(userRoles, ({ one }) => ({
  user: one(users, {
    fields: [userRoles.userId],
    references: [users.id],
  }),
  role: one(roles, {
    fields: [userRoles.roleId],
    references: [roles.id],
  }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  createdBy: one(users, {
    fields: [reports.createdBy],
    references: [users.id],
  }),
}));

export const periodicReportsRelations = relations(periodicReports, ({ one }) => ({
  createdBy: one(users, {
    fields: [periodicReports.createdBy],
    references: [users.id],
  }),
  finalizedBy: one(users, {
    fields: [periodicReports.finalizedBy],
    references: [users.id],
  }),
}));

// Tags relations
export const tagsRelations = relations(tags, ({ many }) => ({
  clientTags: many(clientTags),
  petTags: many(petTags),
  appointmentTags: many(appointmentTags),
}));

export const clientTagsRelations = relations(clientTags, ({ one }) => ({
  client: one(clients, {
    fields: [clientTags.clientId],
    references: [clients.id],
  }),
  tag: one(tags, {
    fields: [clientTags.tagId],
    references: [tags.id],
  }),
}));

export const petTagsRelations = relations(petTags, ({ one }) => ({
  pet: one(pets, {
    fields: [petTags.petId],
    references: [pets.id],
  }),
  tag: one(tags, {
    fields: [petTags.tagId],
    references: [tags.id],
  }),
}));

export const appointmentTagsRelations = relations(appointmentTags, ({ one }) => ({
  appointment: one(appointments, {
    fields: [appointmentTags.appointmentId],
    references: [appointments.id],
  }),
  tag: one(tags, {
    fields: [appointmentTags.tagId],
    references: [tags.id],
  }),
}));

export const locationsRelations = relations(locations, ({ many }) => ({
  appointments: many(appointments),
}));

export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
});

export const insertPetSchema = createInsertSchema(pets).omit({
  id: true,
});

export const insertAppointmentSchema = createInsertSchema(appointments).omit({
  id: true,
});

export const insertLocationSchema = createInsertSchema(locations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;

export type InsertPet = z.infer<typeof insertPetSchema>;
export type Pet = typeof pets.$inferSelect;

export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Appointment = typeof appointments.$inferSelect;

export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type Location = typeof locations.$inferSelect;

// Extended types for API responses
export type ClientWithPets = Client & { pets: Pet[] };
export type AppointmentWithDetails = Appointment & {
  client: Client | null; // Can be null for walk-in appointments
  pet: Pet | null; // Can be null for walk-in appointments
  location: Location;
};

// User management schema and types
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertRoleSchema = createInsertSchema(roles).omit({
  id: true,
  createdAt: true,
});

export const insertReportSchema = createInsertSchema(reports).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPeriodicReportSchema = createInsertSchema(periodicReports).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCustomBreedSchema = createInsertSchema(customBreeds).omit({
  id: true,
  createdAt: true,
});

export const insertServiceTemplateSchema = createInsertSchema(serviceTemplates).omit({
  id: true,
  createdAt: true,
});

export const insertWaitlistSchema = createInsertSchema(waitlist).omit({
  id: true,
  createdAt: true,
});

export const insertRecurringAppointmentSchema = createInsertSchema(recurringAppointments).omit({
  id: true,
  createdAt: true,
});

export const insertAppointmentReminderSchema = createInsertSchema(appointmentReminders).omit({
  id: true,
  createdAt: true,
});

export const insertTagSchema = createInsertSchema(tags).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBusinessHoursSchema = createInsertSchema(businessHours).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertClosureDateSchema = createInsertSchema(closureDates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserQuickActionSchema = createInsertSchema(userQuickActions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertRole = z.infer<typeof insertRoleSchema>;
export type Role = typeof roles.$inferSelect;
export type UserRole = typeof userRoles.$inferSelect;
export type InsertReport = z.infer<typeof insertReportSchema>;
export type Report = typeof reports.$inferSelect;
export type InsertCustomBreed = z.infer<typeof insertCustomBreedSchema>;
export type CustomBreed = typeof customBreeds.$inferSelect;
export type InsertServiceTemplate = z.infer<typeof insertServiceTemplateSchema>;
export type ServiceTemplate = typeof serviceTemplates.$inferSelect;
export type InsertWaitlist = z.infer<typeof insertWaitlistSchema>;
export type Waitlist = typeof waitlist.$inferSelect;
export type InsertRecurringAppointment = z.infer<typeof insertRecurringAppointmentSchema>;
export type RecurringAppointment = typeof recurringAppointments.$inferSelect;
export type InsertAppointmentReminder = z.infer<typeof insertAppointmentReminderSchema>;
export type AppointmentReminder = typeof appointmentReminders.$inferSelect;
export type InsertTag = z.infer<typeof insertTagSchema>;
export type Tag = typeof tags.$inferSelect;
export type ClientTag = typeof clientTags.$inferSelect;
export type PetTag = typeof petTags.$inferSelect;
export type AppointmentTag = typeof appointmentTags.$inferSelect;
export type InsertBusinessHours = z.infer<typeof insertBusinessHoursSchema>;
export type BusinessHours = typeof businessHours.$inferSelect;
export type InsertClosureDate = z.infer<typeof insertClosureDateSchema>;
export type ClosureDate = typeof closureDates.$inferSelect;
export type InsertUserQuickAction = z.infer<typeof insertUserQuickActionSchema>;
export type UserQuickAction = typeof userQuickActions.$inferSelect;
export type InsertPeriodicReport = z.infer<typeof insertPeriodicReportSchema>;
export type PeriodicReport = typeof periodicReports.$inferSelect;

export type UserWithRoles = User & {
  userRoles: (UserRole & { role: Role })[];
};

export type ReportWithCreator = Report & {
  createdByUser: User;
};

// Permission types
export interface Permissions {
  clients: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
  pets: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
  appointments: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
  reports: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
  users: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
  settings: {
    view: boolean;
    edit: boolean;
  };
}

// Industry types for organization setup
export const industryTypes = [
  { value: 'grooming', label: 'Pet Grooming', description: 'Professional pet grooming services' },
  { value: 'veterinary', label: 'Veterinary Clinic', description: 'Animal healthcare and medical services' },
  { value: 'boarding', label: 'Pet Boarding', description: 'Pet boarding and lodging services' },
  { value: 'daycare', label: 'Pet Daycare', description: 'Pet daycare and playtime services' },
  { value: 'mixed', label: 'Mixed Services', description: 'Combination of grooming, boarding, and other services' }
] as const;

export type IndustryType = typeof industryTypes[number]['value'];

// Strong password validation schema
export const strongPasswordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters long")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[!@#$%^&*(),.?":{}|<>]/, "Password must contain at least one special character")
  .refine((password) => {
    // Check for common weak passwords
    const weakPasswords = [
      "admin123", "admin", "password", "123456", "qwerty", 
      "letmein", "welcome", "monkey", "dragon", "master",
      "administrator", "root", "toor", "pass", "test"
    ];
    return !weakPasswords.some(weak => password.toLowerCase().includes(weak.toLowerCase()));
  }, "Password cannot contain common weak patterns");

// Super Admin table for platform administration
export const superAdmins = pgTable("super_admins", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 50 }).notNull().unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: text("password").notNull(), // hashed password
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  isActive: boolean("is_active").default(true),
  twoFactorSecret: text("two_factor_secret"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Helpdesk tickets table
export const helpdeskTickets = pgTable("helpdesk_tickets", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id), // null for super admin tickets
  userId: integer("user_id").references(() => users.id),
  superAdminId: integer("super_admin_id").references(() => superAdmins.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  priority: text("priority").notNull().default("medium"), // 'low', 'medium', 'high', 'urgent'
  status: text("status").notNull().default("open"), // 'open', 'in_progress', 'resolved', 'closed'
  category: text("category").notNull(), // 'bug', 'feature_request', 'technical_support', 'billing', 'general'
  assignedToSuperAdmin: integer("assigned_to_super_admin").references(() => superAdmins.id),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Helpdesk ticket messages/responses
export const helpdeskMessages = pgTable("helpdesk_messages", {
  id: serial("id").primaryKey(),
  ticketId: integer("ticket_id").notNull().references(() => helpdeskTickets.id),
  userId: integer("user_id").references(() => users.id),
  superAdminId: integer("super_admin_id").references(() => superAdmins.id),
  message: text("message").notNull(),
  isInternal: boolean("is_internal").default(false), // Internal notes between super admins
  attachments: jsonb("attachments"), // Array of file attachments
  createdAt: timestamp("created_at").defaultNow(),
});

// Newsletter subscriptions
export const newsletterSubscriptions = pgTable("newsletter_subscriptions", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id),
  email: varchar("email", { length: 255 }).notNull(),
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  isActive: boolean("is_active").default(true),
  subscribedAt: timestamp("subscribed_at").defaultNow(),
  unsubscribedAt: timestamp("unsubscribed_at"),
});

// Newsletter campaigns
export const newsletterCampaigns = pgTable("newsletter_campaigns", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  targetOrganizations: jsonb("target_organizations"), // Array of organization IDs, null for all
  sentAt: timestamp("sent_at"),
  createdBySuperAdmin: integer("created_by_super_admin").notNull().references(() => superAdmins.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert and select schemas
export const insertOrganizationSchema = createInsertSchema(organizations);
export type InsertOrganization = z.infer<typeof insertOrganizationSchema>;
export type Organization = typeof organizations.$inferSelect;

export const insertSuperAdminSchema = createInsertSchema(superAdmins);
export type InsertSuperAdmin = z.infer<typeof insertSuperAdminSchema>;
export type SuperAdmin = typeof superAdmins.$inferSelect;

export const insertHelpdeskTicketSchema = createInsertSchema(helpdeskTickets);
export type InsertHelpdeskTicket = z.infer<typeof insertHelpdeskTicketSchema>;
export type HelpdeskTicket = typeof helpdeskTickets.$inferSelect;

export const insertHelpdeskMessageSchema = createInsertSchema(helpdeskMessages);
export type InsertHelpdeskMessage = z.infer<typeof insertHelpdeskMessageSchema>;
export type HelpdeskMessage = typeof helpdeskMessages.$inferSelect;

export const insertTicketSchema = createInsertSchema(tickets);
export type InsertTicket = z.infer<typeof insertTicketSchema>;
export type Ticket = typeof tickets.$inferSelect;

export const insertTicketResponseSchema = createInsertSchema(ticketResponses);
export type InsertTicketResponse = z.infer<typeof insertTicketResponseSchema>;
export type TicketResponse = typeof ticketResponses.$inferSelect;

export const insertNotificationSchema = createInsertSchema(notifications);
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

export const insertNewsletterSubscriptionSchema = createInsertSchema(newsletterSubscriptions);
export type InsertNewsletterSubscription = z.infer<typeof insertNewsletterSubscriptionSchema>;
export type NewsletterSubscription = typeof newsletterSubscriptions.$inferSelect;

export const insertNewsletterCampaignSchema = createInsertSchema(newsletterCampaigns);
export type InsertNewsletterCampaign = z.infer<typeof insertNewsletterCampaignSchema>;
export type NewsletterCampaign = typeof newsletterCampaigns.$inferSelect;
