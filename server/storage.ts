import { organizations, clients, pets, appointments, users, roles, userRoles, reports, periodicReports, tags, clientTags, petTags, appointmentTags, businessHours, closureDates, locations, userQuickActions, superAdmins, helpdeskTickets, helpdeskMessages, newsletterCampaigns, tickets, ticketResponses, notifications, customBreeds, serviceTemplates, waitlist, recurringAppointments, recurringAppointmentOverrides, appointmentReminders, kennels, kennelAssignments, staff, staffTimeOffRequests, timeClockEntries, sparkyConversations, sparkyMessages, payments, invoices, type Organization, type Client, type Pet, type Appointment, type InsertClient, type InsertPet, type InsertAppointment, type ClientWithPets, type AppointmentWithDetails, type User, type InsertUser, type Role, type InsertRole, type UserRole, type UserWithRoles, type Report, type InsertReport, type ReportWithCreator, type Permissions, type Tag, type InsertTag, type ClientTag, type PetTag, type AppointmentTag, type BusinessHours, type InsertBusinessHours, type ClosureDate, type InsertClosureDate, type Location, type InsertLocation, type UserQuickAction, type InsertUserQuickAction, type PeriodicReport, type InsertPeriodicReport, type CustomBreed, type InsertCustomBreed, type ServiceTemplate, type InsertServiceTemplate, type Waitlist, type InsertWaitlist, type RecurringAppointment, type InsertRecurringAppointment, type RecurringAppointmentOverride, type InsertRecurringAppointmentOverride, type AppointmentReminder, type InsertAppointmentReminder, type Kennel, type InsertKennel, type KennelAssignment, type InsertKennelAssignment, type Staff, type InsertStaff, type StaffTimeOffRequest, type InsertStaffTimeOffRequest, type TimeClockEntry, type InsertTimeClockEntry, type SparkyConversation, type InsertSparkyConversation, type SparkyMessage, type InsertSparkyMessage, type Payment, type Invoice, employeeBenefits, type EmployeeBenefits, type InsertEmployeeBenefits, mileageEntries, mileageRates, type MileageEntry, type InsertMileageEntry, type MileageRate, type InsertMileageRate, payrollPeriods, type PayrollPeriod, type InsertPayrollPeriod, tripCostSettings, type TripCostSettings, type InsertTripCostSettings } from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, like, gte, lte, sql, inArray } from "drizzle-orm";
import bcrypt from "bcryptjs";

export interface IStorage {
  // Organizations
  getOrganizationBySubdomain(subdomain: string): Promise<Organization | undefined>;
  getOrganizationById(id: number): Promise<Organization | undefined>;
  validateOrganizationCredentials(subdomain: string, username: string, password: string): Promise<{ organization: Organization; user: User } | null>;
  createOrganization(org: { name: string; subdomain: string; industry: string; adminUsername: string; adminPassword: string }): Promise<Organization>;
  getAllOrganizations(): Promise<Organization[]>;
  updateOrganizationSubscription(id: number, subscriptionPlan: string, subscriptionStatus: string): Promise<Organization | undefined>;
  deleteOrganization(id: number): Promise<void>;
  
  // Super Admin
  createSuperAdmin(admin: { username: string; email: string; password: string; firstName?: string; lastName?: string }): Promise<any>;
  getSuperAdminByUsername(username: string): Promise<any>;
  getSuperAdminById(id: number): Promise<any>;
  validateSuperAdminCredentials(username: string, password: string): Promise<any>;
  
  // 2FA
  updateUser2FA(userId: number, secret: string, enabled: boolean, backupCodes: string[], method?: string): Promise<User | undefined>;
  getUser2FASecret(userId: number): Promise<string | null>;
  verifyUser2FA(userId: number, token: string): Promise<boolean>;
  storeTemporary2FACode(userId: number, code: string, expiresAt: Date): Promise<void>;
  updateUserPhone(userId: number, phoneNumber: string): Promise<User | undefined>;
  verify2FACode(userId: number, code: string): Promise<boolean>;
  
  // Helpdesk
  createHelpdeskTicket(ticket: any): Promise<any>;
  getHelpdeskTickets(organizationId?: number): Promise<any[]>;
  getHelpdeskTicket(id: number): Promise<any>;
  updateHelpdeskTicket(id: number, updates: any): Promise<any>;
  createHelpdeskMessage(message: any): Promise<any>;
  getHelpdeskMessages(ticketId: number): Promise<any[]>;
  
  // Ticket system (for individual organizations)
  createTicket(ticket: any): Promise<any>;
  getTickets(organizationId: number): Promise<any[]>;
  getTicket(id: number, organizationId: number): Promise<any>;
  updateTicket(id: number, updates: any, organizationId: number): Promise<any>;
  createTicketResponse(response: any): Promise<any>;
  getTicketResponses(ticketId: number): Promise<any[]>;
  
  // Notifications
  createNotification(notification: any): Promise<any>;
  getNotifications(userId?: number, organizationId?: number): Promise<any[]>;
  markNotificationRead(id: number): Promise<void>;
  getUnreadNotificationsCount(userId?: number, organizationId?: number): Promise<number>;
  
  // Newsletter
  createNewsletterCampaign(campaign: { title: string; subject: string; content: string; targetOrganizations?: number[]; createdBySuperAdmin: number }): Promise<any>;
  getNewsletterCampaigns(): Promise<any[]>;
  markNewsletterSent(campaignId: number): Promise<void>;
  
  // Custom Breeds
  getCustomBreeds(organizationId: number): Promise<CustomBreed[]>;
  createCustomBreed(breed: InsertCustomBreed): Promise<CustomBreed>;
  deleteCustomBreed(id: number, organizationId: number): Promise<boolean>;
  
  // Clients
  getClients(organizationId: number): Promise<Client[]>;
  getClient(id: number, organizationId: number): Promise<Client | undefined>;
  getClientWithPets(id: number, organizationId: number): Promise<ClientWithPets | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: number, client: Partial<InsertClient>, organizationId: number): Promise<Client | undefined>;
  deleteClient(id: number, organizationId: number): Promise<boolean>;

  // Pets
  getPets(organizationId: number): Promise<Pet[]>;
  getPetsByClientId(clientId: number, organizationId: number): Promise<Pet[]>;
  getPet(id: number, organizationId: number): Promise<Pet | undefined>;
  createPet(pet: InsertPet): Promise<Pet>;
  updatePet(id: number, pet: Partial<InsertPet>, organizationId: number): Promise<Pet | undefined>;
  deletePet(id: number, organizationId: number): Promise<boolean>;
  transferPetOwnership(petId: number, newClientId: number, organizationId: number): Promise<Pet | undefined>;

  // Appointments
  getAppointments(organizationId: number, locationId?: number): Promise<AppointmentWithDetails[]>;
  getAppointment(id: number, organizationId: number): Promise<AppointmentWithDetails | undefined>;
  getAppointmentsByDate(date: string, organizationId: number, locationId?: number): Promise<AppointmentWithDetails[]>;
  getAppointmentsByClientId(clientId: number, organizationId: number): Promise<AppointmentWithDetails[]>;
  getPetAppointmentHistory(petId: number, organizationId: number): Promise<AppointmentWithDetails[]>;
  createAppointment(appointment: InsertAppointment): Promise<AppointmentWithDetails>;
  updateAppointment(id: number, appointment: Partial<InsertAppointment>, organizationId: number): Promise<AppointmentWithDetails | undefined>;
  deleteAppointment(id: number, organizationId: number): Promise<boolean>;
  deleteAppointmentsByRecurringScheduleId(recurringScheduleId: number, organizationId: number): Promise<number>;
  
  // Check-in/Check-out functionality
  checkInAppointment(id: number, checkInData?: {
    notes?: string;
    healthNotes?: string;
    emergencyContact?: string;
  }, organizationId?: number): Promise<AppointmentWithDetails | undefined>;
  checkOutAppointment(id: number, data: {
    serviceNotes?: string;
    serviceFee?: string;
    taxAmount?: string;
    tipAmount?: string;
    otherFees?: string;
    totalAmount?: string;
    paymentMethod?: string;
    paymentStatus?: string;
  }, organizationId?: number): Promise<AppointmentWithDetails | undefined>;
  updateAppointmentStatus(id: number, status: string, organizationId: number): Promise<AppointmentWithDetails | undefined>;
  
  // Helper methods for notes
  appendClientSpecialNotes(clientId: number, notes: string, organizationId: number): Promise<void>;
  appendPetSpecialNotes(petId: number, notes: string, organizationId: number): Promise<void>;

  // Users & Authentication
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserById(id: number): Promise<User | undefined>;
  getUserWithRoles(id: number): Promise<UserWithRoles | undefined>;
  getUsers(organizationId: number): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: number, organizationId: number): Promise<boolean>;
  verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean>;
  hashPassword(password: string): Promise<string>;

  // Roles & Permissions
  getRoles(organizationId: number): Promise<Role[]>;
  getRole(id: number, organizationId: number): Promise<Role | undefined>;
  createRole(role: InsertRole): Promise<Role>;
  updateRole(id: number, role: Partial<InsertRole>, organizationId: number): Promise<Role | undefined>;
  deleteRole(id: number, organizationId: number): Promise<boolean>;
  assignRoleToUser(userId: number, roleId: number): Promise<UserRole>;
  removeRoleFromUser(userId: number, roleId: number): Promise<boolean>;
  getUserPermissions(userId: number): Promise<Permissions>;

  // Reports
  getReports(organizationId?: number): Promise<ReportWithCreator[]>;
  getReport(id: number, organizationId?: number): Promise<ReportWithCreator | undefined>;
  getReportsByUser(userId: number, organizationId?: number): Promise<ReportWithCreator[]>;
  createReport(report: InsertReport): Promise<Report>;
  updateReport(id: number, report: Partial<InsertReport>, organizationId?: number): Promise<Report | undefined>;
  deleteReport(id: number, organizationId?: number): Promise<boolean>;
  executeReport(reportId: number, organizationId?: number): Promise<any[]>;
  generateReportData(filters: any, columns: string[], reportType: string, organizationId?: number): Promise<any[]>;

  // Admin setup
  initializeAdmin(): Promise<void>;

  // Tags
  getTags(organizationId: number): Promise<Tag[]>;
  getTag(id: number, organizationId: number): Promise<Tag | undefined>;
  createTag(tag: InsertTag): Promise<Tag>;
  updateTag(id: number, tag: Partial<InsertTag>, organizationId: number): Promise<Tag | undefined>;
  deleteTag(id: number, organizationId: number): Promise<boolean>;

  // Tag associations
  getClientTags(clientId: number, organizationId?: number): Promise<(ClientTag & { tag: Tag })[]>;
  getAllClientTags(organizationId: number): Promise<(ClientTag & { tag: Tag })[]>;
  getPetTags(petId: number, organizationId?: number): Promise<(PetTag & { tag: Tag })[]>;
  getAppointmentTags(appointmentId: number, organizationId?: number): Promise<(AppointmentTag & { tag: Tag })[]>;
  addClientTag(clientId: number, tagId: number, organizationId?: number): Promise<ClientTag>;
  addPetTag(petId: number, tagId: number, organizationId?: number): Promise<PetTag>;

  // Kennels & Boarding
  getKennels(organizationId: number, locationId?: number): Promise<Kennel[]>;
  getKennel(id: number, organizationId: number): Promise<Kennel | undefined>;
  createKennel(kennel: InsertKennel): Promise<Kennel>;
  updateKennel(id: number, kennel: Partial<InsertKennel>, organizationId: number): Promise<Kennel | undefined>;
  deleteKennel(id: number, organizationId: number): Promise<boolean>;

  // Kennel Assignments
  getKennelAssignments(organizationId: number, date?: string): Promise<(KennelAssignment & { kennel: Kennel; pet: Pet | null; client: Client | null })[]>;
  getKennelAssignment(id: number, organizationId: number): Promise<(KennelAssignment & { kennel: Kennel; pet: Pet | null; client: Client | null }) | undefined>;
  createKennelAssignment(assignment: InsertKennelAssignment): Promise<KennelAssignment>;
  updateKennelAssignment(id: number, assignment: Partial<InsertKennelAssignment>, organizationId: number): Promise<KennelAssignment | undefined>;
  deleteKennelAssignment(id: number, organizationId: number): Promise<boolean>;
  addAppointmentTag(appointmentId: number, tagId: number, organizationId?: number): Promise<AppointmentTag>;
  removeClientTag(clientId: number, tagId: number, organizationId?: number): Promise<boolean>;
  removePetTag(petId: number, tagId: number, organizationId?: number): Promise<boolean>;
  removeAppointmentTag(appointmentId: number, tagId: number, organizationId?: number): Promise<boolean>;

  // Locations
  getLocations(organizationId: number): Promise<Location[]>;
  getLocation(id: number, organizationId: number): Promise<Location | undefined>;
  createLocation(location: InsertLocation): Promise<Location>;
  updateLocation(id: number, location: Partial<InsertLocation>, organizationId: number): Promise<Location | undefined>;
  deleteLocation(id: number, organizationId: number): Promise<boolean>;

  // Business hours and closures
  getBusinessHours(organizationId?: number): Promise<BusinessHours[]>;
  updateBusinessHours(dayOfWeek: number, hours: Partial<InsertBusinessHours>, organizationId?: number): Promise<BusinessHours>;
  getClosureDates(organizationId?: number): Promise<ClosureDate[]>;
  createClosureDate(closure: InsertClosureDate): Promise<ClosureDate>;
  deleteClosureDate(id: number, organizationId?: number): Promise<boolean>;
  isBusinessOpen(date: string, time?: string, organizationId?: number): Promise<boolean>;

  // User Quick Actions
  getUserQuickActions(userId: number, organizationId?: number): Promise<UserQuickAction[]>;
  createUserQuickAction(quickAction: InsertUserQuickAction): Promise<UserQuickAction>;
  updateUserQuickAction(id: number, quickAction: Partial<InsertUserQuickAction>, organizationId?: number): Promise<UserQuickAction | undefined>;
  deleteUserQuickAction(id: number, organizationId?: number): Promise<boolean>;
  reorderUserQuickActions(userId: number, actionIds: number[], organizationId?: number): Promise<boolean>;

  // 2FA Methods
  updateUser2FA(userId: number, secret: string, enabled: boolean, backupCodes: string[], method?: string): Promise<void>;

  // Periodic Reports (End of Day/Week)
  getPeriodicReports(reportType?: string, organizationId?: number): Promise<PeriodicReport[]>;
  getPeriodicReport(id: number, organizationId?: number): Promise<PeriodicReport | undefined>;
  getPeriodicReportByDate(reportType: string, date: string, organizationId?: number): Promise<PeriodicReport | undefined>;
  createPeriodicReport(report: InsertPeriodicReport): Promise<PeriodicReport>;
  updatePeriodicReport(id: number, report: Partial<InsertPeriodicReport>, organizationId?: number): Promise<PeriodicReport | undefined>;
  deletePeriodicReport(id: number, organizationId?: number): Promise<boolean>;
  generateEndOfDayReport(date: string, userId?: number, organizationId?: number): Promise<PeriodicReport>;
  generateEndOfWeekReport(weekStartDate: string, weekEndDate: string, userId?: number, organizationId?: number): Promise<PeriodicReport>;
  finalizePeriodicReport(id: number, userId: number, organizationId?: number): Promise<PeriodicReport | undefined>;

  // Recurring Schedules
  getRecurringSchedules(organizationId: number): Promise<(RecurringAppointment & { client: Client; pet: Pet; location?: Location })[]>;
  getRecurringScheduleById(id: number, organizationId: number): Promise<(RecurringAppointment & { client: Client; pet: Pet; location?: Location }) | undefined>;
  createRecurringSchedule(data: InsertRecurringAppointment): Promise<RecurringAppointment>;
  updateRecurringSchedule(id: number, organizationId: number, data: Partial<InsertRecurringAppointment>): Promise<RecurringAppointment | undefined>;
  deleteRecurringSchedule(id: number, organizationId: number): Promise<boolean>;
  stopRecurringSchedule(id: number, organizationId: number): Promise<boolean>;
  deleteFutureAppointmentsForSchedule(recurringScheduleId: number, organizationId: number): Promise<number>;
  processRecurringSchedules(organizationId?: number): Promise<{ created: number; updated: number }>;

  // Recurring Appointment Overrides
  getRecurringScheduleOverrides(recurringScheduleId: number, organizationId: number): Promise<RecurringAppointmentOverride[]>;
  createRecurringScheduleOverride(data: InsertRecurringAppointmentOverride): Promise<RecurringAppointmentOverride>;
  updateRecurringScheduleOverride(id: number, organizationId: number, data: Partial<InsertRecurringAppointmentOverride>): Promise<RecurringAppointmentOverride | undefined>;
  deleteRecurringScheduleOverride(id: number, organizationId: number): Promise<boolean>;

  // Staff Management (separate from user accounts)
  getStaffMembers(organizationId: number): Promise<Staff[]>;
  getStaffMemberById(id: number, organizationId: number): Promise<Staff | undefined>;
  createStaffMember(data: InsertStaff): Promise<Staff>;
  updateStaffMember(id: number, data: Partial<InsertStaff>, organizationId: number): Promise<Staff | undefined>;
  deleteStaffMember(id: number, organizationId: number): Promise<boolean>;

  // Staff Time Off Requests
  getStaffTimeOffRequests(organizationId: number, staffId?: number, status?: string): Promise<StaffTimeOffRequest[]>;
  getStaffTimeOffRequest(id: number, organizationId: number): Promise<StaffTimeOffRequest | undefined>;
  createStaffTimeOffRequest(data: InsertStaffTimeOffRequest): Promise<StaffTimeOffRequest>;
  updateStaffTimeOffRequest(id: number, data: Partial<InsertStaffTimeOffRequest>, organizationId: number): Promise<StaffTimeOffRequest | undefined>;

  // Time Clock
  getTimeClockEntries(organizationId: number, userId?: number, startDate?: Date, endDate?: Date): Promise<TimeClockEntry[]>;
  getActiveTimeClockEntry(organizationId: number, userId: number): Promise<TimeClockEntry | undefined>;
  createTimeClockEntry(data: InsertTimeClockEntry): Promise<TimeClockEntry>;
  updateTimeClockEntry(id: number, data: Partial<InsertTimeClockEntry>, organizationId: number): Promise<TimeClockEntry | undefined>;
  
  // User Time Off Requests (for users to request their own time off)
  getUserTimeOffRequests(organizationId: number, userId: number): Promise<StaffTimeOffRequest[]>;
  createUserTimeOffRequest(data: { organizationId: number; userId: number; startDate: string; endDate: string; reason: string; notes?: string }): Promise<StaffTimeOffRequest>;

  // Employee Benefits
  getEmployeeBenefits(organizationId: number, userId: number): Promise<EmployeeBenefits | undefined>;
  getAllEmployeeBenefits(organizationId: number): Promise<EmployeeBenefits[]>;
  upsertEmployeeBenefits(data: InsertEmployeeBenefits): Promise<EmployeeBenefits>;

  // Mileage Tracking
  getMileageEntries(organizationId: number, userId?: number, startDate?: string, endDate?: string): Promise<MileageEntry[]>;
  getMileageEntry(id: number, organizationId: number): Promise<MileageEntry | undefined>;
  createMileageEntry(data: InsertMileageEntry): Promise<MileageEntry>;
  updateMileageEntry(id: number, data: Partial<InsertMileageEntry>, organizationId: number): Promise<MileageEntry | undefined>;
  deleteMileageEntry(id: number, organizationId: number): Promise<boolean>;
  getMileageRate(organizationId: number, userId: number): Promise<MileageRate | undefined>;
  upsertMileageRate(data: InsertMileageRate): Promise<MileageRate>;
  getAllMileageRates(organizationId: number): Promise<MileageRate[]>;

  getTripCostSettings(organizationId: number): Promise<TripCostSettings | undefined>;
  upsertTripCostSettings(data: InsertTripCostSettings): Promise<TripCostSettings>;

  // Sparky AI Assistant
  getSparkyConversations(organizationId: number, userId: number): Promise<SparkyConversation[]>;
  getSparkyConversation(id: number, organizationId: number): Promise<SparkyConversation | undefined>;
  createSparkyConversation(data: InsertSparkyConversation): Promise<SparkyConversation>;
  updateSparkyConversationTitle(id: number, title: string): Promise<SparkyConversation | undefined>;
  deleteSparkyConversation(id: number, organizationId: number): Promise<boolean>;
  getSparkyMessages(conversationId: number): Promise<SparkyMessage[]>;
  createSparkyMessage(data: InsertSparkyMessage): Promise<SparkyMessage>;

  // Payments
  getPayments(organizationId: number, startDate?: string, endDate?: string): Promise<Payment[]>;
  
  // Invoices
  getInvoices(organizationId: number, startDate?: string, endDate?: string): Promise<Invoice[]>;
}

