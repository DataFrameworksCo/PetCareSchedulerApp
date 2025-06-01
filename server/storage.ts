import { clients, pets, appointments, type Client, type Pet, type Appointment, type InsertClient, type InsertPet, type InsertAppointment, type ClientWithPets, type AppointmentWithDetails } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  // Clients
  getClients(): Promise<Client[]>;
  getClient(id: number): Promise<Client | undefined>;
  getClientWithPets(id: number): Promise<ClientWithPets | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: number, client: Partial<InsertClient>): Promise<Client | undefined>;
  deleteClient(id: number): Promise<boolean>;

  // Pets
  getPets(): Promise<Pet[]>;
  getPetsByClientId(clientId: number): Promise<Pet[]>;
  getPet(id: number): Promise<Pet | undefined>;
  createPet(pet: InsertPet): Promise<Pet>;
  updatePet(id: number, pet: Partial<InsertPet>): Promise<Pet | undefined>;
  deletePet(id: number): Promise<boolean>;

  // Appointments
  getAppointments(): Promise<AppointmentWithDetails[]>;
  getAppointment(id: number): Promise<AppointmentWithDetails | undefined>;
  getAppointmentsByDate(date: string): Promise<AppointmentWithDetails[]>;
  getAppointmentsByClientId(clientId: number): Promise<AppointmentWithDetails[]>;
  createAppointment(appointment: InsertAppointment): Promise<AppointmentWithDetails>;
  updateAppointment(id: number, appointment: Partial<InsertAppointment>): Promise<AppointmentWithDetails | undefined>;
  deleteAppointment(id: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async getClients(): Promise<Client[]> {
    return await db.select().from(clients);
  }

  async getClient(id: number): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.id, id));
    return client || undefined;
  }

  async getClientWithPets(id: number): Promise<ClientWithPets | undefined> {
    const client = await this.getClient(id);
    if (!client) return undefined;
    
    const clientPets = await this.getPetsByClientId(id);
    return { ...client, pets: clientPets };
  }

  async createClient(insertClient: InsertClient): Promise<Client> {
    const [client] = await db
      .insert(clients)
      .values(insertClient)
      .returning();
    return client;
  }

  async updateClient(id: number, updateData: Partial<InsertClient>): Promise<Client | undefined> {
    const [client] = await db
      .update(clients)
      .set(updateData)
      .where(eq(clients.id, id))
      .returning();
    return client || undefined;
  }

  async deleteClient(id: number): Promise<boolean> {
    const result = await db.delete(clients).where(eq(clients.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getPets(): Promise<Pet[]> {
    return await db.select().from(pets);
  }

  async getPetsByClientId(clientId: number): Promise<Pet[]> {
    return await db.select().from(pets).where(eq(pets.clientId, clientId));
  }

  async getPet(id: number): Promise<Pet | undefined> {
    const [pet] = await db.select().from(pets).where(eq(pets.id, id));
    return pet || undefined;
  }

  async createPet(insertPet: InsertPet): Promise<Pet> {
    const [pet] = await db
      .insert(pets)
      .values(insertPet)
      .returning();
    return pet;
  }

  async updatePet(id: number, updateData: Partial<InsertPet>): Promise<Pet | undefined> {
    const [pet] = await db
      .update(pets)
      .set(updateData)
      .where(eq(pets.id, id))
      .returning();
    return pet || undefined;
  }

  async deletePet(id: number): Promise<boolean> {
    const result = await db.delete(pets).where(eq(pets.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getAppointments(): Promise<AppointmentWithDetails[]> {
    const result = await db
      .select({
        appointment: appointments,
        client: clients,
        pet: pets,
      })
      .from(appointments)
      .innerJoin(clients, eq(appointments.clientId, clients.id))
      .innerJoin(pets, eq(appointments.petId, pets.id));
    
    return result.map(row => ({
      ...row.appointment,
      client: row.client,
      pet: row.pet,
    }));
  }

  async getAppointment(id: number): Promise<AppointmentWithDetails | undefined> {
    const result = await db
      .select({
        appointment: appointments,
        client: clients,
        pet: pets,
      })
      .from(appointments)
      .innerJoin(clients, eq(appointments.clientId, clients.id))
      .innerJoin(pets, eq(appointments.petId, pets.id))
      .where(eq(appointments.id, id));
    
    if (result.length === 0) return undefined;
    
    const row = result[0];
    return {
      ...row.appointment,
      client: row.client,
      pet: row.pet,
    };
  }

  async getAppointmentsByDate(date: string): Promise<AppointmentWithDetails[]> {
    const result = await db
      .select({
        appointment: appointments,
        client: clients,
        pet: pets,
      })
      .from(appointments)
      .innerJoin(clients, eq(appointments.clientId, clients.id))
      .innerJoin(pets, eq(appointments.petId, pets.id))
      .where(eq(appointments.date, date));
    
    return result.map(row => ({
      ...row.appointment,
      client: row.client,
      pet: row.pet,
    }));
  }

  async getAppointmentsByClientId(clientId: number): Promise<AppointmentWithDetails[]> {
    const result = await db
      .select({
        appointment: appointments,
        client: clients,
        pet: pets,
      })
      .from(appointments)
      .innerJoin(clients, eq(appointments.clientId, clients.id))
      .innerJoin(pets, eq(appointments.petId, pets.id))
      .where(eq(appointments.clientId, clientId));
    
    return result.map(row => ({
      ...row.appointment,
      client: row.client,
      pet: row.pet,
    }));
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<AppointmentWithDetails> {
    const [appointment] = await db
      .insert(appointments)
      .values(insertAppointment)
      .returning();
    
    const result = await this.getAppointment(appointment.id);
    if (!result) {
      throw new Error("Failed to create appointment");
    }
    return result;
  }

  async updateAppointment(id: number, updateData: Partial<InsertAppointment>): Promise<AppointmentWithDetails | undefined> {
    const [appointment] = await db
      .update(appointments)
      .set(updateData)
      .where(eq(appointments.id, id))
      .returning();
    
    if (!appointment) return undefined;
    
    return await this.getAppointment(id);
  }

  async deleteAppointment(id: number): Promise<boolean> {
    const result = await db.delete(appointments).where(eq(appointments.id, id));
    return (result.rowCount || 0) > 0;
  }
}

export const storage = new DatabaseStorage();