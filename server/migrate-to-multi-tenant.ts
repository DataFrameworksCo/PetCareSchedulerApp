import { pool, db } from "./db";
import { organizations, users, roles, clients, pets, appointments, tags, locations, businessHours, closureDates, reports, periodicReports, userQuickActions, payments, invoices } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";

export async function migrateToMultiTenant() {
  console.log("Starting migration to multi-tenant architecture...");
  
  // 1. Create default organization for "Purrfectlea Pampered Pets"
  const [defaultOrg] = await db
    .insert(organizations)
    .values({
      name: "Purrfectlea Pampered Pets",
      slug: "purrfectlea-pampered-pets",
      adminUsername: "logan.donald",
      adminPassword: await bcrypt.hash("admin123", 10),
    })
    .returning();
  
  console.log("Created default organization:", defaultOrg.name);
  
  // 2. Update all existing records to belong to the default organization
  const organizationId = defaultOrg.id;
  
  // Update users
  await db.update(users)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update roles
  await db.update(roles)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update clients
  await db.update(clients)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update pets
  await db.update(pets)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update appointments
  await db.update(appointments)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update tags
  await db.update(tags)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update locations
  await db.update(locations)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update business hours
  await db.update(businessHours)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update closure dates
  await db.update(closureDates)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update reports
  await db.update(reports)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update periodic reports
  await db.update(periodicReports)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update user quick actions
  await db.update(userQuickActions)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update payments
  await db.update(payments)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  // Update invoices
  await db.update(invoices)
    .set({ organizationId })
    .where(sql`organization_id IS NULL`);
  
  console.log("Migration completed successfully!");
  console.log("Default organization ID:", organizationId);
  
  return defaultOrg;
}

// Run the migration if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  migrateToMultiTenant()
    .then(() => {
      console.log("Migration script completed successfully!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Migration failed:", error);
      process.exit(1);
    });
}