export class DatabaseStorage implements IStorage {
  // Organizations
  async getOrganizationBySubdomain(subdomain: string): Promise<Organization | undefined> {
    const [org] = await db.select().from(organizations).where(eq(organizations.subdomain, subdomain));
    return org || undefined;
  }

  async getOrganizationById(id: number): Promise<Organization | undefined> {
    const [org] = await db.select().from(organizations).where(eq(organizations.id, id));
    return org || undefined;
  }

  async validateOrganizationCredentials(subdomain: string, username: string, password: string): Promise<{ organization: Organization; user: User } | null> {
    // First find the organization
    const org = await this.getOrganizationBySubdomain(subdomain);
    if (!org) return null;

    // Check if this is admin login for this organization
    if (username === org.adminUsername) {
      const isValid = await bcrypt.compare(password, org.adminPassword);
      if (isValid) {
        // Find or create admin user for this organization
        let adminUser = await db.select()
          .from(users)
          .where(and(eq(users.organizationId, org.id), eq(users.username, username)))
          .limit(1);

        if (adminUser.length === 0) {
          // Create admin user if not exists
          const [newUser] = await db.insert(users).values({
            organizationId: org.id,
            username: username,
            password: org.adminPassword,
            email: null,
            firstName: null,
            lastName: null,
            isActive: true,
          }).returning();
          adminUser = [newUser];
        }

        return { organization: org, user: adminUser[0] };
      }
    }

    // Check regular users in this organization
    const user = await db.select()
      .from(users)
      .where(and(eq(users.organizationId, org.id), eq(users.username, username)))
      .limit(1);

    if (user.length === 0) return null;

    const isValid = await bcrypt.compare(password, user[0].password);
    if (isValid) {
      return { organization: org, user: user[0] };
    }

    return null;
  }

  async createOrganization(org: { 
    name: string; 
    subdomain: string; 
    industry: string; 
    adminUsername: string; 
    adminPassword: string;
    subscriptionPlan?: string;
    subscriptionStatus?: string;
  }): Promise<Organization> {
    const hashedPassword = await bcrypt.hash(org.adminPassword, 10);
    
    // Set max users and clients based on subscription plan
    const planLimits = {
      free: { maxUsers: 5, maxClients: 20 },
      paid: { maxUsers: 100, maxClients: 10000 }
    };
    const limits = org.subscriptionPlan === "free" || !org.subscriptionPlan 
      ? planLimits.free 
      : planLimits.paid;
    
    const [newOrg] = await db.insert(organizations).values({
      name: org.name,
      subdomain: org.subdomain,
      industry: org.industry,
      adminUsername: org.adminUsername,
      adminPassword: hashedPassword,
      subscriptionPlan: org.subscriptionPlan || "free",
      subscriptionStatus: org.subscriptionStatus || "active",
      maxUsers: limits.maxUsers,
      maxClients: limits.maxClients,
    }).returning();

    // Create default location for new organization
    const [defaultLocation] = await db.insert(locations).values({
      organizationId: newOrg.id,
      name: `${org.name} - Main Location`,
      address: "123 Main Street",
      phone: "555-123-4567",
      email: `info@${org.subdomain}.com`,
      isActive: true,
    }).returning();
    
    // Create admin user account for login
    const [adminUser] = await db.insert(users).values({
      organizationId: newOrg.id,
      username: org.adminUsername,
      password: hashedPassword,
      firstName: "Admin",
      lastName: "User",
      email: `admin@${org.subdomain}.com`,
      isActive: true,
      defaultLocationId: defaultLocation.id,
    }).returning();
    
    // Create admin role with full permissions
    const adminPermissions = {
      clients: { view: true, create: true, edit: true, delete: true },
      pets: { view: true, create: true, edit: true, delete: true },
      appointments: { view: true, create: true, edit: true, delete: true },
      reports: { view: true, create: true, edit: true, delete: true },
      users: { view: true, create: true, edit: true, delete: true },
      settings: { view: true, edit: true }
    };
    
    const [adminRole] = await db.insert(roles).values({
      organizationId: newOrg.id,
      name: "Administrator",
      description: "Full system access",
      permissions: adminPermissions,
    }).returning();
    
    // Assign admin role to admin user
    await db.insert(userRoles).values({
      userId: adminUser.id,
      roleId: adminRole.id,
    });

    // Create default business hours (Monday to Friday 9-5, Saturday 9-2, Sunday closed)
    const defaultBusinessHours = [
      { dayOfWeek: 0, isOpen: false, openTime: "09:00", closeTime: "17:00" }, // Sunday
      { dayOfWeek: 1, isOpen: true, openTime: "09:00", closeTime: "17:00" },  // Monday
      { dayOfWeek: 2, isOpen: true, openTime: "09:00", closeTime: "17:00" },  // Tuesday
      { dayOfWeek: 3, isOpen: true, openTime: "09:00", closeTime: "17:00" },  // Wednesday
      { dayOfWeek: 4, isOpen: true, openTime: "09:00", closeTime: "17:00" },  // Thursday
      { dayOfWeek: 5, isOpen: true, openTime: "09:00", closeTime: "17:00" },  // Friday
      { dayOfWeek: 6, isOpen: true, openTime: "09:00", closeTime: "14:00" },  // Saturday
    ];

    await db.insert(businessHours).values(
      defaultBusinessHours.map(hours => ({
        ...hours,
        organizationId: newOrg.id,
      }))
    );

    return newOrg;
  }
  
  async getAllOrganizations(): Promise<Organization[]> {
    return await db.select().from(organizations).orderBy(desc(organizations.createdAt));
  }
  
  async updateOrganizationSubscription(id: number, subscriptionPlan: string, subscriptionStatus: string): Promise<Organization | undefined> {
    const [organization] = await db
      .update(organizations)
      .set({ 
        subscriptionPlan,
        subscriptionStatus,
        updatedAt: new Date()
      })
      .where(eq(organizations.id, id))
      .returning();
    
    return organization;
  }

  async deleteOrganization(id: number): Promise<void> {
    // Delete all organization-related data in the correct order (respecting foreign key constraints)
    
    // First, delete all appointments and related data
    await db.delete(appointmentTags).where(
      sql`appointment_id IN (SELECT id FROM appointments WHERE organization_id = ${id})`
    );
    await db.delete(appointments).where(eq(appointments.organizationId, id));
    
    // Delete pets and their tags
    await db.delete(petTags).where(
      sql`pet_id IN (SELECT id FROM pets WHERE organization_id = ${id})`
    );
    await db.delete(pets).where(eq(pets.organizationId, id));
    
    // Delete clients and their tags
    await db.delete(clientTags).where(
      sql`client_id IN (SELECT id FROM clients WHERE organization_id = ${id})`
    );
    await db.delete(clients).where(eq(clients.organizationId, id));
    
    // Delete tags
    await db.delete(tags).where(eq(tags.organizationId, id));
    
    // Delete user-related data
    await db.delete(userRoles).where(
      sql`user_id IN (SELECT id FROM users WHERE organization_id = ${id})`
    );
    await db.delete(userQuickActions).where(
      sql`user_id IN (SELECT id FROM users WHERE organization_id = ${id})`
    );
    await db.delete(users).where(eq(users.organizationId, id));
    
    // Delete business configuration
    await db.delete(businessHours).where(eq(businessHours.organizationId, id));
    await db.delete(closureDates).where(eq(closureDates.organizationId, id));
    await db.delete(locations).where(eq(locations.organizationId, id));
    
    // Delete reports
    await db.delete(reports).where(eq(reports.organizationId, id));
    await db.delete(periodicReports).where(eq(periodicReports.organizationId, id));
    
    // Delete helpdesk tickets and messages
    await db.delete(helpdeskMessages).where(
      sql`ticket_id IN (SELECT id FROM helpdesk_tickets WHERE organization_id = ${id})`
    );
    await db.delete(helpdeskTickets).where(eq(helpdeskTickets.organizationId, id));
    
    // Finally, delete the organization itself
    await db.delete(organizations).where(eq(organizations.id, id));
  }
  
  // Super Admin methods
  async createSuperAdmin(admin: { username: string; email: string; password: string; firstName?: string; lastName?: string }): Promise<any> {
    const hashedPassword = await bcrypt.hash(admin.password, 10);
    
    const [superAdmin] = await db
      .insert(superAdmins)
      .values({
        username: admin.username,
        email: admin.email,
        password: hashedPassword,
        firstName: admin.firstName,
        lastName: admin.lastName,
      })
      .returning();
    
    return superAdmin;
  }
  
  async getSuperAdminByUsername(username: string): Promise<any> {
    const [superAdmin] = await db
      .select()
      .from(superAdmins)
      .where(eq(superAdmins.username, username));
    
    return superAdmin;
  }
  
  async getSuperAdminById(id: number): Promise<any> {
    const [superAdmin] = await db
      .select()
      .from(superAdmins)
      .where(eq(superAdmins.id, id));
    
    return superAdmin;
  }
  
  async validateSuperAdminCredentials(username: string, password: string): Promise<any> {
    const superAdmin = await this.getSuperAdminByUsername(username);
    if (!superAdmin) return null;
    
    const isValid = await bcrypt.compare(password, superAdmin.password);
    if (!isValid) return null;
    
    return superAdmin;
  }
  
  // 2FA methods
  async updateUser2FA(userId: number, secret: string, enabled: boolean, backupCodes: string[], method?: string): Promise<User | undefined> {
    const updateData: any = {
      twoFactorSecret: secret,
      twoFactorEnabled: enabled,
      twoFactorBackupCodes: backupCodes,
      updatedAt: new Date()
    };
    
    if (method) {
      updateData.twoFactorMethod = method;
    }
    
    const [user] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();
    
    return user;
  }

