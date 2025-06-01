import { clients, pets, appointments, type Client, type Pet, type Appointment, type InsertClient, type InsertPet, type InsertAppointment, type ClientWithPets, type AppointmentWithDetails } from "@shared/schema";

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

export class MemStorage implements IStorage {
  private clients: Map<number, Client>;
  private pets: Map<number, Pet>;
  private appointments: Map<number, Appointment>;
  private currentClientId: number;
  private currentPetId: number;
  private currentAppointmentId: number;

  constructor() {
    this.clients = new Map();
    this.pets = new Map();
    this.appointments = new Map();
    this.currentClientId = 1;
    this.currentPetId = 1;
    this.currentAppointmentId = 1;

    // Start with empty data for fresh customer experience
  }

  private seedData() {
    // Add sample clients
    const client1: Client = {
      id: this.currentClientId++,
      name: "Sarah Johnson",
      email: "sarah.johnson@email.com",
      phone: "(555) 123-4567",
      address: "123 Main St, Anytown, ST 12345",
      notes: "Preferred customer, very punctual"
    };
    this.clients.set(client1.id, client1);

    const client2: Client = {
      id: this.currentClientId++,
      name: "Mike Chen",
      email: "mike.chen@email.com",
      phone: "(555) 987-6543",
      address: "456 Oak Ave, Somewhere, ST 67890",
      notes: "Has two dogs, prefers morning appointments"
    };
    this.clients.set(client2.id, client2);

    const client3: Client = {
      id: this.currentClientId++,
      name: "Emily Rodriguez",
      email: "emily.rodriguez@email.com",
      phone: "(555) 456-7890",
      address: "789 Pine Rd, Elsewhere, ST 13579",
      notes: "Pet has anxiety, needs gentle handling"
    };
    this.clients.set(client3.id, client3);

    // Add sample pets
    const pet1: Pet = {
      id: this.currentPetId++,
      clientId: 1,
      name: "Max",
      breed: "Golden Retriever",
      age: 5,
      weight: "70 lbs",
      specialNotes: "Very friendly, loves treats"
    };
    this.pets.set(pet1.id, pet1);

    const pet2: Pet = {
      id: this.currentPetId++,
      clientId: 2,
      name: "Luna",
      breed: "Border Collie",
      age: 3,
      weight: "45 lbs",
      specialNotes: "High energy, needs mental stimulation"
    };
    this.pets.set(pet2.id, pet2);

    const pet3: Pet = {
      id: this.currentPetId++,
      clientId: 3,
      name: "Bella",
      breed: "Poodle",
      age: 7,
      weight: "25 lbs",
      specialNotes: "Anxious, handle gently"
    };
    this.pets.set(pet3.id, pet3);

    // Add sample appointments for today
    const today = new Date().toISOString().split('T')[0];
    
    const appointment1: Appointment = {
      id: this.currentAppointmentId++,
      clientId: 1,
      petId: 1,
      type: "grooming",
      date: today,
      time: "09:00",
      duration: "2 hours",
      status: "scheduled",
      notes: "Full grooming package + nail trim",
      price: "$75"
    };
    this.appointments.set(appointment1.id, appointment1);

    const appointment2: Appointment = {
      id: this.currentAppointmentId++,
      clientId: 2,
      petId: 2,
      type: "boarding",
      date: today,
      time: "10:30",
      duration: "5 days",
      status: "scheduled",
      notes: "5-day boarding, special diet instructions",
      price: "$300"
    };
    this.appointments.set(appointment2.id, appointment2);

    const appointment3: Appointment = {
      id: this.currentAppointmentId++,
      clientId: 3,
      petId: 3,
      type: "grooming",
      date: today,
      time: "14:00",
      duration: "1.5 hours",
      status: "scheduled",
      notes: "Wash and cut, anxious pet - handle gently",
      price: "$60"
    };
    this.appointments.set(appointment3.id, appointment3);
  }

  // Client methods
  async getClients(): Promise<Client[]> {
    return Array.from(this.clients.values());
  }