  async storeTemporary2FACode(userId: number, code: string, expiresAt: Date): Promise<void> {
    await db
      .update(users)
      .set({
        twoFactorVerificationCode: code,
        twoFactorCodeExpires: expiresAt,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
  }

  async updateUserPhone(userId: number, phoneNumber: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({
        phoneNumber: phoneNumber,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    
    return user;
  }

  async verify2FACode(userId: number, code: string): Promise<boolean> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    
    if (!user || !user.twoFactorVerificationCode || !user.twoFactorCodeExpires) {
      return false;
    }
    
    // Check if code is expired
    if (new Date() > user.twoFactorCodeExpires) {
      return false;
    }
    
    // Check if code matches
    return user.twoFactorVerificationCode === code;
  }
  
  async getUser2FASecret(userId: number): Promise<string | null> {
    const [user] = await db
      .select({ twoFactorSecret: users.twoFactorSecret })
      .from(users)
      .where(eq(users.id, userId));
    
    return user?.twoFactorSecret || null;
  }
  
  async verifyUser2FA(userId: number, token: string): Promise<boolean> {
    const secret = await this.getUser2FASecret(userId);
    if (!secret) return false;
    
    const speakeasy = require('speakeasy');
    return speakeasy.totp.verify({
      secret: secret,
      encoding: 'base32',
      token: token,
      window: 1
    });
  }
  
  // Helpdesk methods
  async createHelpdeskTicket(ticket: any): Promise<any> {
    const [newTicket] = await db
      .insert(helpdeskTickets)
      .values(ticket)
      .returning();
    
    return newTicket;
  }
  
  async getHelpdeskTickets(organizationId?: number): Promise<any[]> {
    const query = db
      .select({
        id: helpdeskTickets.id,
        title: helpdeskTickets.title,
        description: helpdeskTickets.description,
        priority: helpdeskTickets.priority,
        status: helpdeskTickets.status,
        category: helpdeskTickets.category,
        organizationId: helpdeskTickets.organizationId,
        createdAt: helpdeskTickets.createdAt,
        resolvedAt: helpdeskTickets.resolvedAt,
        organization: {
          id: organizations.id,
          name: organizations.name
        }
      })
      .from(helpdeskTickets)
      .leftJoin(organizations, eq(helpdeskTickets.organizationId, organizations.id))
      .orderBy(desc(helpdeskTickets.createdAt));
    
    if (organizationId !== undefined) {
      query.where(eq(helpdeskTickets.organizationId, organizationId));
    }
    
    return await query;
  }
  
  async getHelpdeskTicket(id: number): Promise<any> {
    const [ticket] = await db
      .select()
      .from(helpdeskTickets)
      .where(eq(helpdeskTickets.id, id));
    
    return ticket;
  }
  
  async updateHelpdeskTicket(id: number, updates: any): Promise<any> {
    const [ticket] = await db
      .update(helpdeskTickets)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(helpdeskTickets.id, id))
      .returning();
    
    return ticket;
  }
  
  async createHelpdeskMessage(message: any): Promise<any> {
    const [newMessage] = await db
      .insert(helpdeskMessages)
      .values(message)
      .returning();
    
    return newMessage;
  }
  
  async getHelpdeskMessages(ticketId: number): Promise<any[]> {
    return await db
      .select()
      .from(helpdeskMessages)
      .where(eq(helpdeskMessages.ticketId, ticketId))
      .orderBy(asc(helpdeskMessages.createdAt));
  }
  
  // Newsletter methods
  async createNewsletterCampaign(campaign: { title: string; subject: string; content: string; targetOrganizations?: number[]; createdBySuperAdmin: number }): Promise<any> {
    const [newCampaign] = await db
      .insert(newsletterCampaigns)
      .values(campaign)
      .returning();
    
    return newCampaign;
  }
  
  async getNewsletterCampaigns(): Promise<any[]> {
    return await db
      .select()
      .from(newsletterCampaigns)
      .orderBy(desc(newsletterCampaigns.createdAt));
  }
  
  async markNewsletterSent(campaignId: number): Promise<void> {
    await db
      .update(newsletterCampaigns)
      .set({ sentAt: new Date() })
      .where(eq(newsletterCampaigns.id, campaignId));
  }

  async getClients(organizationId: number): Promise<Client[]> {
    return await db.select().from(clients).where(eq(clients.organizationId, organizationId));
  }

  async getClient(id: number, organizationId: number): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(and(eq(clients.id, id), eq(clients.organizationId, organizationId)));
    return client || undefined;
  }

  async getClientWithPets(id: number, organizationId: number): Promise<ClientWithPets | undefined> {
    const client = await this.getClient(id, organizationId);
    if (!client) return undefined;
    
    const clientPets = await this.getPetsByClientId(id, organizationId);
    return { ...client, pets: clientPets };
  }

  async createClient(insertClient: InsertClient): Promise<Client> {
    const [client] = await db
      .insert(clients)
      .values(insertClient)
      .returning();
    return client;
  }

  async updateClient(id: number, updateData: Partial<InsertClient>, organizationId: number): Promise<Client | undefined> {
    const [client] = await db
      .update(clients)
      .set(updateData)
      .where(and(eq(clients.id, id), eq(clients.organizationId, organizationId)))
      .returning();
    return client || undefined;
  }

  async deleteClient(id: number, organizationId: number): Promise<boolean> {
    const result = await db.delete(clients).where(and(eq(clients.id, id), eq(clients.organizationId, organizationId)));
    return (result.rowCount || 0) > 0;
  }

  async getPets(organizationId: number): Promise<Pet[]> {
    return await db.select().from(pets).where(eq(pets.organizationId, organizationId));
  }

  async getPetsByClientId(clientId: number, organizationId: number): Promise<Pet[]> {
    return await db.select().from(pets).where(and(eq(pets.clientId, clientId), eq(pets.organizationId, organizationId)));
  }

  async getPet(id: number, organizationId: number): Promise<Pet | undefined> {
    const [pet] = await db.select().from(pets).where(and(eq(pets.id, id), eq(pets.organizationId, organizationId)));
    return pet || undefined;
  }

  async createPet(insertPet: InsertPet): Promise<Pet> {
    const [pet] = await db
      .insert(pets)
      .values(insertPet)
      .returning();
    return pet;
  }

  async updatePet(id: number, updateData: Partial<InsertPet>, organizationId: number): Promise<Pet | undefined> {
    const [pet] = await db
      .update(pets)
      .set(updateData)
      .where(and(eq(pets.id, id), eq(pets.organizationId, organizationId)))
      .returning();
    return pet || undefined;
  }

  async deletePet(id: number, organizationId: number): Promise<boolean> {
    const result = await db.delete(pets).where(and(eq(pets.id, id), eq(pets.organizationId, organizationId)));
    return (result.rowCount || 0) > 0;
  }

  async transferPetOwnership(petId: number, newClientId: number, organizationId: number): Promise<Pet | undefined> {
    // Verify that both the pet and new client exist and belong to the same organization
    const pet = await this.getPet(petId, organizationId);
    if (!pet) {
      throw new Error("Pet not found");
    }

    const newClient = await this.getClient(newClientId, organizationId);
    if (!newClient) {
      throw new Error("New client not found");
    }

    // Update the pet's clientId to the new owner
    const [updatedPet] = await db
      .update(pets)
      .set({ clientId: newClientId })
      .where(and(eq(pets.id, petId), eq(pets.organizationId, organizationId)))
      .returning();

    return updatedPet || undefined;
  }

  async getAppointments(organizationId: number, locationId?: number): Promise<AppointmentWithDetails[]> {
    try {
      // Get appointments from database directly - minimal query to avoid Drizzle issues
      const appointmentsOnly = await db.select().from(appointments)
        .where(locationId 
          ? and(eq(appointments.organizationId, organizationId), eq(appointments.locationId, locationId))
          : eq(appointments.organizationId, organizationId)
        );

      // Get related data separately to avoid complex joins
      const clientIds = [...new Set(appointmentsOnly.map(a => a.clientId).filter(Boolean))];
      const petIds = [...new Set(appointmentsOnly.map(a => a.petId).filter(Boolean))];
      const locationIds = [...new Set(appointmentsOnly.map(a => a.locationId))];

      // Fetch related data in parallel
      const [clientsData, petsData, locationsData] = await Promise.all([
        clientIds.length > 0 ? db.select().from(clients).where(inArray(clients.id, clientIds)) : [],
        petIds.length > 0 ? db.select().from(pets).where(inArray(pets.id, petIds)) : [],
        locationIds.length > 0 ? db.select().from(locations).where(inArray(locations.id, locationIds)) : []
      ]);

      // Create lookup maps
      const clientsMap = new Map(clientsData.map(c => [c.id, c]));
      const petsMap = new Map(petsData.map(p => [p.id, p]));
      const locationsMap = new Map(locationsData.map(l => [l.id, l]));

      // Combine the data
      return appointmentsOnly.map(appointment => ({
        ...appointment,
        client: appointment.clientId ? clientsMap.get(appointment.clientId) || null : null,
        pet: appointment.petId ? petsMap.get(appointment.petId) || null : null,
        location: locationsMap.get(appointment.locationId) || null
      }));
    } catch (error) {
      console.error("Error in getAppointments:", error);
      return []; // Return empty array instead of throwing to prevent complete failure
    }
  }

  async getAppointment(id: number, organizationId: number): Promise<AppointmentWithDetails | undefined> {
    const result = await db
      .select({
        appointment: appointments,
        client: clients,
        pet: pets,
        location: locations,
      })
      .from(appointments)
      .leftJoin(clients, eq(appointments.clientId, clients.id))
      .leftJoin(pets, eq(appointments.petId, pets.id))
      .innerJoin(locations, eq(appointments.locationId, locations.id))
      .where(and(eq(appointments.id, id), eq(appointments.organizationId, organizationId)));
    
    if (result.length === 0) return undefined;
    
    const row = result[0];
    return {
      ...row.appointment,
      client: row.client,
      pet: row.pet,
      location: row.location,
    };
  }

  async getAppointmentsByDate(date: string, organizationId: number, locationId?: number): Promise<AppointmentWithDetails[]> {
    let whereConditions = [
      eq(appointments.date, date),
      eq(appointments.organizationId, organizationId)
    ];
    
    if (locationId) {
      whereConditions.push(eq(appointments.locationId, locationId));
    }
    
    const result = await db
      .select({
        appointment: appointments,
        client: clients,
        pet: pets,
        location: locations,
      })
      .from(appointments)
      .leftJoin(clients, eq(appointments.clientId, clients.id))
      .leftJoin(pets, eq(appointments.petId, pets.id))
      .innerJoin(locations, eq(appointments.locationId, locations.id))
      .where(and(...whereConditions));
    
    return result.map(row => ({
      ...row.appointment,
      client: row.client,
      pet: row.pet,
      location: row.location,
    }));
  }

  async getAppointmentsByClientId(clientId: number, organizationId: number): Promise<AppointmentWithDetails[]> {
    const result = await db
      .select({
        appointment: appointments,
        client: clients,
        pet: pets,
        location: locations,
      })
      .from(appointments)
      .innerJoin(clients, eq(appointments.clientId, clients.id))
      .innerJoin(pets, eq(appointments.petId, pets.id))
      .innerJoin(locations, eq(appointments.locationId, locations.id))
      .where(and(eq(appointments.clientId, clientId), eq(appointments.organizationId, organizationId)));
    
    return result.map(row => ({
      ...row.appointment,
      client: row.client,
      pet: row.pet,
      location: row.location,
    }));
  }

  async getPetAppointmentHistory(petId: number, organizationId: number): Promise<AppointmentWithDetails[]> {
    const result = await db
      .select({
        appointment: appointments,
        client: clients,
        pet: pets,
        location: locations,
      })
      .from(appointments)
      .leftJoin(clients, eq(appointments.clientId, clients.id))
      .leftJoin(pets, eq(appointments.petId, pets.id))
      .innerJoin(locations, eq(appointments.locationId, locations.id))
      .where(
        and(
          eq(appointments.petId, petId),
          eq(appointments.organizationId, organizationId),
          // Get completed appointments with notes or service notes for history
          eq(appointments.status, "completed")
        )
      )
      .orderBy(desc(appointments.date), desc(appointments.time));

    return result.map(row => ({
      ...row.appointment,
      client: row.client,
      pet: row.pet,
      location: row.location,
    }));
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<AppointmentWithDetails> {
    const [appointment] = await db
      .insert(appointments)
      .values(insertAppointment)
      .returning();
    
    const result = await this.getAppointment(appointment.id, insertAppointment.organizationId);
    if (!result) {
      throw new Error("Failed to retrieve created appointment");
    }
    return result;
  }

  async updateAppointment(id: number, updateData: Partial<InsertAppointment>, organizationId: number): Promise<AppointmentWithDetails | undefined> {
    const [appointment] = await db
      .update(appointments)
      .set(updateData)
      .where(eq(appointments.id, id))
      .returning();
    
    if (!appointment) return undefined;
    
    return await this.getAppointment(id, organizationId);
  }

  async deleteAppointment(id: number, organizationId: number): Promise<boolean> {
    // First, check if this is a recurring appointment
    const appointmentToDelete = await db.select()
      .from(appointments)
      .where(and(eq(appointments.id, id), eq(appointments.organizationId, organizationId)))
      .limit(1);

    if (appointmentToDelete.length === 0) {
      return false; // Appointment not found
    }

    const appointment = appointmentToDelete[0];
    
    // Check if this is a recurring appointment by looking for "Recurring Schedule ID:" in notes
    const isRecurring = appointment.notes?.includes('Recurring Schedule ID:');
    
    if (isRecurring) {
      // Extract the recurring schedule ID from the notes
      const match = appointment.notes?.match(/Recurring Schedule ID: (\d+)/);
      if (match) {
        const recurringScheduleId = parseInt(match[1]);
        console.log(`Deleting recurring appointment ${id} and disabling recurring schedule ${recurringScheduleId}`);
        
        // Deactivate the recurring schedule to prevent recreation
        await db.update(recurringAppointments)
          .set({ 
            isActive: false, 
            updatedAt: new Date() 
          })
          .where(eq(recurringAppointments.id, recurringScheduleId));
        
        console.log(`Deactivated recurring schedule ${recurringScheduleId}`);
      }
    }
    
    // Delete the appointment
    const result = await db.delete(appointments).where(and(eq(appointments.id, id), eq(appointments.organizationId, organizationId)));
    return (result.rowCount || 0) > 0;
  }

  async deleteAppointmentsByRecurringScheduleId(recurringScheduleId: number, organizationId: number): Promise<number> {
    // Delete appointments by recurringScheduleId column first
    const resultByColumn = await db.delete(appointments)
      .where(and(
        eq(appointments.organizationId, organizationId),
        eq(appointments.recurringScheduleId, recurringScheduleId)
      ));
    
    // Also delete appointments that have the recurring schedule ID in notes (for backwards compatibility)
    const resultByNotes = await db.delete(appointments)
      .where(and(
        eq(appointments.organizationId, organizationId),
        like(appointments.notes, `%Recurring Schedule ID: ${recurringScheduleId}%`)
      ));
    
    const totalDeleted = (resultByColumn.rowCount || 0) + (resultByNotes.rowCount || 0);
    console.log(`Deleted ${totalDeleted} appointments for recurring schedule ${recurringScheduleId} (${resultByColumn.rowCount || 0} by column, ${resultByNotes.rowCount || 0} by notes)`);
    
    return totalDeleted;
  }

  async checkInAppointment(id: number, checkInData?: {
    notes?: string;
    healthNotes?: string;
    emergencyContact?: string;
  }, organizationId?: number): Promise<AppointmentWithDetails | undefined> {
    const updateData: any = {
      status: "checked-in",
      checkedInAt: new Date(),
      updatedAt: new Date()
    };
    
    if (checkInData?.notes) {
      updateData.notes = checkInData.notes;
    }
    
    if (checkInData?.healthNotes) {
      updateData.healthNotes = checkInData.healthNotes;
    }
    
    if (checkInData?.emergencyContact) {
      updateData.emergencyContact = checkInData.emergencyContact;
    }

    const [appointment] = await db
      .update(appointments)
      .set(updateData)
      .where(eq(appointments.id, id))
      .returning();
    
    if (!appointment) return undefined;

    // Update client's special notes if health notes or general notes are provided
    if (appointment.clientId && (checkInData?.healthNotes || checkInData?.notes)) {
      const currentClient = await db.select().from(clients).where(eq(clients.id, appointment.clientId)).limit(1);
      if (currentClient[0]) {
        const existingNotes = currentClient[0].specialNotes || '';
        const currentDate = new Date().toLocaleDateString();
        
        let newNotesToAdd: string[] = [];
        
        if (checkInData.healthNotes) {
          newNotesToAdd.push(`[${currentDate} Check-in Health Notes]: ${checkInData.healthNotes}`);
        }
        
        if (checkInData.notes) {
          newNotesToAdd.push(`[${currentDate} Check-in Notes]: ${checkInData.notes}`);
        }
        
        const updatedNotes = existingNotes 
          ? `${existingNotes}\n${newNotesToAdd.join('\n')}`
          : newNotesToAdd.join('\n');
        
        await db
          .update(clients)
          .set({ 
            specialNotes: updatedNotes,
            updatedAt: new Date()
          })
          .where(eq(clients.id, appointment.clientId));
      }
    }
    
    return await this.getAppointment(id, organizationId || appointment.organizationId);
  }

  async checkOutAppointment(id: number, data: {
    serviceNotes?: string;
    serviceFee?: string;
    taxAmount?: string;
    tipAmount?: string;
    otherFees?: string;
    totalAmount?: string;
    paymentMethod?: string;
    paymentStatus?: string;
  }, organizationId?: number): Promise<AppointmentWithDetails | undefined> {
    const updateData: any = {
      status: "completed",
      checkedOutAt: new Date(),
      updatedAt: new Date(),
      ...data
    };

    const [appointment] = await db
      .update(appointments)
      .set(updateData)
      .where(eq(appointments.id, id))
      .returning();
    
    if (!appointment) return undefined;

    // Update client's special notes if service notes are provided
    if (appointment.clientId && data.serviceNotes) {
      const currentClient = await db.select().from(clients).where(eq(clients.id, appointment.clientId)).limit(1);
      if (currentClient[0]) {
        const existingNotes = currentClient[0].specialNotes || '';
        const currentDate = new Date().toLocaleDateString();
        
        const serviceNoteEntry = `[${currentDate} Service Notes]: ${data.serviceNotes}`;
        
        const updatedNotes = existingNotes 
          ? `${existingNotes}\n${serviceNoteEntry}`
          : serviceNoteEntry;
        
        await db
          .update(clients)
          .set({ 
            specialNotes: updatedNotes,
            updatedAt: new Date()
          })
          .where(eq(clients.id, appointment.clientId));
      }
    }
    
    return await this.getAppointment(id, organizationId || appointment.organizationId);
  }

  async acknowledgeLateAppointment(id: number, type: 'late' | 'no-show', userId: number, organizationId?: number): Promise<AppointmentWithDetails | undefined> {
    const updateData: any = {
      updatedAt: new Date(),
      lateAcknowledgedAt: new Date(),
      lateAcknowledgedBy: userId,
    };

    if (type === 'late') {
      updateData.isLate = true;
      updateData.status = 'late';
    } else {
      updateData.status = 'no-show';
    }

    const [appointment] = await db
      .update(appointments)
      .set(updateData)
      .where(eq(appointments.id, id))
      .returning();
    
    if (!appointment) return undefined;
    
    return await this.getAppointment(id, organizationId || appointment.organizationId);
  }

  async appendClientSpecialNotes(clientId: number, notes: string, organizationId: number): Promise<void> {
    const [currentClient] = await db.select().from(clients).where(
      and(eq(clients.id, clientId), eq(clients.organizationId, organizationId))
    ).limit(1);
    
    if (currentClient) {
      const existingNotes = currentClient.specialNotes || '';
      const updatedNotes = existingNotes 
        ? `${existingNotes}\n${notes}`
        : notes;
      
      await db
        .update(clients)
        .set({ 
          specialNotes: updatedNotes,
          updatedAt: new Date()
        })
        .where(and(eq(clients.id, clientId), eq(clients.organizationId, organizationId)));
    }
  }

  async appendPetSpecialNotes(petId: number, notes: string, organizationId: number): Promise<void> {
    const [currentPet] = await db.select().from(pets).where(
      and(eq(pets.id, petId), eq(pets.organizationId, organizationId))
    ).limit(1);
    
    if (currentPet) {
      const existingNotes = currentPet.specialNotes || '';
      const updatedNotes = existingNotes 
        ? `${existingNotes}\n${notes}`
        : notes;
      
      await db
        .update(pets)
        .set({ 
          specialNotes: updatedNotes,
          updatedAt: new Date()
        })
        .where(and(eq(pets.id, petId), eq(pets.organizationId, organizationId)));
    }
  }

  async updateAppointmentStatus(id: number, status: string, organizationId: number): Promise<AppointmentWithDetails | undefined> {
    const updateData: any = {
      status,
      updatedAt: new Date()
    };

    // Set timestamps based on status
    if (status === "checked-in") {
      const existing = await this.getAppointment(id, organizationId);
      if (!existing?.checkedInAt) {
        updateData.checkedInAt = new Date();
      }
    } else if (status === "in-progress") {
      // Keep existing check-in time, no checkout time yet
    } else if (status === "completed") {
      updateData.checkedOutAt = new Date();
    }

    const [appointment] = await db
      .update(appointments)
      .set(updateData)
      .where(eq(appointments.id, id))
      .returning();
    
    if (!appointment) return undefined;
    
    return await this.getAppointment(id, organizationId);
  }

  // Users & Authentication
  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserById(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserWithRoles(id: number): Promise<UserWithRoles | undefined> {
    const result = await db
      .select({
        user: users,
        userRole: userRoles,
        role: roles,
      })
      .from(users)
      .leftJoin(userRoles, eq(users.id, userRoles.userId))
      .leftJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(users.id, id));

    if (result.length === 0) return undefined;

    const user = result[0].user;
    const userRolesData = result
      .filter(r => r.userRole && r.role)
      .map(r => ({ ...r.userRole!, role: r.role! }));

    return { ...user, userRoles: userRolesData };
  }

  async getUsers(organizationId: number): Promise<User[]> {
    return await db.select().from(users).where(eq(users.organizationId, organizationId));
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await this.hashPassword(insertUser.password);
    const [user] = await db
      .insert(users)
      .values({ ...insertUser, password: hashedPassword })
      .returning();
    return user;
  }

  async updateUser(id: number, updateData: Partial<InsertUser>): Promise<User | undefined> {
    if (updateData.password) {
      updateData.password = await this.hashPassword(updateData.password);
    }
    
    // Remove any timestamp fields from updateData to avoid conflicts
    const { createdAt, updatedAt, ...cleanUpdateData } = updateData;
    
    const [user] = await db
      .update(users)
      .set({
        ...cleanUpdateData,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async updateUserTheme(id: number, themePreference: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({
        themePreference,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async deleteUser(id: number, organizationId: number): Promise<boolean> {
    const result = await db.delete(users).where(and(eq(users.id, id), eq(users.organizationId, organizationId)));
    return (result.rowCount || 0) > 0;
  }

  async verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
  }

  // Roles & Permissions
  async getRoles(organizationId: number): Promise<Role[]> {
    return await db.select().from(roles).where(eq(roles.organizationId, organizationId));
  }

  async getRole(id: number, organizationId: number): Promise<Role | undefined> {
    const [role] = await db.select().from(roles).where(and(eq(roles.id, id), eq(roles.organizationId, organizationId)));
    return role || undefined;
  }

  async createRole(insertRole: InsertRole): Promise<Role> {
    const [role] = await db
      .insert(roles)
      .values(insertRole)
      .returning();
    return role;
  }

  async updateRole(id: number, updateData: Partial<InsertRole>, organizationId: number): Promise<Role | undefined> {
    const [role] = await db
      .update(roles)
      .set(updateData)
      .where(and(eq(roles.id, id), eq(roles.organizationId, organizationId)))
      .returning();
    return role || undefined;
  }

  async deleteRole(id: number, organizationId: number): Promise<boolean> {
    const result = await db.delete(roles).where(and(eq(roles.id, id), eq(roles.organizationId, organizationId)));
    return (result.rowCount || 0) > 0;
  }

  async assignRoleToUser(userId: number, roleId: number): Promise<UserRole> {
    const [userRole] = await db
      .insert(userRoles)
      .values({ userId, roleId })
      .returning();
    return userRole;
  }

  async removeRoleFromUser(userId: number, roleId: number): Promise<boolean> {
    const result = await db
      .delete(userRoles)
      .where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, roleId)));
    return (result.rowCount || 0) > 0;
  }

  async getUserPermissions(userId: number): Promise<Permissions> {
    const userWithRoles = await this.getUserWithRoles(userId);
    
    // All authenticated users get calendar, appointments, clients, and pets access by default
    const defaultPermissions: Permissions = {
      clients: { view: true, create: true, edit: true, delete: false },
      pets: { view: true, create: true, edit: true, delete: false },
      appointments: { view: true, create: true, edit: true, delete: true },
      reports: { view: false, create: false, edit: false, delete: false },
      users: { view: false, create: false, edit: false, delete: false },
      settings: { view: false, edit: false }
    };

    if (!userWithRoles || !userWithRoles.userRoles.length) {
      return defaultPermissions;
    }

    // Merge permissions from all roles
    const mergedPermissions = { ...defaultPermissions };
    for (const userRole of userWithRoles.userRoles) {
      const rolePermissions = userRole.role.permissions as Permissions;
      Object.keys(mergedPermissions).forEach(key => {
        const section = key as keyof Permissions;
        Object.keys(mergedPermissions[section]).forEach(permission => {
          if (rolePermissions[section]?.[permission as keyof typeof rolePermissions[typeof section]]) {
            (mergedPermissions[section] as any)[permission] = true;
          }
        });
      });
    }

    return mergedPermissions;
  }

  // Reports
  async getReports(): Promise<ReportWithCreator[]> {
    const result = await db
      .select({
        report: reports,
        createdBy: users,
      })
      .from(reports)
      .innerJoin(users, eq(reports.createdBy, users.id));

    return result.map(row => ({
      ...row.report,
      createdByUser: row.createdBy,
    }));
  }

  async getReport(id: number): Promise<ReportWithCreator | undefined> {
    const result = await db
      .select({
        report: reports,
        createdBy: users,
      })
      .from(reports)
      .innerJoin(users, eq(reports.createdBy, users.id))
      .where(eq(reports.id, id));

    if (result.length === 0) return undefined;

    const row = result[0];
    return {
      ...row.report,
      createdBy: row.createdBy,
    };
  }

  async getReportsByUser(userId: number): Promise<ReportWithCreator[]> {
    const result = await db
      .select({
        report: reports,
        createdBy: users,
      })
      .from(reports)
      .innerJoin(users, eq(reports.createdBy, users.id))
      .where(eq(reports.createdBy, userId));

    return result.map(row => ({
      ...row.report,
      createdBy: row.createdBy,
    }));
  }

  async createReport(insertReport: InsertReport): Promise<Report> {
    const [report] = await db
      .insert(reports)
      .values(insertReport)
      .returning();
    return report;
  }

  async updateReport(id: number, updateData: Partial<InsertReport>): Promise<Report | undefined> {
    const [report] = await db
      .update(reports)
      .set(updateData)
      .where(eq(reports.id, id))
      .returning();
    return report || undefined;
  }

  async deleteReport(id: number): Promise<boolean> {
    const result = await db.delete(reports).where(eq(reports.id, id));
    return (result.rowCount || 0) > 0;
  }

  async executeReport(reportId: number): Promise<any[]> {
    const report = await this.getReport(reportId);
    if (!report) throw new Error("Report not found");

    return await this.generateReportData(
      report.filters,
      report.columns as string[],
      report.reportType
    );
  }

  async generateReportData(filters: any, columns: string[], reportType: string): Promise<any[]> {
    switch (reportType) {
      case 'appointments':
        return await this.generateAppointmentReport(filters, columns);
      case 'clients':
        return await this.generateClientReport(filters, columns);
      case 'revenue':
        return await this.generateRevenueReport(filters, columns);
      default:
        throw new Error(`Unsupported report type: ${reportType}`);
    }
  }

  private async generateAppointmentReport(filters: any, columns: string[]): Promise<any[]> {
    let query = db
      .select({
        id: appointments.id,
        date: appointments.date,
        time: appointments.time,
        type: appointments.type,
        status: appointments.status,
        price: appointments.price,
        duration: appointments.duration,
        notes: appointments.notes,
        clientName: clients.name,
        clientEmail: clients.email,
        clientPhone: clients.phone,
        petName: pets.name,
        petBreed: pets.breed,
        petAge: pets.age,
        createdAt: appointments.createdAt,
        updatedAt: appointments.updatedAt,
      })
      .from(appointments)
      .innerJoin(clients, eq(appointments.clientId, clients.id))
      .innerJoin(pets, eq(appointments.petId, pets.id));

    // Apply filters
    if (filters?.dateFrom) {
      query = query.where(gte(appointments.date, filters.dateFrom));
    }
    if (filters?.dateTo) {
      query = query.where(lte(appointments.date, filters.dateTo));
    }
    if (filters?.status) {
      query = query.where(eq(appointments.status, filters.status));
    }
    if (filters?.type) {
      query = query.where(eq(appointments.type, filters.type));
    }

    const results = await query;
    
    // Filter columns if specified
    if (columns && columns.length > 0) {
      return results.map(row => {
        const filteredRow: any = {};
        columns.forEach(col => {
          if (row.hasOwnProperty(col)) {
            filteredRow[col] = (row as any)[col];
          }
        });
        return filteredRow;
      });
    }

    return results;
  }

  private async generateClientReport(filters: any, columns: string[]): Promise<any[]> {
    let query = db
      .select({
        id: clients.id,
        name: clients.name,
        email: clients.email,
        phone: clients.phone,
        address: clients.address,
        notes: clients.notes,
        petCount: sql<number>`COUNT(${pets.id})`,
        appointmentCount: sql<number>`COUNT(${appointments.id})`,
      })
      .from(clients)
      .leftJoin(pets, eq(clients.id, pets.clientId))
      .leftJoin(appointments, eq(clients.id, appointments.clientId))
      .groupBy(clients.id);

    if (filters?.search) {
      query = query.where(like(clients.name, `%${filters.search}%`));
    }

    const results = await query;
    
    if (columns && columns.length > 0) {
      return results.map(row => {
        const filteredRow: any = {};
        columns.forEach(col => {
          if (row.hasOwnProperty(col)) {
            filteredRow[col] = (row as any)[col];
          }
        });
        return filteredRow;
      });
    }

    return results;
  }

  private async generateRevenueReport(filters: any, columns: string[]): Promise<any[]> {
    let query = db
      .select({
        date: appointments.date,
        type: appointments.type,
        revenue: sql<number>`SUM(CAST(${appointments.price} AS DECIMAL))`,
        appointmentCount: sql<number>`COUNT(${appointments.id})`,
        avgPrice: sql<number>`AVG(CAST(${appointments.price} AS DECIMAL))`,
      })
      .from(appointments)
      .where(eq(appointments.status, 'completed'))
      .groupBy(appointments.date, appointments.type)
      .orderBy(desc(appointments.date));

    if (filters?.dateFrom) {
      query = query.where(gte(appointments.date, filters.dateFrom));
    }
    if (filters?.dateTo) {
      query = query.where(lte(appointments.date, filters.dateTo));
    }

    const results = await query;
    
    if (columns && columns.length > 0) {
      return results.map(row => {
        const filteredRow: any = {};
        columns.forEach(col => {
          if (row.hasOwnProperty(col)) {
            filteredRow[col] = (row as any)[col];
          }
        });
        return filteredRow;
      });
    }

    return results;
  }

  // Admin setup
  async initializeAdmin(): Promise<void> {
    // Check if admin user already exists
    const existingAdmin = await this.getUserByUsername('admin');
    if (existingAdmin) return;

    // Create admin role with full permissions
    const adminPermissions: Permissions = {
      clients: { view: true, create: true, edit: true, delete: true },
      pets: { view: true, create: true, edit: true, delete: true },
      appointments: { view: true, create: true, edit: true, delete: true },
      reports: { view: true, create: true, edit: true, delete: true },
      users: { view: true, create: true, edit: true, delete: true },
      settings: { view: true, edit: true }
    };

    // Check if admin role already exists
    let adminRole = await db.select().from(roles).where(eq(roles.name, 'Administrator')).limit(1);
    if (adminRole.length === 0) {
      const [createdRole] = await db.insert(roles).values({
        name: 'Administrator',
        description: 'Full system access',
        permissions: adminPermissions
      }).returning();
      adminRole = [createdRole];
    }

    // Create basic staff role
    const staffPermissions: Permissions = {
      clients: { view: true, create: true, edit: true, delete: false },
      pets: { view: true, create: true, edit: true, delete: false },
      appointments: { view: true, create: true, edit: true, delete: false },
      reports: { view: true, create: false, edit: false, delete: false },
      users: { view: false, create: false, edit: false, delete: false },
      settings: { view: false, edit: false }
    };

    let staffRole = await db.select().from(roles).where(eq(roles.name, 'Staff')).limit(1);
    if (staffRole.length === 0) {
      await db.insert(roles).values({
        name: 'Staff',
        description: 'Basic staff access',
        permissions: staffPermissions
      }).returning();
    }

    // Create admin user with simple credentials (user should change on first login)
    const adminUser = await this.createUser({
      username: 'admin',
      password: 'admin123',
      email: 'admin@example.com',
      firstName: 'System',
      lastName: 'Administrator',
      isActive: true
    });

    // Assign admin role to admin user
    const roleId = adminRole[0]?.id;
    if (roleId) {
      await this.assignRoleToUser(adminUser.id, roleId);
    }

    // Create a default location
    const existingLocation = await db.select().from(locations).limit(1);
    if (existingLocation.length === 0) {
      await db.insert(locations).values({
        name: 'Main Location',
        address: '',
        phone: '',
        email: '',
        isActive: true
      });
    }
  }

  // Tags
  async getTags(): Promise<Tag[]> {
    return await db.select().from(tags).orderBy(asc(tags.name));
  }

  async getTag(id: number): Promise<Tag | undefined> {
    const [tag] = await db.select().from(tags).where(eq(tags.id, id));
    return tag;
  }

  async createTag(insertTag: InsertTag): Promise<Tag> {
    const [tag] = await db.insert(tags).values(insertTag).returning();
    return tag;
  }

  async updateTag(id: number, updateData: Partial<InsertTag>): Promise<Tag | undefined> {
    const [tag] = await db
      .update(tags)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(tags.id, id))
      .returning();
    return tag;
  }

  async deleteTag(id: number, organizationId: number): Promise<boolean> {
    const result = await db.delete(tags).where(
      and(eq(tags.id, id), eq(tags.organizationId, organizationId))
    );
    return result.rowCount > 0;
  }

  // Tag associations
  async getClientTags(clientId: number): Promise<(ClientTag & { tag: Tag })[]> {
    return await db.select({
      id: clientTags.id,
      clientId: clientTags.clientId,
      tagId: clientTags.tagId,
      createdAt: clientTags.createdAt,
      tag: tags,
    }).from(clientTags)
      .innerJoin(tags, eq(clientTags.tagId, tags.id))
      .where(eq(clientTags.clientId, clientId));
  }

  async getAllClientTags(organizationId: number): Promise<(ClientTag & { tag: Tag })[]> {
    return await db.select({
      id: clientTags.id,
      clientId: clientTags.clientId,
      tagId: clientTags.tagId,
      createdAt: clientTags.createdAt,
      tag: tags,
    }).from(clientTags)
      .innerJoin(tags, eq(clientTags.tagId, tags.id))
      .where(eq(tags.organizationId, organizationId));
  }

  async getPetTags(petId: number): Promise<(PetTag & { tag: Tag })[]> {
    return await db.select({
      id: petTags.id,
      petId: petTags.petId,
      tagId: petTags.tagId,
      createdAt: petTags.createdAt,
      tag: tags,
    }).from(petTags)
      .innerJoin(tags, eq(petTags.tagId, tags.id))
      .where(eq(petTags.petId, petId));
  }

  async getAppointmentTags(appointmentId: number): Promise<(AppointmentTag & { tag: Tag })[]> {
    return await db.select({
      id: appointmentTags.id,
      appointmentId: appointmentTags.appointmentId,
      tagId: appointmentTags.tagId,
      createdAt: appointmentTags.createdAt,
      tag: tags,
    }).from(appointmentTags)
      .innerJoin(tags, eq(appointmentTags.tagId, tags.id))
      .where(eq(appointmentTags.appointmentId, appointmentId));
  }

  async addClientTag(clientId: number, tagId: number): Promise<ClientTag> {
    const [clientTag] = await db.insert(clientTags).values({ clientId, tagId }).returning();
    return clientTag;
  }

  async addPetTag(petId: number, tagId: number): Promise<PetTag> {
    const [petTag] = await db.insert(petTags).values({ petId, tagId }).returning();
    return petTag;
  }

  async addAppointmentTag(appointmentId: number, tagId: number): Promise<AppointmentTag> {
    const [appointmentTag] = await db.insert(appointmentTags).values({ appointmentId, tagId }).returning();
    return appointmentTag;
  }

  async removeClientTag(clientId: number, tagId: number): Promise<boolean> {
    const result = await db.delete(clientTags)
      .where(and(eq(clientTags.clientId, clientId), eq(clientTags.tagId, tagId)));
    return result.rowCount > 0;
  }

  async removePetTag(petId: number, tagId: number, organizationId: number): Promise<boolean> {
    // First verify the pet belongs to the organization
    const pet = await this.getPet(petId, organizationId);
    if (!pet) {
      return false;
    }
    
    const result = await db.delete(petTags)
      .where(and(eq(petTags.petId, petId), eq(petTags.tagId, tagId)));
    return result.rowCount > 0;
  }

  async removeAppointmentTag(appointmentId: number, tagId: number): Promise<boolean> {
    const result = await db.delete(appointmentTags)
      .where(and(eq(appointmentTags.appointmentId, appointmentId), eq(appointmentTags.tagId, tagId)));
    return result.rowCount > 0;
  }

  // Locations
  async getLocations(organizationId: number): Promise<Location[]> {
    return await db.select().from(locations).where(eq(locations.organizationId, organizationId));
  }

  async getLocation(id: number, organizationId: number): Promise<Location | undefined> {
    const [location] = await db.select().from(locations).where(and(eq(locations.id, id), eq(locations.organizationId, organizationId)));
    return location || undefined;
  }

  async createLocation(insertLocation: InsertLocation): Promise<Location> {
    const [location] = await db
      .insert(locations)
      .values(insertLocation)
      .returning();
    return location;
  }

  async updateLocation(id: number, updateData: Partial<InsertLocation>, organizationId: number): Promise<Location | undefined> {
    const [location] = await db
      .update(locations)
      .set(updateData)
      .where(and(eq(locations.id, id), eq(locations.organizationId, organizationId)))
      .returning();
    return location || undefined;
  }

  async deleteLocation(id: number, organizationId: number): Promise<boolean> {
    const result = await db.delete(locations).where(and(eq(locations.id, id), eq(locations.organizationId, organizationId)));
    return (result.rowCount || 0) > 0;
  }

  // Business hours and closures
  async getBusinessHours(organizationId?: number): Promise<BusinessHours[]> {
    if (organizationId) {
      return await db.select().from(businessHours).where(eq(businessHours.organizationId, organizationId)).orderBy(asc(businessHours.dayOfWeek));
    }
    return await db.select().from(businessHours).orderBy(asc(businessHours.dayOfWeek));
  }

  async updateBusinessHours(dayOfWeek: number, hours: Partial<InsertBusinessHours>, organizationId?: number): Promise<BusinessHours> {
    let query = db.select().from(businessHours).where(eq(businessHours.dayOfWeek, dayOfWeek));
    if (organizationId) {
      query = query.where(eq(businessHours.organizationId, organizationId));
    }
    const [existing] = await query;
    
    if (existing) {
      let updateQuery = db.update(businessHours)
        .set({ ...hours, updatedAt: new Date() })
        .where(eq(businessHours.dayOfWeek, dayOfWeek));
      if (organizationId) {
        updateQuery = updateQuery.where(eq(businessHours.organizationId, organizationId));
      }
      const [updated] = await updateQuery.returning();
      return updated;
    } else {
      const [created] = await db.insert(businessHours)
        .values({ dayOfWeek, ...hours })
        .returning();
      return created;
    }
  }

  async getClosureDates(organizationId?: number): Promise<ClosureDate[]> {
    if (organizationId) {
      return await db.select().from(closureDates).where(eq(closureDates.organizationId, organizationId)).orderBy(asc(closureDates.date));
    }
    return await db.select().from(closureDates).orderBy(asc(closureDates.date));
  }

  async createClosureDate(closure: InsertClosureDate): Promise<ClosureDate> {
    const [created] = await db.insert(closureDates)
      .values(closure)
      .returning();
    return created;
  }

  async deleteClosureDate(id: number, organizationId?: number): Promise<boolean> {
    try {
      let query = db.delete(closureDates).where(eq(closureDates.id, id));
      if (organizationId) {
        query = query.where(eq(closureDates.organizationId, organizationId));
      }
      const result = await query;
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error("Error deleting closure date:", error);
      return false;
    }
  }

  async isBusinessOpen(date: string, time?: string): Promise<boolean> {
    // Check if date is in closure dates
    const [closure] = await db.select().from(closureDates).where(eq(closureDates.date, date));
    if (closure) {
      return false;
    }

    // Check business hours for the day of week
    const dateObj = new Date(date);
    const dayOfWeek = dateObj.getDay(); // 0 = Sunday, 1 = Monday, etc.
    
    const [hours] = await db.select().from(businessHours).where(eq(businessHours.dayOfWeek, dayOfWeek));
    
    if (!hours || !hours.isOpen || !hours.openTime || !hours.closeTime) {
      return false;
    }

    // If specific time is provided, check if it's within business hours
    if (time) {
      return time >= hours.openTime && time <= hours.closeTime;
    }

    return true;
  }

  // User Quick Actions
  async getUserQuickActions(userId: number): Promise<UserQuickAction[]> {
    try {
      return await db
        .select()
        .from(userQuickActions)
        .where(eq(userQuickActions.userId, userId))
        .orderBy(userQuickActions.order);
    } catch (error) {
      console.error("Error fetching user quick actions:", error);
      return [];
    }
  }

  async createUserQuickAction(insertQuickAction: InsertUserQuickAction): Promise<UserQuickAction> {
    const [quickAction] = await db
      .insert(userQuickActions)
      .values(insertQuickAction)
      .returning();
    return quickAction;
  }

  async updateUserQuickAction(id: number, updateData: Partial<InsertUserQuickAction>): Promise<UserQuickAction | undefined> {
    const [quickAction] = await db
      .update(userQuickActions)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(userQuickActions.id, id))
      .returning();
    return quickAction;
  }

  async deleteUserQuickAction(id: number): Promise<boolean> {
    try {
      await db.delete(userQuickActions).where(eq(userQuickActions.id, id));
      return true;
    } catch (error) {
      console.error("Error deleting quick action:", error);
      return false;
    }
  }

  async reorderUserQuickActions(userId: number, actionIds: number[]): Promise<boolean> {
    try {
      // Update the order of each quick action
      for (let i = 0; i < actionIds.length; i++) {
        await db
          .update(userQuickActions)
          .set({ order: i, updatedAt: new Date() })
          .where(
            and(
              eq(userQuickActions.id, actionIds[i]),
              eq(userQuickActions.userId, userId)
            )
          );
      }
      return true;
    } catch (error) {
      console.error("Error reordering quick actions:", error);
      return false;
    }
  }

  // Periodic Reports (End of Day/Week)
  async getPeriodicReports(reportType?: string, organizationId?: number): Promise<PeriodicReport[]> {
    try {
      let query = db.select().from(periodicReports);
      
      const conditions = [];
      if (reportType) {
        conditions.push(eq(periodicReports.reportType, reportType));
      }
      if (organizationId) {
        conditions.push(eq(periodicReports.organizationId, organizationId));
      }
      
      if (conditions.length > 0) {
        query = query.where(and(...conditions));
      }
      
      return await query.orderBy(desc(periodicReports.reportDate));
    } catch (error) {
      console.error("Error fetching periodic reports:", error);
      return [];
    }
  }

  async getPeriodicReport(id: number): Promise<PeriodicReport | undefined> {
    try {
      const [report] = await db
        .select()
        .from(periodicReports)
        .where(eq(periodicReports.id, id));
      return report;
    } catch (error) {
      console.error("Error fetching periodic report:", error);
      return undefined;
    }
  }

  async getPeriodicReportByDate(reportType: string, date: string, organizationId?: number): Promise<PeriodicReport | undefined> {
    try {
      let whereCondition = and(
        eq(periodicReports.reportType, reportType),
        eq(periodicReports.reportDate, date)
      );
      
      if (organizationId) {
        whereCondition = and(
          whereCondition,
          eq(periodicReports.organizationId, organizationId)
        );
      }
      
      const [report] = await db
        .select()
        .from(periodicReports)
        .where(whereCondition);
      return report;
    } catch (error) {
      console.error("Error fetching periodic report by date:", error);
      return undefined;
    }
  }

  async createPeriodicReport(insertReport: InsertPeriodicReport): Promise<PeriodicReport> {
    const [report] = await db
      .insert(periodicReports)
      .values(insertReport)
      .returning();
    return report;
  }

  async updatePeriodicReport(id: number, updateData: Partial<InsertPeriodicReport>): Promise<PeriodicReport | undefined> {
    try {
      const [report] = await db
        .update(periodicReports)
        .set({ ...updateData, updatedAt: new Date() })
        .where(eq(periodicReports.id, id))
        .returning();
      return report;
    } catch (error) {
      console.error("Error updating periodic report:", error);
      return undefined;
    }
  }

  async deletePeriodicReport(id: number): Promise<boolean> {
    try {
      await db.delete(periodicReports).where(eq(periodicReports.id, id));
      return true;
    } catch (error) {
      console.error("Error deleting periodic report:", error);
      return false;
    }
  }

  async generateEndOfDayReport(date: string, userId?: number, organizationId?: number): Promise<PeriodicReport> {
    try {
      // Check if report already exists for this date and organization
      const existingReport = await this.getPeriodicReportByDate('end_of_day', date, organizationId);
      if (existingReport) {
        return existingReport;
      }

      // Get appointments for the day
      const dayAppointments = await this.getAppointmentsByDate(date, organizationId);
      
      // Calculate metrics
      const totalAppointments = dayAppointments.length;
      const completedAppointments = dayAppointments.filter(a => a.status === 'completed').length;
      const cancelledAppointments = dayAppointments.filter(a => a.status === 'cancelled').length;
      const noShowAppointments = dayAppointments.filter(a => a.status === 'no_show').length;
      
      // Calculate revenue
      const completedAppts = dayAppointments.filter(a => a.status === 'completed' && a.totalAmount);
      const totalRevenue = completedAppts.reduce((sum, a) => sum + parseFloat(a.totalAmount || '0'), 0);
      const groomingRevenue = completedAppts
        .filter(a => a.serviceType === 'grooming')
        .reduce((sum, a) => sum + parseFloat(a.totalAmount || '0'), 0);
      const boardingRevenue = completedAppts
        .filter(a => a.serviceType === 'boarding')
        .reduce((sum, a) => sum + parseFloat(a.totalAmount || '0'), 0);

      // Get all clients and filter by date in JavaScript to avoid SQL issues
      const allClients = await db.select().from(clients)
        .where(eq(clients.organizationId, organizationId));
      const newClientsToday = allClients.filter(client => {
        if (!client.createdAt) return false;
        const clientDate = new Date(client.createdAt).toISOString().split('T')[0];
        return clientDate === date;
      });

      // Create the report
      const reportData: InsertPeriodicReport = {
        reportType: 'end_of_day',
        reportDate: date,
        organizationId: organizationId,
        totalAppointments,
        completedAppointments,
        cancelledAppointments,
        noShowAppointments,
        totalRevenue: totalRevenue.toFixed(2),
        groomingRevenue: groomingRevenue.toFixed(2),
        boardingRevenue: boardingRevenue.toFixed(2),
        newClients: newClientsToday.length,
        isAutoGenerated: true,
        createdBy: userId,
      };

      return await this.createPeriodicReport(reportData);
    } catch (error) {
      console.error("Error generating end of day report:", error);
      throw error;
    }
  }

  async generateEndOfWeekReport(weekStartDate: string, weekEndDate: string, userId?: number, organizationId?: number): Promise<PeriodicReport> {
    try {
      // Check if report already exists for this week
      const existingReport = await db
        .select()
        .from(periodicReports)
        .where(
          and(
            eq(periodicReports.reportType, 'end_of_week'),
            eq(periodicReports.weekStartDate, weekStartDate),
            eq(periodicReports.weekEndDate, weekEndDate)
          )
        );
      
      if (existingReport.length > 0) {
        return existingReport[0];
      }

      // Get all appointments and filter by date range in JavaScript
      const allAppointments = await db
        .select()
        .from(appointments)
        .innerJoin(clients, eq(appointments.clientId, clients.id))
        .innerJoin(pets, eq(appointments.petId, pets.id))
        .innerJoin(locations, eq(appointments.locationId, locations.id));

      const weekAppointments = allAppointments.filter(a => {
        if (!a.appointments.appointmentDate) return false;
        try {
          const appointmentDate = new Date(a.appointments.appointmentDate).toISOString().split('T')[0];
          return appointmentDate >= weekStartDate && appointmentDate <= weekEndDate;
        } catch (error) {
          console.error('Invalid appointment date:', a.appointments.appointmentDate);
          return false;
        }
      });

      // Calculate metrics
      const totalAppointments = weekAppointments.length;
      const completedAppointments = weekAppointments.filter(a => a.appointments.status === 'completed').length;
      const cancelledAppointments = weekAppointments.filter(a => a.appointments.status === 'cancelled').length;
      const noShowAppointments = weekAppointments.filter(a => a.appointments.status === 'no_show').length;
      
      // Calculate revenue
      const completedAppts = weekAppointments.filter(a => 
        a.appointments.status === 'completed' && a.appointments.totalAmount
      );
      const totalRevenue = completedAppts.reduce((sum, a) => sum + parseFloat(a.appointments.totalAmount || '0'), 0);
      const groomingRevenue = completedAppts
        .filter(a => a.appointments.serviceType === 'grooming')
        .reduce((sum, a) => sum + parseFloat(a.appointments.totalAmount || '0'), 0);
      const boardingRevenue = completedAppts
        .filter(a => a.appointments.serviceType === 'boarding')
        .reduce((sum, a) => sum + parseFloat(a.appointments.totalAmount || '0'), 0);

      // Get all clients and filter by date range in JavaScript
      const allClients = await db.select().from(clients);
      const newClientsThisWeek = allClients.filter(client => {
        if (!client.createdAt) return false;
        try {
          const clientDate = new Date(client.createdAt).toISOString().split('T')[0];
          return clientDate >= weekStartDate && clientDate <= weekEndDate;
        } catch (error) {
          console.error('Invalid client date:', client.createdAt);
          return false;
        }
      });

      // Create the report
      const reportData: InsertPeriodicReport = {
        reportType: 'end_of_week',
        reportDate: weekEndDate, // Use end date as the primary date
        weekStartDate,
        weekEndDate,
        organizationId: 1, // Default organization ID
        totalAppointments,
        completedAppointments,
        cancelledAppointments,
        noShowAppointments,
        totalRevenue: totalRevenue.toFixed(2),
        groomingRevenue: groomingRevenue.toFixed(2),
        boardingRevenue: boardingRevenue.toFixed(2),
        newClients: newClientsThisWeek.length,
        isAutoGenerated: true,
        createdBy: userId,
      };

      return await this.createPeriodicReport(reportData);
    } catch (error) {
      console.error("Error generating end of week report:", error);
      throw error;
    }
  }

  async finalizePeriodicReport(id: number, userId: number): Promise<PeriodicReport | undefined> {
    try {
      const [report] = await db
        .update(periodicReports)
        .set({
          isFinalized: true,
          finalizedBy: userId,
          finalizedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(periodicReports.id, id))
        .returning();
      return report;
    } catch (error) {
      console.error("Error finalizing periodic report:", error);
      return undefined;
    }
  }

  // 2FA Methods
  async updateUser2FA(userId: number, secret: string, enabled: boolean, backupCodes: string[], method?: string): Promise<void> {
    await db.update(users).set({
      twoFactorSecret: secret,
      twoFactorEnabled: enabled,
      twoFactorBackupCodes: backupCodes,
      twoFactorMethod: method,
      updatedAt: new Date(),
    }).where(eq(users.id, userId));
  }

  // Ticket System Implementation
  async createTicket(ticket: any): Promise<any> {
    const [newTicket] = await db
      .insert(tickets)
      .values(ticket)
      .returning();
    return newTicket;
  }

  async getTickets(organizationId: number): Promise<any[]> {
    return await db
      .select()
      .from(tickets)
      .where(eq(tickets.organizationId, organizationId))
      .orderBy(desc(tickets.createdAt));
  }

  async getTicket(id: number, organizationId: number): Promise<any> {
    const [ticket] = await db
      .select()
      .from(tickets)
      .where(and(eq(tickets.id, id), eq(tickets.organizationId, organizationId)));
    return ticket;
  }

  async updateTicket(id: number, updates: any, organizationId: number): Promise<any> {
    const [ticket] = await db
      .update(tickets)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(tickets.id, id), eq(tickets.organizationId, organizationId)))
      .returning();
    return ticket;
  }

  async createTicketResponse(response: any): Promise<any> {
    const [newResponse] = await db
      .insert(ticketResponses)
      .values(response)
      .returning();
    return newResponse;
  }

  async getTicketResponses(ticketId: number): Promise<any[]> {
    return await db
      .select()
      .from(ticketResponses)
      .where(eq(ticketResponses.ticketId, ticketId))
      .orderBy(asc(ticketResponses.createdAt));
  }

  // Notifications System
  async createNotification(notification: any): Promise<any> {
    const [newNotification] = await db
      .insert(notifications)
      .values(notification)
      .returning();
    return newNotification;
  }

  async getNotifications(userId?: number, organizationId?: number): Promise<any[]> {
    let conditions = [];
    
    if (userId) {
      conditions.push(eq(notifications.userId, userId));
    }
    
    if (organizationId) {
      conditions.push(eq(notifications.organizationId, organizationId));
    }
    
    let query = db.select().from(notifications);
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    return await query.orderBy(desc(notifications.createdAt));
  }

  async markNotificationRead(id: number): Promise<void> {
    await db
      .update(notifications)
      .set({ read: true })
      .where(eq(notifications.id, id));
  }

  async getUnreadNotificationsCount(userId?: number, organizationId?: number): Promise<number> {
    let conditions = [eq(notifications.read, false)];
    
    if (userId) {
      conditions.push(eq(notifications.userId, userId));
    }
    
    if (organizationId) {
      conditions.push(eq(notifications.organizationId, organizationId));
    }
    
    const query = db
      .select({ count: sql<number>`COUNT(*)` })
      .from(notifications)
      .where(and(...conditions));
    
    const [result] = await query;
    return result.count;
  }

  // Enhanced Helpdesk for Super Admin
  async createHelpdeskTicket(ticket: any): Promise<any> {
    const [newTicket] = await db
      .insert(helpdeskTickets)
      .values(ticket)
      .returning();
    return newTicket;
  }

  async getHelpdeskTickets(organizationId?: number): Promise<any[]> {
    let query = db
      .select({
        ticket: helpdeskTickets,
        organization: organizations,
        user: users,
      })
      .from(helpdeskTickets)
      .leftJoin(organizations, eq(helpdeskTickets.organizationId, organizations.id))
      .leftJoin(users, eq(helpdeskTickets.userId, users.id));
    
    if (organizationId) {
      query = query.where(eq(helpdeskTickets.organizationId, organizationId));
    }
    
    const results = await query.orderBy(desc(helpdeskTickets.createdAt));
    
    return results.map(row => ({
      ...row.ticket,
      organization: row.organization,
      user: row.user,
    }));
  }

  async getHelpdeskTicket(id: number): Promise<any> {
    const [result] = await db
      .select({
        ticket: helpdeskTickets,
        organization: organizations,
        user: users,
      })
      .from(helpdeskTickets)
      .leftJoin(organizations, eq(helpdeskTickets.organizationId, organizations.id))
      .leftJoin(users, eq(helpdeskTickets.userId, users.id))
      .where(eq(helpdeskTickets.id, id));
    
    if (!result) return null;
    
    return {
      ...result.ticket,
      organization: result.organization,
      user: result.user,
    };
  }

  async updateHelpdeskTicket(id: number, updates: any): Promise<any> {
    const [ticket] = await db
      .update(helpdeskTickets)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(helpdeskTickets.id, id))
      .returning();
    return ticket;
  }

  async createHelpdeskMessage(message: any): Promise<any> {
    const [newMessage] = await db
      .insert(helpdeskMessages)
      .values(message)
      .returning();
    return newMessage;
  }

  async getHelpdeskMessages(ticketId: number): Promise<any[]> {
    return await db
      .select({
        message: helpdeskMessages,
        user: users,
        superAdmin: superAdmins,
      })
      .from(helpdeskMessages)
      .leftJoin(users, eq(helpdeskMessages.userId, users.id))
      .leftJoin(superAdmins, eq(helpdeskMessages.superAdminId, superAdmins.id))
      .where(eq(helpdeskMessages.ticketId, ticketId))
      .orderBy(asc(helpdeskMessages.createdAt));
  }



  async getOrganizationStats(): Promise<any> {
    const [totalOrgs] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(organizations);
    
    const [activeOrgs] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(organizations)
      .where(eq(organizations.subscriptionStatus, 'active'));
    
    const [trialOrgs] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(organizations)
      .where(eq(organizations.subscriptionStatus, 'trial'));
    
    const [openTickets] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(helpdeskTickets)
      .where(eq(helpdeskTickets.status, 'open'));
    
    return {
      totalOrganizations: totalOrgs.count,
      activeOrganizations: activeOrgs.count,
      trialOrganizations: trialOrgs.count,
      openTickets: openTickets.count,
    };
  }