  async getClient(id: number): Promise<Client | undefined> {
    return this.clients.get(id);
  }

  async getClientWithPets(id: number): Promise<ClientWithPets | undefined> {
    const client = this.clients.get(id);
    if (!client) return undefined;
    
    const pets = await this.getPetsByClientId(id);
    return { ...client, pets };
  }

  async createClient(insertClient: InsertClient): Promise<Client> {
    const id = this.currentClientId++;
    const client: Client = { ...insertClient, id };
    this.clients.set(id, client);
    return client;
  }

  async updateClient(id: number, updateData: Partial<InsertClient>): Promise<Client | undefined> {
    const client = this.clients.get(id);
    if (!client) return undefined;
    
    const updatedClient = { ...client, ...updateData };
    this.clients.set(id, updatedClient);
    return updatedClient;
  }

  async deleteClient(id: number): Promise<boolean> {
    return this.clients.delete(id);
  }

  // Pet methods
  async getPets(): Promise<Pet[]> {
    return Array.from(this.pets.values());
  }

  async getPetsByClientId(clientId: number): Promise<Pet[]> {
    return Array.from(this.pets.values()).filter(pet => pet.clientId === clientId);
  }

  async getPet(id: number): Promise<Pet | undefined> {
    return this.pets.get(id);
  }

  async createPet(insertPet: InsertPet): Promise<Pet> {
    const id = this.currentPetId++;
    const pet: Pet = { ...insertPet, id };
    this.pets.set(id, pet);
    return pet;
  }

  async updatePet(id: number, updateData: Partial<InsertPet>): Promise<Pet | undefined> {
    const pet = this.pets.get(id);
    if (!pet) return undefined;
    
    const updatedPet = { ...pet, ...updateData };
    this.pets.set(id, updatedPet);
    return updatedPet;
  }

  async deletePet(id: number): Promise<boolean> {
    return this.pets.delete(id);
  }

  // Appointment methods
  async getAppointments(): Promise<AppointmentWithDetails[]> {
    const appointments = Array.from(this.appointments.values());
    const result: AppointmentWithDetails[] = [];
    
    for (const appointment of appointments) {
      const client = this.clients.get(appointment.clientId);
      const pet = this.pets.get(appointment.petId);
      if (client && pet) {
        result.push({ ...appointment, client, pet });
      }
    }
    
    return result;
  }

  async getAppointment(id: number): Promise<AppointmentWithDetails | undefined> {
    const appointment = this.appointments.get(id);
    if (!appointment) return undefined;
    
    const client = this.clients.get(appointment.clientId);
    const pet = this.pets.get(appointment.petId);
    if (!client || !pet) return undefined;
    
    return { ...appointment, client, pet };
  }

  async getAppointmentsByDate(date: string): Promise<AppointmentWithDetails[]> {
    const appointments = await this.getAppointments();
    return appointments.filter(appointment => appointment.date === date);
  }

  async getAppointmentsByClientId(clientId: number): Promise<AppointmentWithDetails[]> {
    const appointments = await this.getAppointments();
    return appointments.filter(appointment => appointment.clientId === clientId);
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<AppointmentWithDetails> {
    const id = this.currentAppointmentId++;
    const appointment: Appointment = { ...insertAppointment, id };
    this.appointments.set(id, appointment);
    
    const result = await this.getAppointment(id);
    if (!result) {
      throw new Error("Failed to create appointment");
    }
    return result;
  }

  async updateAppointment(id: number, updateData: Partial<InsertAppointment>): Promise<AppointmentWithDetails | undefined> {
    const appointment = this.appointments.get(id);
    if (!appointment) return undefined;
    
    const updatedAppointment = { ...appointment, ...updateData };
    this.appointments.set(id, updatedAppointment);
    
    return await this.getAppointment(id);
  }

  async deleteAppointment(id: number): Promise<boolean> {
    return this.appointments.delete(id);
  }
}

export const storage = new MemStorage();