  // Business settings
  async getBusinessSettings(organizationId: number): Promise<any> {
    // For now, return default settings since we don't have a business settings table
    // In a real implementation, you would query from a businessSettings table
    return {
      businessName: "",
      businessPhone: "",
      businessEmail: "",
      businessAddress: "",
      businessDescription: "",
      defaultAppointmentDuration: "60",
      weekendScheduling: true,
      autoConfirmAppointments: false,
      requireClientConfirmation: true,
      defaultServiceType: "grooming",
      timeZone: "America/New_York",
    };
  }

  async updateBusinessSettings(organizationId: number, settings: any): Promise<any> {
    // For now, just return the settings since we don't have a business settings table
    // In a real implementation, you would update a businessSettings table
    return { ...settings, organizationId };
  }

  async updateOrganizationBusinessInfo(organizationId: number, businessInfo: {
    name?: string;
    phone?: string;
    address?: string;
    email?: string;
    website?: string;
  }): Promise<Organization | undefined> {
    console.log("Storage: Updating organization", organizationId, "with data:", businessInfo);
    
    const updateData: any = {
      updatedAt: new Date(),
      ...businessInfo
    };

    console.log("Storage: Update data:", updateData);

    const [updatedOrganization] = await db
      .update(organizations)
      .set(updateData)
      .where(eq(organizations.id, organizationId))
      .returning();

    console.log("Storage: Updated organization result:", updatedOrganization);

    return updatedOrganization;
  }

  async updateOrganizationSettings(organizationId: number, settings: any): Promise<Organization | undefined> {
    const [updatedOrganization] = await db
      .update(organizations)
      .set({ settings, updatedAt: new Date() })
      .where(eq(organizations.id, organizationId))
      .returning();
    return updatedOrganization;
  }

  // Custom Breeds
  async getCustomBreeds(organizationId: number): Promise<CustomBreed[]> {
    try {
      const breeds = await db
        .select()
        .from(customBreeds)
        .where(eq(customBreeds.organizationId, organizationId))
        .orderBy(asc(customBreeds.name));
      return breeds;
    } catch (error) {
      console.error("Error fetching custom breeds:", error);
      return [];
    }
  }

  async createCustomBreed(breed: InsertCustomBreed): Promise<CustomBreed> {
    try {
      const [newBreed] = await db
        .insert(customBreeds)
        .values(breed)
        .returning();
      return newBreed;
    } catch (error) {
      console.error("Error creating custom breed:", error);
      throw error;
    }
  }

  async deleteCustomBreed(id: number, organizationId: number): Promise<boolean> {
    try {
      const result = await db
        .delete(customBreeds)
        .where(and(
          eq(customBreeds.id, id),
          eq(customBreeds.organizationId, organizationId)
        ));
      return result.rowCount > 0;
    } catch (error) {
      console.error("Error deleting custom breed:", error);
      return false;
    }
  }

  // Service Templates
  async getServiceTemplates(organizationId: number): Promise<ServiceTemplate[]> {
    return await db.select().from(serviceTemplates)
      .where(eq(serviceTemplates.organizationId, organizationId))
      .orderBy(asc(serviceTemplates.name));
  }

  async createServiceTemplate(data: InsertServiceTemplate): Promise<ServiceTemplate> {
    const [template] = await db.insert(serviceTemplates).values(data).returning();
    return template;
  }

  async updateServiceTemplate(id: number, organizationId: number, data: Partial<InsertServiceTemplate>): Promise<ServiceTemplate> {
    const [template] = await db.update(serviceTemplates)
      .set(data)
      .where(and(eq(serviceTemplates.id, id), eq(serviceTemplates.organizationId, organizationId)))
      .returning();
    return template;
  }

  async deleteServiceTemplate(id: number, organizationId: number): Promise<void> {
    await db.delete(serviceTemplates)
      .where(and(eq(serviceTemplates.id, id), eq(serviceTemplates.organizationId, organizationId)));
  }

  // Waitlist
  async getWaitlist(organizationId: number): Promise<Waitlist[]> {
    return await db.select().from(waitlist)
      .where(eq(waitlist.organizationId, organizationId))
      .orderBy(desc(waitlist.createdAt));
  }

  async createWaitlistEntry(data: InsertWaitlist): Promise<Waitlist> {
    const [entry] = await db.insert(waitlist).values(data).returning();
    return entry;
  }

  async updateWaitlistEntry(id: number, organizationId: number, data: Partial<InsertWaitlist>): Promise<Waitlist> {
    const [entry] = await db.update(waitlist)
      .set(data)
      .where(and(eq(waitlist.id, id), eq(waitlist.organizationId, organizationId)))
      .returning();
    return entry;
  }

  async deleteWaitlistEntry(id: number, organizationId: number): Promise<void> {
    await db.delete(waitlist)
      .where(and(eq(waitlist.id, id), eq(waitlist.organizationId, organizationId)));
  }

  // Recurring Appointments
  async getRecurringAppointments(organizationId: number): Promise<RecurringAppointment[]> {
    return await db.select().from(recurringAppointments)
      .where(eq(recurringAppointments.organizationId, organizationId))
      .orderBy(asc(recurringAppointments.nextScheduledDate));
  }

  async createRecurringAppointment(data: InsertRecurringAppointment): Promise<RecurringAppointment> {
    const [appointment] = await db.insert(recurringAppointments).values(data).returning();
    return appointment;
  }

  async updateRecurringAppointment(id: number, organizationId: number, data: Partial<InsertRecurringAppointment>): Promise<RecurringAppointment> {
    const [appointment] = await db.update(recurringAppointments)
      .set(data)
      .where(and(eq(recurringAppointments.id, id), eq(recurringAppointments.organizationId, organizationId)))
      .returning();
    return appointment;
  }

  async deleteRecurringAppointment(id: number, organizationId: number): Promise<void> {
    await db.delete(recurringAppointments)
      .where(and(eq(recurringAppointments.id, id), eq(recurringAppointments.organizationId, organizationId)));
  }

  // Kennel Management
  async getKennels(organizationId: number, locationId?: number): Promise<Kennel[]> {
    let whereConditions = [
      eq(kennels.organizationId, organizationId),
      eq(kennels.isActive, true)
    ];
    
    if (locationId) {
      whereConditions.push(eq(kennels.locationId, locationId));
    }
    
    return await db.select().from(kennels)
      .where(and(...whereConditions))
      .orderBy(asc(kennels.kennelNumber));
  }

  async getKennel(id: number, organizationId: number): Promise<Kennel | undefined> {
    const [kennel] = await db.select().from(kennels)
      .where(and(eq(kennels.id, id), eq(kennels.organizationId, organizationId)));
    return kennel;
  }

  async createKennel(kennel: InsertKennel): Promise<Kennel> {
    const [newKennel] = await db.insert(kennels).values(kennel).returning();
    return newKennel;
  }

  async updateKennel(id: number, kennel: Partial<InsertKennel>, organizationId: number): Promise<Kennel | undefined> {
    const [updatedKennel] = await db.update(kennels)
      .set({ ...kennel, updatedAt: new Date() })
      .where(and(eq(kennels.id, id), eq(kennels.organizationId, organizationId)))
      .returning();
    return updatedKennel;
  }

  async deleteKennel(id: number, organizationId: number): Promise<boolean> {
    try {
      await db.update(kennels)
        .set({ isActive: false, updatedAt: new Date() })
        .where(and(eq(kennels.id, id), eq(kennels.organizationId, organizationId)));
      return true;
    } catch (error) {
      console.error("Error deleting kennel:", error);
      return false;
    }
  }

  // Kennel Assignments
  async getKennelAssignments(organizationId: number, date?: string): Promise<(KennelAssignment & { kennel: Kennel; pet: Pet | null; client: Client | null })[]> {
    let query = db.select({
      ...kennelAssignments,
      kennel: kennels,
      pet: pets,
      client: clients,
    }).from(kennelAssignments)
      .innerJoin(kennels, eq(kennelAssignments.kennelId, kennels.id))
      .leftJoin(pets, eq(kennelAssignments.petId, pets.id))
      .leftJoin(clients, eq(pets.clientId, clients.id))
      .where(eq(kennelAssignments.organizationId, organizationId));

    if (date) {
      query = query.where(
        and(
          eq(kennelAssignments.organizationId, organizationId),
          lte(kennelAssignments.startDate, date),
          gte(kennelAssignments.endDate, date)
        )
      );
    }

    return await query.orderBy(asc(kennels.kennelNumber));
  }

  async getKennelAssignment(id: number, organizationId: number): Promise<(KennelAssignment & { kennel: Kennel; pet: Pet | null; client: Client | null }) | undefined> {
    const [assignment] = await db.select({
      ...kennelAssignments,
      kennel: kennels,
      pet: pets,
      client: clients,
    }).from(kennelAssignments)
      .innerJoin(kennels, eq(kennelAssignments.kennelId, kennels.id))
      .leftJoin(pets, eq(kennelAssignments.petId, pets.id))
      .leftJoin(clients, eq(pets.clientId, clients.id))
      .where(and(eq(kennelAssignments.id, id), eq(kennelAssignments.organizationId, organizationId)));
    return assignment;
  }

  async createKennelAssignment(assignment: InsertKennelAssignment): Promise<KennelAssignment> {
    const [newAssignment] = await db.insert(kennelAssignments).values(assignment).returning();
    return newAssignment;
  }

  async updateKennelAssignment(id: number, assignment: Partial<InsertKennelAssignment>, organizationId: number): Promise<KennelAssignment | undefined> {
    const [updatedAssignment] = await db.update(kennelAssignments)
      .set({ ...assignment, updatedAt: new Date() })
      .where(and(eq(kennelAssignments.id, id), eq(kennelAssignments.organizationId, organizationId)))
      .returning();
    return updatedAssignment;
  }

  async deleteKennelAssignment(id: number, organizationId: number): Promise<boolean> {
    try {
      await db.delete(kennelAssignments)
        .where(and(eq(kennelAssignments.id, id), eq(kennelAssignments.organizationId, organizationId)));
      return true;
    } catch (error) {
      console.error("Error deleting kennel assignment:", error);
      return false;
    }
  }

  // Service Templates
  async getServiceTemplates(organizationId: number): Promise<ServiceTemplate[]> {
    return await db.select().from(serviceTemplates)
      .where(eq(serviceTemplates.organizationId, organizationId))
      .orderBy(asc(serviceTemplates.name));
  }

  async createServiceTemplate(data: InsertServiceTemplate): Promise<ServiceTemplate> {
    const [template] = await db.insert(serviceTemplates).values(data).returning();
    return template;
  }

  async updateServiceTemplate(id: number, organizationId: number, data: Partial<InsertServiceTemplate>): Promise<ServiceTemplate | undefined> {
    const [template] = await db.update(serviceTemplates)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(serviceTemplates.id, id), eq(serviceTemplates.organizationId, organizationId)))
      .returning();
    return template;
  }

  async deleteServiceTemplate(id: number, organizationId: number): Promise<boolean> {
    try {
      await db.delete(serviceTemplates)
        .where(and(eq(serviceTemplates.id, id), eq(serviceTemplates.organizationId, organizationId)));
      return true;
    } catch (error) {
      console.error("Error deleting service template:", error);
      return false;
    }
  }

  // Recurring Schedules (using recurringAppointments table)
  async getRecurringSchedules(organizationId: number): Promise<(RecurringAppointment & { client: Client; pet: Pet; location?: Location })[]> {
    return await db.select({
      id: recurringAppointments.id,
      organizationId: recurringAppointments.organizationId,
      clientId: recurringAppointments.clientId,
      petId: recurringAppointments.petId,
      locationId: recurringAppointments.locationId,
      serviceTemplateId: recurringAppointments.serviceTemplateId,
      frequency: recurringAppointments.frequency,
      dayOfWeek: recurringAppointments.dayOfWeek,
      preferredTime: recurringAppointments.preferredTime,
      startDate: recurringAppointments.startDate,
      endDate: recurringAppointments.endDate,
      isActive: recurringAppointments.isActive,
      nextScheduledDate: recurringAppointments.nextScheduledDate,
      autoBook: recurringAppointments.autoBook,
      lastBooked: recurringAppointments.lastBooked,
      createdAt: recurringAppointments.createdAt,
      client: clients,
      pet: pets,
      location: locations,
    }).from(recurringAppointments)
      .innerJoin(clients, eq(recurringAppointments.clientId, clients.id))
      .innerJoin(pets, eq(recurringAppointments.petId, pets.id))
      .leftJoin(locations, eq(recurringAppointments.locationId, locations.id))
      .where(eq(recurringAppointments.organizationId, organizationId))
      .orderBy(desc(recurringAppointments.createdAt));
  }

  async getRecurringScheduleById(id: number, organizationId: number): Promise<(RecurringAppointment & { client: Client; pet: Pet }) | undefined> {
    const [schedule] = await db.select({
      id: recurringAppointments.id,
      organizationId: recurringAppointments.organizationId,
      clientId: recurringAppointments.clientId,
      petId: recurringAppointments.petId,
      serviceTemplateId: recurringAppointments.serviceTemplateId,
      frequency: recurringAppointments.frequency,
      dayOfWeek: recurringAppointments.dayOfWeek,
      preferredTime: recurringAppointments.preferredTime,
      startDate: recurringAppointments.startDate,
      endDate: recurringAppointments.endDate,
      isActive: recurringAppointments.isActive,
      nextScheduledDate: recurringAppointments.nextScheduledDate,
      autoBook: recurringAppointments.autoBook,
      lastBooked: recurringAppointments.lastBooked,
      createdAt: recurringAppointments.createdAt,
      client: clients,
      pet: pets,
    }).from(recurringAppointments)
      .innerJoin(clients, eq(recurringAppointments.clientId, clients.id))
      .innerJoin(pets, eq(recurringAppointments.petId, pets.id))
      .where(and(
        eq(recurringAppointments.id, id),
        eq(recurringAppointments.organizationId, organizationId)
      ))
      .limit(1);
    
    return schedule || undefined;
  }

  async createRecurringSchedule(data: InsertRecurringAppointment): Promise<RecurringAppointment> {
    const [schedule] = await db.insert(recurringAppointments).values(data).returning();
    return schedule;
  }

  async updateRecurringSchedule(id: number, organizationId: number, data: Partial<InsertRecurringAppointment>): Promise<RecurringAppointment | undefined> {
    const [schedule] = await db.update(recurringAppointments)
      .set(data)
      .where(and(eq(recurringAppointments.id, id), eq(recurringAppointments.organizationId, organizationId)))
      .returning();
    return schedule;
  }

  async deleteRecurringSchedule(id: number, organizationId: number): Promise<boolean> {
    try {
      // Delete all related future appointments first
      await this.deleteFutureAppointmentsForSchedule(id, organizationId);
      
      // Delete the recurring schedule
      await db.delete(recurringAppointments)
        .where(and(eq(recurringAppointments.id, id), eq(recurringAppointments.organizationId, organizationId)));
      return true;
    } catch (error) {
      console.error("Error deleting recurring schedule:", error);
      return false;
    }
  }

  async stopRecurringSchedule(id: number, organizationId: number): Promise<boolean> {
    try {
      console.log(`🛑 Stopping recurring schedule ${id} for organization ${organizationId}`);
      
      // Set isActive to false
      await db.update(recurringAppointments)
        .set({ 
          isActive: false
        })
        .where(and(eq(recurringAppointments.id, id), eq(recurringAppointments.organizationId, organizationId)));
      
      // Delete all future appointments for this schedule
      await this.deleteFutureAppointmentsForSchedule(id, organizationId);
      
      console.log(`✅ Successfully stopped recurring schedule ${id}`);
      return true;
    } catch (error) {
      console.error("Error stopping recurring schedule:", error);
      return false;
    }
  }

  async deleteFutureAppointmentsForSchedule(recurringScheduleId: number, organizationId: number): Promise<number> {
    try {
      const today = new Date().toISOString().split('T')[0]; // Get today's date in YYYY-MM-DD format
      
      // Delete future appointments that belong to this recurring schedule
      // Use recurringScheduleId column for deterministic targeting
      const result = await db.delete(appointments)
        .where(and(
          eq(appointments.organizationId, organizationId),
          eq(appointments.recurringScheduleId, recurringScheduleId),
          sql`${appointments.date} IS NOT NULL AND ${appointments.date} >= ${today}` // Only delete future appointments with valid dates
        ));
      
      const deletedCount = result.rowCount || 0;
      console.log(`🗑️ Deleted ${deletedCount} future appointments for recurring schedule ${recurringScheduleId}`);
      return deletedCount;
    } catch (error) {
      console.error("Error deleting future appointments:", error);
      return 0;
    }
  }

  // Process recurring schedules and create appointments
  async processRecurringSchedules(organizationId?: number): Promise<{ created: number; updated: number }> {
    let created = 0;
    let updated = 0;

    console.log(`Processing recurring schedules${organizationId ? ` for organization ${organizationId}` : ' for all organizations'}...`);

    try {
      // Get active recurring schedules
      const whereClause = organizationId 
        ? and(eq(recurringAppointments.isActive, true), eq(recurringAppointments.organizationId, organizationId))
        : eq(recurringAppointments.isActive, true);

      const schedules = await db.select({
        id: recurringAppointments.id,
        organizationId: recurringAppointments.organizationId,
        clientId: recurringAppointments.clientId,
        petId: recurringAppointments.petId,
        locationId: recurringAppointments.locationId,
        serviceTemplateId: recurringAppointments.serviceTemplateId,
        frequency: recurringAppointments.frequency,
        dayOfWeek: recurringAppointments.dayOfWeek,
        preferredTime: recurringAppointments.preferredTime,
        startDate: recurringAppointments.startDate,
        endDate: recurringAppointments.endDate,
        isActive: recurringAppointments.isActive,
        nextScheduledDate: recurringAppointments.nextScheduledDate,
        autoBook: recurringAppointments.autoBook,
        lastBooked: recurringAppointments.lastBooked,
        createdAt: recurringAppointments.createdAt,
      }).from(recurringAppointments)
        .where(whereClause)
        .orderBy(recurringAppointments.startDate);

      const today = new Date();
      const lookAheadDays = 90; // Look ahead 90 days
      const endDate = new Date();
      endDate.setDate(today.getDate() + lookAheadDays);

      for (const schedule of schedules) {
        try {
          // Determine starting date for appointments
          let nextDate: Date | null = null;
          
          if (!schedule.lastBooked) {
            // First time processing - start from the schedule's start date
            nextDate = new Date(schedule.startDate + 'T00:00:00');
          } else {
            // Resume from where we left off
            const lastBookedDate = new Date(schedule.lastBooked + 'T00:00:00');
            nextDate = this.calculateNextBookingDate(schedule, lastBookedDate);
          }
          
          let scheduleUpdated = false;

          // Create appointments for the next 90 days
          while (nextDate && nextDate <= endDate) {
            // Check if schedule has an end date and we've passed it
            if (schedule.endDate && nextDate > new Date(schedule.endDate)) {
              break;
            }

            // Check if appointment already exists for this date using recurringScheduleId column
            const existingAppointment = await db.select({
              id: appointments.id,
            })
              .from(appointments)
              .where(and(
                eq(appointments.organizationId, schedule.organizationId),
                eq(appointments.recurringScheduleId, schedule.id),
                eq(appointments.date, this.formatDateForStorage(nextDate))
              ))
              .limit(1);

            if (existingAppointment.length === 0) {
              // Validate schedule has a location
              if (!schedule.locationId) {
                console.error(`Recurring schedule ${schedule.id} missing locationId, skipping...`);
                continue;
              }

              // Create new appointment with proper recurringScheduleId link
              const appointmentData = {
                organizationId: schedule.organizationId,
                clientId: schedule.clientId,
                petId: schedule.petId,
                locationId: schedule.locationId,
                recurringScheduleId: schedule.id, // Properly link to recurring schedule
                type: "grooming", // Default type - should be improved
                date: this.formatDateForStorage(nextDate),
                time: schedule.preferredTime || "10:00",
                duration: "60",
                status: "scheduled",
                notes: `🔄 Recurring appointment - ${schedule.frequency}`,
                price: "0.00",
                paymentMethod: null,
                paymentStatus: "pending",
                color: "#22c55e", // Green for recurring appointments
              };

              await db.insert(appointments).values(appointmentData);
              created++;

              // Update last booked date
              await db.update(recurringAppointments)
                .set({ 
                  lastBooked: new Date()
                })
                .where(eq(recurringAppointments.id, schedule.id));
              scheduleUpdated = true;
            }

            // Calculate next occurrence
            nextDate = this.calculateNextBookingDate(schedule, nextDate);
          }

          // Update next booking date if we made changes
          if (scheduleUpdated && nextDate) {
            await db.update(recurringAppointments)
              .set({ 
                nextScheduledDate: this.formatDateForStorage(nextDate)
              })
              .where(eq(recurringAppointments.id, schedule.id));
            updated++;
          }
        } catch (error) {
          console.error(`Error processing recurring schedule ${schedule.id}:`, error);
        }
      }
    } catch (error) {
      console.error("Error processing recurring schedules:", error);
    }

    return { created, updated };
  }

  // Recurring Appointment Overrides Implementation
  async getRecurringScheduleOverrides(recurringScheduleId: number, organizationId: number): Promise<RecurringAppointmentOverride[]> {
    return await db.select()
      .from(recurringAppointmentOverrides)
      .where(and(
        eq(recurringAppointmentOverrides.recurringScheduleId, recurringScheduleId),
        eq(recurringAppointmentOverrides.organizationId, organizationId)
      ))
      .orderBy(asc(recurringAppointmentOverrides.originalDate), asc(recurringAppointmentOverrides.originalTime));
  }

  async createRecurringScheduleOverride(data: InsertRecurringAppointmentOverride): Promise<RecurringAppointmentOverride> {
    const [override] = await db.insert(recurringAppointmentOverrides).values(data).returning();
    return override;
  }

  async updateRecurringScheduleOverride(id: number, organizationId: number, data: Partial<InsertRecurringAppointmentOverride>): Promise<RecurringAppointmentOverride | undefined> {
    const [override] = await db.update(recurringAppointmentOverrides)
      .set({ ...data, updatedAt: new Date() })
      .where(and(
        eq(recurringAppointmentOverrides.id, id),
        eq(recurringAppointmentOverrides.organizationId, organizationId)
      ))
      .returning();
    return override;
  }

  async deleteRecurringScheduleOverride(id: number, organizationId: number): Promise<boolean> {
    try {
      const result = await db.delete(recurringAppointmentOverrides)
        .where(and(
          eq(recurringAppointmentOverrides.id, id),
          eq(recurringAppointmentOverrides.organizationId, organizationId)
        ));
      return true;
    } catch (error) {
      console.error("Error deleting recurring schedule override:", error);
      return false;
    }
  }

  private calculateNextBookingDate(schedule: any, fromDate: Date): Date | null {
    const frequency = schedule.frequency;
    const nextDate = new Date(fromDate);
    
    switch (frequency) {
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
      case 'biweekly':
        nextDate.setDate(nextDate.getDate() + 14);
        break;
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
      case '6-weeks':
        nextDate.setDate(nextDate.getDate() + 42);
        break;
      case '8-weeks':
        nextDate.setDate(nextDate.getDate() + 56);
        break;
      default:
        return null;
    }

    // If dayOfWeek is specified, adjust to that day
    if (schedule.dayOfWeek !== null && schedule.dayOfWeek >= 0 && schedule.dayOfWeek <= 6) {
      const targetDay = schedule.dayOfWeek;
      const currentDay = nextDate.getDay();
      const daysToAdd = (targetDay - currentDay + 7) % 7;
      nextDate.setDate(nextDate.getDate() + daysToAdd);
    }

    return nextDate;
  }

  private formatDateForStorage(date: Date): string {
    // Format date as YYYY-MM-DD to avoid timezone issues
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Staff Management Implementation
  async getStaffMembers(organizationId: number): Promise<Staff[]> {
    return await db.select()
      .from(staff)
      .where(eq(staff.organizationId, organizationId))
      .orderBy(asc(staff.lastName), asc(staff.firstName));
  }

  async getStaffMemberById(id: number, organizationId: number): Promise<Staff | undefined> {
    const [member] = await db.select()
      .from(staff)
      .where(and(eq(staff.id, id), eq(staff.organizationId, organizationId)));
    return member;
  }

  async createStaffMember(data: InsertStaff): Promise<Staff> {
    const [member] = await db.insert(staff).values(data).returning();
    return member;
  }

  async updateStaffMember(id: number, data: Partial<InsertStaff>, organizationId: number): Promise<Staff | undefined> {
    const [member] = await db.update(staff)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(staff.id, id), eq(staff.organizationId, organizationId)))
      .returning();
    return member;
  }

  async deleteStaffMember(id: number, organizationId: number): Promise<boolean> {
    const result = await db.delete(staff)
      .where(and(eq(staff.id, id), eq(staff.organizationId, organizationId)));
    return true;
  }

  // Staff Time Off Requests Implementation
  async getStaffTimeOffRequests(organizationId: number, staffId?: number, status?: string): Promise<StaffTimeOffRequest[]> {
    console.log("[storage.getStaffTimeOffRequests] Query params:", { organizationId, staffId, status });
    
    const conditions = [eq(staffTimeOffRequests.organizationId, organizationId)];
    
    if (staffId) {
      conditions.push(eq(staffTimeOffRequests.staffId, staffId));
    }
    
    if (status) {
      conditions.push(eq(staffTimeOffRequests.status, status));
    }

    const results = await db.select()
      .from(staffTimeOffRequests)
      .where(and(...conditions))
      .orderBy(desc(staffTimeOffRequests.createdAt));
    
    console.log("[storage.getStaffTimeOffRequests] Returned:", results.length, "results");
    return results;
  }

  async getStaffTimeOffRequest(id: number, organizationId: number): Promise<StaffTimeOffRequest | undefined> {
    const [request] = await db.select()
      .from(staffTimeOffRequests)
      .where(and(
        eq(staffTimeOffRequests.id, id),
        eq(staffTimeOffRequests.organizationId, organizationId)
      ))
      .limit(1);
    return request;
  }

  async createStaffTimeOffRequest(data: InsertStaffTimeOffRequest): Promise<StaffTimeOffRequest> {
    const [request] = await db.insert(staffTimeOffRequests).values(data).returning();
    return request;
  }

  async updateStaffTimeOffRequest(id: number, data: Partial<InsertStaffTimeOffRequest>, organizationId: number): Promise<StaffTimeOffRequest | undefined> {
    const [request] = await db.update(staffTimeOffRequests)
      .set({ ...data, updatedAt: new Date() })
      .where(and(
        eq(staffTimeOffRequests.id, id),
        eq(staffTimeOffRequests.organizationId, organizationId)
      ))
      .returning();
    return request;
  }

  // Time Clock Implementation
  async getTimeClockEntries(organizationId: number, userId?: number, startDate?: Date, endDate?: Date): Promise<TimeClockEntry[]> {
    const conditions = [eq(timeClockEntries.organizationId, organizationId)];
    
    if (userId) {
      conditions.push(eq(timeClockEntries.userId, userId));
    }
    
    if (startDate) {
      conditions.push(gte(timeClockEntries.clockInTime, startDate));
    }
    
    if (endDate) {
      conditions.push(lte(timeClockEntries.clockInTime, endDate));
    }

    return await db.select()
      .from(timeClockEntries)
      .where(and(...conditions))
      .orderBy(desc(timeClockEntries.clockInTime));
  }

  async getActiveTimeClockEntry(organizationId: number, userId: number): Promise<TimeClockEntry | undefined> {
    const [entry] = await db.select()
      .from(timeClockEntries)
      .where(and(
        eq(timeClockEntries.organizationId, organizationId),
        eq(timeClockEntries.userId, userId),
        eq(timeClockEntries.status, "active")
      ))
      .orderBy(desc(timeClockEntries.clockInTime))
      .limit(1);
    return entry;
  }

  async createTimeClockEntry(data: InsertTimeClockEntry): Promise<TimeClockEntry> {
    const [entry] = await db.insert(timeClockEntries).values(data).returning();
    return entry;
  }

  async updateTimeClockEntry(id: number, data: Partial<InsertTimeClockEntry>, organizationId: number): Promise<TimeClockEntry | undefined> {
    const [entry] = await db.update(timeClockEntries)
      .set({ ...data, updatedAt: new Date() })
      .where(and(
        eq(timeClockEntries.id, id),
        eq(timeClockEntries.organizationId, organizationId)
      ))
      .returning();
    return entry;
  }

  // User Time Off Requests Implementation (uses staff time off table but links via userId)
  async getUserTimeOffRequests(organizationId: number, userId: number): Promise<StaffTimeOffRequest[]> {
    // Find the staff record linked to this user
    const [staffMember] = await db.select()
      .from(staff)
      .where(and(
        eq(staff.organizationId, organizationId),
        eq(staff.userId, userId)
      ));
    
    if (!staffMember) {
      return [];
    }
    
    return await db.select()
      .from(staffTimeOffRequests)
      .where(and(
        eq(staffTimeOffRequests.organizationId, organizationId),
        eq(staffTimeOffRequests.staffId, staffMember.id)
      ))
      .orderBy(desc(staffTimeOffRequests.createdAt));
  }

  async createUserTimeOffRequest(data: { organizationId: number; userId: number; startDate: string; endDate: string; reason: string; notes?: string }): Promise<StaffTimeOffRequest> {
    // Find the staff record linked to this user
    let [staffMember] = await db.select()
      .from(staff)
      .where(and(
        eq(staff.organizationId, data.organizationId),
        eq(staff.userId, data.userId)
      ));
    
    // If no staff record exists, create one from the user profile
    if (!staffMember) {
      const [user] = await db.select()
        .from(users)
        .where(eq(users.id, data.userId));
      
      if (!user) {
        throw new Error("User not found");
      }
      
      [staffMember] = await db.insert(staff)
        .values({
          organizationId: data.organizationId,
          firstName: user.firstName || user.username,
          lastName: user.lastName || "",
          email: user.email,
          userId: data.userId,
          isActive: true,
        })
        .returning();
    }
    
    const [request] = await db.insert(staffTimeOffRequests)
      .values({
        userId: data.userId,
        organizationId: data.organizationId,
        staffId: staffMember.id,
        startDate: data.startDate,
        endDate: data.endDate,
        reason: data.reason,
        notes: data.notes,
        status: "pending",
      })
      .returning();
    
    return request;
  }

  // Employee Benefits Implementation
  async getEmployeeBenefits(organizationId: number, userId: number): Promise<EmployeeBenefits | undefined> {
    const [result] = await db.select()
      .from(employeeBenefits)
      .where(and(
        eq(employeeBenefits.organizationId, organizationId),
        eq(employeeBenefits.userId, userId)
      ))
      .limit(1);
    return result;
  }

  async getAllEmployeeBenefits(organizationId: number): Promise<EmployeeBenefits[]> {
    return await db.select()
      .from(employeeBenefits)
      .where(eq(employeeBenefits.organizationId, organizationId))
      .orderBy(desc(employeeBenefits.createdAt));
  }

  async upsertEmployeeBenefits(data: InsertEmployeeBenefits): Promise<EmployeeBenefits> {
    const existing = await this.getEmployeeBenefits(data.organizationId, data.userId);
    if (existing) {
      const [updated] = await db.update(employeeBenefits)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(employeeBenefits.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(employeeBenefits)
      .values(data)
      .returning();
    return created;
  }

  // Sparky AI Assistant Implementation
  async getSparkyConversations(organizationId: number, userId: number): Promise<SparkyConversation[]> {
    return await db.select()
      .from(sparkyConversations)
      .where(and(
        eq(sparkyConversations.organizationId, organizationId),
        eq(sparkyConversations.userId, userId)
      ))
      .orderBy(desc(sparkyConversations.updatedAt));
  }

  async getSparkyConversation(id: number, organizationId: number): Promise<SparkyConversation | undefined> {
    const [conversation] = await db.select()
      .from(sparkyConversations)
      .where(and(
        eq(sparkyConversations.id, id),
        eq(sparkyConversations.organizationId, organizationId)
      ));
    return conversation;
  }

  async createSparkyConversation(data: InsertSparkyConversation): Promise<SparkyConversation> {
    const [conversation] = await db.insert(sparkyConversations)
      .values(data)
      .returning();
    return conversation;
  }

  async updateSparkyConversationTitle(id: number, title: string): Promise<SparkyConversation | undefined> {
    const [conversation] = await db.update(sparkyConversations)
      .set({ title, updatedAt: new Date() })
      .where(eq(sparkyConversations.id, id))
      .returning();
    return conversation;
  }

  async deleteSparkyConversation(id: number, organizationId: number): Promise<boolean> {
    await db.delete(sparkyMessages)
      .where(eq(sparkyMessages.conversationId, id));
    await db.delete(sparkyConversations)
      .where(and(
        eq(sparkyConversations.id, id),
        eq(sparkyConversations.organizationId, organizationId)
      ));
    return true;
  }

  async getSparkyMessages(conversationId: number): Promise<SparkyMessage[]> {
    return await db.select()
      .from(sparkyMessages)
      .where(eq(sparkyMessages.conversationId, conversationId))
      .orderBy(asc(sparkyMessages.createdAt));
  }

  async createSparkyMessage(data: InsertSparkyMessage): Promise<SparkyMessage> {
    const [message] = await db.insert(sparkyMessages)
      .values(data)
      .returning();
    
    // Update conversation's updatedAt timestamp
    await db.update(sparkyConversations)
      .set({ updatedAt: new Date() })
      .where(eq(sparkyConversations.id, data.conversationId));
    
    return message;
  }

  // Payments Implementation
  async getPayments(organizationId: number, startDate?: string, endDate?: string): Promise<Payment[]> {
    const conditions = [eq(payments.organizationId, organizationId)];
    
    if (startDate) {
      conditions.push(gte(payments.createdAt, new Date(startDate)));
    }
    
    if (endDate) {
      conditions.push(lte(payments.createdAt, new Date(endDate)));
    }

    return await db.select()
      .from(payments)
      .where(and(...conditions))
      .orderBy(desc(payments.createdAt));
  }

  // Mileage Tracking Implementation
  async getMileageEntries(organizationId: number, userId?: number, startDate?: string, endDate?: string): Promise<MileageEntry[]> {
    const conditions = [eq(mileageEntries.organizationId, organizationId)];
    if (userId) conditions.push(eq(mileageEntries.userId, userId));
    if (startDate) conditions.push(gte(mileageEntries.tripDate, startDate));
    if (endDate) conditions.push(lte(mileageEntries.tripDate, endDate));
    return await db.select().from(mileageEntries).where(and(...conditions)).orderBy(desc(mileageEntries.tripDate));
  }

  async getMileageEntry(id: number, organizationId: number): Promise<MileageEntry | undefined> {
    const [entry] = await db.select().from(mileageEntries).where(and(eq(mileageEntries.id, id), eq(mileageEntries.organizationId, organizationId)));
    return entry;
  }

  async createMileageEntry(data: InsertMileageEntry): Promise<MileageEntry> {
    const [entry] = await db.insert(mileageEntries).values(data).returning();
    return entry;
  }

  async updateMileageEntry(id: number, data: Partial<InsertMileageEntry>, organizationId: number): Promise<MileageEntry | undefined> {
    const [entry] = await db.update(mileageEntries).set({ ...data, updatedAt: new Date() }).where(and(eq(mileageEntries.id, id), eq(mileageEntries.organizationId, organizationId))).returning();
    return entry;
  }

  async deleteMileageEntry(id: number, organizationId: number): Promise<boolean> {
    const result = await db.delete(mileageEntries).where(and(eq(mileageEntries.id, id), eq(mileageEntries.organizationId, organizationId))).returning();
    return result.length > 0;
  }

  async getMileageRate(organizationId: number, userId: number): Promise<MileageRate | undefined> {
    const [rate] = await db.select().from(mileageRates).where(and(eq(mileageRates.organizationId, organizationId), eq(mileageRates.userId, userId)));
    return rate;
  }

  async upsertMileageRate(data: InsertMileageRate): Promise<MileageRate> {
    const existing = await this.getMileageRate(data.organizationId, data.userId);
    if (existing) {
      const [updated] = await db.update(mileageRates).set({ ...data, updatedAt: new Date() }).where(eq(mileageRates.id, existing.id)).returning();
      return updated;
    }
    const [created] = await db.insert(mileageRates).values(data).returning();
    return created;
  }

  async getAllMileageRates(organizationId: number): Promise<MileageRate[]> {
    return await db.select().from(mileageRates).where(eq(mileageRates.organizationId, organizationId));
  }

  async getTripCostSettings(organizationId: number): Promise<TripCostSettings | undefined> {
    const [result] = await db.select().from(tripCostSettings).where(eq(tripCostSettings.organizationId, organizationId)).limit(1);
    return result;
  }

  async upsertTripCostSettings(data: InsertTripCostSettings): Promise<TripCostSettings> {
    const existing = await this.getTripCostSettings(data.organizationId);
    if (existing) {
      const [updated] = await db.update(tripCostSettings).set({ ...data, updatedAt: new Date() }).where(eq(tripCostSettings.id, existing.id)).returning();
      return updated;
    }
    const [created] = await db.insert(tripCostSettings).values(data).returning();
    return created;
  }

  // Payroll Periods
  async getPayrollPeriods(organizationId: number, userId?: number, weekStart?: string, weekEnd?: string): Promise<PayrollPeriod[]> {
    const conditions = [eq(payrollPeriods.organizationId, organizationId)];
    if (userId) conditions.push(eq(payrollPeriods.userId, userId));
    if (weekStart) conditions.push(gte(payrollPeriods.weekStart, weekStart));
    if (weekEnd) conditions.push(lte(payrollPeriods.weekEnd, weekEnd));
    return await db.select().from(payrollPeriods).where(and(...conditions)).orderBy(desc(payrollPeriods.weekStart));
  }

  async getPayrollPeriod(id: number, organizationId: number): Promise<PayrollPeriod | undefined> {
    const [result] = await db.select().from(payrollPeriods).where(and(eq(payrollPeriods.id, id), eq(payrollPeriods.organizationId, organizationId))).limit(1);
    return result;
  }

  async getPayrollPeriodByWeek(organizationId: number, userId: number, weekStart: string): Promise<PayrollPeriod | undefined> {
    const [result] = await db.select().from(payrollPeriods).where(and(eq(payrollPeriods.organizationId, organizationId), eq(payrollPeriods.userId, userId), eq(payrollPeriods.weekStart, weekStart))).limit(1);
    return result;
  }

  async createPayrollPeriod(data: InsertPayrollPeriod): Promise<PayrollPeriod> {
    const [result] = await db.insert(payrollPeriods).values(data).returning();
    return result;
  }

  async updatePayrollPeriod(id: number, organizationId: number, data: Partial<InsertPayrollPeriod>): Promise<PayrollPeriod | undefined> {
    const [result] = await db.update(payrollPeriods).set({ ...data, updatedAt: new Date() }).where(and(eq(payrollPeriods.id, id), eq(payrollPeriods.organizationId, organizationId))).returning();
    return result;
  }

  async updateEmployeePayInfo(userId: number, organizationId: number, data: { wageType?: string; wageAmount?: string; commissionRate?: string; positionTitle?: string; employmentType?: string; hireDate?: string }): Promise<User | undefined> {
    const [result] = await db.update(users).set({ ...data, updatedAt: new Date() }).where(and(eq(users.id, userId), eq(users.organizationId, organizationId))).returning();
    return result;
  }

  // Invoices Implementation
  async getInvoices(organizationId: number, startDate?: string, endDate?: string): Promise<Invoice[]> {
    const conditions = [eq(invoices.organizationId, organizationId)];
    
    if (startDate) {
      conditions.push(gte(invoices.createdAt, new Date(startDate)));
    }
    
    if (endDate) {
      conditions.push(lte(invoices.createdAt, new Date(endDate)));
    }

    return await db.select()
      .from(invoices)
      .where(and(...conditions))
      .orderBy(desc(invoices.createdAt));
  }
}

export const storage = new DatabaseStorage();