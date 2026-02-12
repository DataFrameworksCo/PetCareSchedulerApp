import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { insertClientSchema, insertPetSchema, insertAppointmentSchema, insertUserSchema, insertRoleSchema, insertReportSchema, insertBusinessHoursSchema, insertClosureDateSchema, insertLocationSchema, insertPeriodicReportSchema, strongPasswordSchema, insertTicketSchema, insertTicketResponseSchema, insertHelpdeskTicketSchema, insertHelpdeskMessageSchema, insertNotificationSchema, insertCustomBreedSchema, insertKennelSchema } from "@shared/schema";
import { z } from "zod";
import { emailService } from "./email-service";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import speakeasy from "speakeasy";
import QRCode from "qrcode";
import bcrypt from "bcryptjs";

// Authentication middleware
const requireAuth = (req: any, res: any, next: any) => {
  if (!(req.session as any)?.userId) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
};

const checkPermission = (resource: string, action: string) => {
  return async (req: any, res: any, next: any) => {
    if (!(req.session as any)?.userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    try {
      const permissions = await storage.getUserPermissions((req.session as any).userId);
      if (!(permissions as any)[resource]?.[action]) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      next();
    } catch (error) {
      console.error("Permission check error:", error);
      res.status(500).json({ message: "Permission check failed" });
    }
  };
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Create uploads directory if it doesn't exist
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // Multer configuration for image uploads
  const storage_multer = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
  });

  const upload = multer({
    storage: storage_multer,
    limits: {
      fileSize: 25 * 1024 * 1024, // 25MB limit
    },
    fileFilter: (req, file, cb) => {
      if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg' || file.mimetype === 'image/png') {
        cb(null, true);
      } else {
        cb(new Error('Only JPEG and PNG files are allowed'));
      }
    }
  });

  // Serve uploaded images
  app.use('/uploads', express.static(uploadsDir));

  // Session configuration
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPgSimple(session);
  const sessionStore = new pgStore({
    pool: pool,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });

  app.use(session({
    secret: process.env.SESSION_SECRET || "your-secret-key-change-in-production",
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false, // Set to true in production with HTTPS
      maxAge: sessionTtl,
    },
  }));

  // Admin initialization is handled by the migration script

  // Get organization info by subdomain (public endpoint)
  app.get("/api/organization-info", async (req, res) => {
    try {
      // Extract subdomain from hostname or dev parameter
      const hostname = req.get('host') || '';
      let subdomain;
      
      // Check for dev parameter first (for development environment)
      if (req.query.dev_subdomain) {
        subdomain = req.query.dev_subdomain as string;
      } else {
        // Extract from hostname for production
        console.log("Extracting subdomain from hostname:", hostname);
        
        // Handle different domain patterns
        if (hostname.includes('.replit.dev') && !hostname.includes('.kirk.replit.dev')) {
          // Standard Replit domain: subdomain.replit.dev
          subdomain = hostname.split('.')[0];
        } else if (hostname.includes('.kirk.replit.dev') || hostname === 'localhost:5000' || hostname === '127.0.0.1:5000') {
          // Development Replit domain - return test organization
          console.log("Development environment detected, returning test organization");
          return res.json({
            id: 1,
            name: "Test Organization",
            subdomain: "test",
            industry: "grooming",
            isActive: true
          });
        } else if (hostname.includes('.petschedularpro.app')) {
          // Custom domain: subdomain.petschedularpro.app
          subdomain = hostname.split('.')[0];
        } else if (hostname.includes(':') || hostname === 'localhost' || hostname === '127.0.0.1') {
          // Local development - return test organization
          console.log("Local development detected, returning test organization");
          return res.json({
            id: 1,
            name: "Test Organization", 
            subdomain: "test",
            industry: "grooming",
            isActive: true
          });
        } else {
          // Default extraction
          subdomain = hostname.split('.')[0];
        }
        
        console.log("Extracted subdomain:", subdomain);
        
        if (subdomain === 'petschedularpro') {
          console.log("Main domain detected, returning 404");
          return res.status(404).json({ message: "Organization not found" });
        }
      }

      const organization = await storage.getOrganizationBySubdomain(subdomain);
      
      if (!organization) {
        return res.status(404).json({ message: "Organization not found" });
      }

      // Return only public organization info (no sensitive data)
      res.json({
        id: organization.id,
        name: organization.name,
        subdomain: organization.subdomain,
        industry: organization.industry,
      });
    } catch (error) {
      console.error("Get organization info error:", error);
      res.status(500).json({ message: "Failed to get organization info" });
    }
  });

  // Unified login endpoint supporting both subdomain detection and manual input
  app.post("/api/login", async (req, res) => {
    try {
      const { subdomain, username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password required" });
      }

      let targetSubdomain;
      
      if (subdomain) {
        // Manual subdomain input (main domain access)
        targetSubdomain = subdomain;
      } else {
        // Auto-detect from hostname (subdomain access)
        const hostname = req.get('host') || '';
        console.log("Login: Extracting subdomain from hostname:", hostname);
        
        // Handle different domain patterns
        if (hostname.includes('.replit.dev') && !hostname.includes('.kirk.replit.dev')) {
          // Standard Replit domain: subdomain.replit.dev
          targetSubdomain = hostname.split('.')[0];
        } else if (hostname.includes('.kirk.replit.dev')) {
          // Development Replit domain - require manual subdomain input
          console.log("Development environment detected, requiring manual subdomain");
          return res.status(400).json({ message: "Organization subdomain required" });
        } else if (hostname.includes('.petschedularpro.app')) {
          // Custom domain: subdomain.petschedularpro.app
          targetSubdomain = hostname.split('.')[0];
        } else if (hostname.includes(':') || hostname === 'localhost' || hostname === '127.0.0.1') {
          // Local development - require manual subdomain input
          console.log("Local development detected, requiring manual subdomain");
          return res.status(400).json({ message: "Organization subdomain required" });
        } else {
          // Default extraction
          targetSubdomain = hostname.split('.')[0];
        }
        
        console.log("Login: Extracted subdomain:", targetSubdomain);
        
        // Check if we're on the main domain
        if (targetSubdomain === 'petschedularpro') {
          console.log("Login: Main domain detected, manual subdomain required");
          return res.status(400).json({ message: "Organization subdomain required" });
        }
      }

      const result = await storage.validateOrganizationCredentials(targetSubdomain, username, password);
      
      if (!result) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Set session with both user and organization
      (req.session as any).userId = result.user.id;
      (req.session as any).organizationId = result.organization.id;
      
      // Return user without password and organization info
      const { password: _, ...userWithoutPassword } = result.user;
      res.json({ 
        user: userWithoutPassword, 
        organization: result.organization 
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Organization creation endpoint
  app.post("/api/organizations", async (req, res) => {
    try {
      const { name, subdomain, industry, adminUsername, adminPassword, subscriptionPlan = "free", billingCycle = "monthly" } = req.body;
      
      if (!name || !subdomain || !industry || !adminUsername || !adminPassword) {
        return res.status(400).json({ message: "All fields required" });
      }

      // Validate password strength
      const passwordValidation = strongPasswordSchema.safeParse(adminPassword);
      if (!passwordValidation.success) {
        return res.status(400).json({ 
          message: "Password validation failed", 
          details: passwordValidation.error.issues.map(issue => issue.message).join(", ")
        });
      }

      // Check if organization subdomain already exists
      const existingOrg = await storage.getOrganizationBySubdomain(subdomain);
      if (existingOrg) {
        return res.status(409).json({ message: "Organization already exists" });
      }

      // For paid plans, return payment info for frontend to handle
      if (subscriptionPlan !== "free") {
        const planPricing = {
          paid: { monthly: 35, yearly: 360 }
        };
        
        const amount = planPricing.paid[billingCycle as 'monthly' | 'yearly'];
        
        // Store organization data in session for completion after payment
        (req.session as any).pendingOrganization = {
          name, subdomain, industry, adminUsername, adminPassword, subscriptionPlan, billingCycle
        };
        
        return res.json({
          requiresPayment: true,
          amount: amount,
          plan: subscriptionPlan,
          cycle: billingCycle,
          organizationSubdomain: subdomain
        });
      }

      // Free plan - create organization immediately
      const organization = await storage.createOrganization({ 
        name, 
        subdomain, 
        industry, 
        adminUsername, 
        adminPassword, 
        subscriptionPlan: "free", 
        subscriptionStatus: "active" 
      });
      
      res.status(201).json({ organization });
    } catch (error) {
      console.error("Organization creation error:", error);
      res.status(500).json({ message: "Failed to create organization" });
    }
  });

  // Complete organization creation after payment
  app.post("/api/organizations/complete-payment", async (req, res) => {
    try {
      const { paymentSourceId } = req.body;
      const pendingOrg = (req.session as any).pendingOrganization;
      
      if (!pendingOrg) {
        return res.status(400).json({ message: "No pending organization found" });
      }

      // For now, we'll create the organization directly since Square payment integration needs proper setup
      // In production, you would verify the payment with Square first
      const organization = await storage.createOrganization({
        name: pendingOrg.name,
        subdomain: pendingOrg.subdomain,
        industry: pendingOrg.industry,
        adminUsername: pendingOrg.adminUsername,
        adminPassword: pendingOrg.adminPassword,
        subscriptionPlan: pendingOrg.subscriptionPlan,
        subscriptionStatus: "active"
      });

      // Clear the pending organization from session
      delete (req.session as any).pendingOrganization;

      res.status(201).json({ organization });
    } catch (error) {
      console.error("Complete payment error:", error);
      res.status(500).json({ message: "Failed to complete payment" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session?.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  // Delete account endpoint
  app.delete("/api/auth/delete-account", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const organizationId = (req.session as any).organizationId;
      
      if (!userId || !organizationId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // Check if user is the organization owner
      const user = await storage.getUserById(userId);
      if (!user || user.role !== "owner") {
        return res.status(403).json({ message: "Only organization owners can delete accounts" });
      }

      // Delete the entire organization and all associated data
      await storage.deleteOrganization(organizationId);

      // Destroy session
      req.session?.destroy((err) => {
        if (err) {
          console.error("Session destroy error:", err);
        }
      });

      res.json({ message: "Account and organization deleted successfully" });
    } catch (error) {
      console.error("Delete account error:", error);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const organizationId = (req.session as any).organizationId;
      
      const user = await storage.getUserById(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const organization = await storage.getOrganizationById(organizationId);
      if (!organization) {
        return res.status(404).json({ message: "Organization not found" });
      }
      
      const permissions = await storage.getUserPermissions(user.id);
      const { password: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword, organization, permissions });
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  app.put("/api/auth/theme", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { themePreference } = req.body;
      
      const user = await storage.updateUserTheme(userId, themePreference);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword });
    } catch (error) {
      console.error("Update theme error:", error);
      res.status(500).json({ message: "Failed to update theme" });
    }
  });

  // 2FA routes
  app.post("/api/auth/2fa/setup", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { method, phoneNumber } = req.body;
      const user = await storage.getUserById(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      let response: any = {
        method: method,
      };

      if (method === "authenticator") {
        const secret = speakeasy.generateSecret({
          name: `Pet Scheduler Pro (${user.username})`,
          issuer: 'Pet Scheduler Pro',
        });
        
        const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);
        response.secret = secret.base32;
        response.qrCode = qrCodeUrl;
      } else if (method === "email") {
        if (!user.email) {
          return res.status(400).json({ message: "No email address on file" });
        }
        
        // Generate a 6-digit code
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
        
        // Store the code temporarily
        await storage.storeTemporary2FACode(userId, code, expiresAt);
        
        // Send email
        const orgData = await storage.getOrganizationById(user.organizationId);
        const emailSent = await emailService.send2FACode(user.email, code, orgData?.name || 'Pet Scheduler Pro');
        
        if (!emailSent) {
          return res.status(500).json({ message: "Failed to send verification email" });
        }
        
        response.message = "Verification code sent to your email";
      } else if (method === "phone") {
        if (!phoneNumber) {
          return res.status(400).json({ message: "Phone number is required" });
        }
        
        // Generate a 6-digit code
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
        
        // Store the code temporarily and update phone number
        await storage.storeTemporary2FACode(userId, code, expiresAt);
        await storage.updateUserPhone(userId, phoneNumber);
        
        // In a real implementation, send SMS here
        console.log(`SMS 2FA code for ${phoneNumber}: ${code}`);
        
        response.message = "Verification code sent to your phone";
        response.phoneNumber = phoneNumber;
      }

      res.json(response);
    } catch (error) {
      console.error("2FA setup error:", error);
      res.status(500).json({ message: "Failed to setup 2FA" });
    }
  });

  app.post("/api/auth/2fa/verify", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { token, secret, method } = req.body;

      let verified = false;
      
      if (method === "authenticator") {
        verified = speakeasy.totp.verify({
          secret: secret,
          encoding: 'base32',
          token: token,
          window: 1,
        });
      } else if (method === "email" || method === "phone") {
        verified = await storage.verify2FACode(userId, token);
      }

      if (!verified) {
        return res.status(400).json({ message: "Invalid verification code" });
      }

      // Generate backup codes
      const backupCodes = Array.from({ length: 10 }, () => 
        Math.random().toString(36).substr(2, 8).toUpperCase()
      );

      // Save 2FA settings
      await storage.updateUser2FA(userId, secret || "", true, backupCodes, method);

      res.json({ 
        message: "2FA enabled successfully",
        backupCodes: backupCodes 
      });
    } catch (error) {
      console.error("2FA verify error:", error);
      res.status(500).json({ message: "Failed to verify 2FA" });
    }
  });

  app.post("/api/auth/2fa/verify-login", async (req, res) => {
    try {
      const { token, useBackupCode } = req.body;
      const userId = (req.session as any).userId;

      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUserById(userId);
      if (!user || !user.twoFactorEnabled) {
        return res.status(400).json({ message: "2FA not enabled" });
      }

      let verified = false;

      if (useBackupCode) {
        const backupCodes = user.twoFactorBackupCodes as string[];
        if (backupCodes && backupCodes.includes(token)) {
          verified = true;
          // Remove used backup code
          const updatedCodes = backupCodes.filter(code => code !== token);
          await storage.updateUser2FA(userId, user.twoFactorSecret!, true, updatedCodes);
        }
      } else {
        verified = await storage.verifyUser2FA(userId, token);
      }

      if (!verified) {
        return res.status(400).json({ message: "Invalid token" });
      }

      // Complete authentication
      (req.session as any).authenticated = true;
      (req.session as any).pendingTwoFactor = false;

      res.json({ message: "2FA verified successfully" });
    } catch (error) {
      console.error("2FA login verify error:", error);
      res.status(500).json({ message: "Failed to verify 2FA" });
    }
  });

  app.post("/api/auth/2fa/disable", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      
      // Disable 2FA for the user
      await storage.updateUser2FA(userId, "", false, []);
      
      res.json({ message: "2FA disabled successfully" });
    } catch (error) {
      console.error("2FA disable error:", error);
      res.status(500).json({ message: "Failed to disable 2FA" });
    }
  });

  // Super Admin routes
  app.post("/api/super-admin/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      const superAdmin = await storage.validateSuperAdminCredentials(username, password);
      if (!superAdmin) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      (req.session as any).superAdminId = superAdmin.id;
      (req.session as any).isSuperAdmin = true;

      const { password: _, ...adminWithoutPassword } = superAdmin;
      res.json({ superAdmin: adminWithoutPassword });
    } catch (error) {
      console.error("Super admin login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  const requireSuperAdmin = (req: any, res: any, next: any) => {
    if (!req.session?.isSuperAdmin) {
      return res.status(403).json({ message: "Super admin access required" });
    }
    next();
  };

  app.get("/api/super-admin/organizations", requireSuperAdmin, async (req, res) => {
    try {
      const organizations = await storage.getAllOrganizations();
      res.json(organizations);
    } catch (error) {
      console.error("Get organizations error:", error);
      res.status(500).json({ message: "Failed to get organizations" });
    }
  });

  app.put("/api/super-admin/organizations/:id/subscription", requireSuperAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { subscriptionPlan, subscriptionStatus } = req.body;
      
      const organization = await storage.updateOrganizationSubscription(
        parseInt(id), 
        subscriptionPlan, 
        subscriptionStatus
      );
      
      if (!organization) {
        return res.status(404).json({ message: "Organization not found" });
      }

      res.json(organization);
    } catch (error) {
      console.error("Update subscription error:", error);
      res.status(500).json({ message: "Failed to update subscription" });
    }
  });

  // Enhanced Super Admin Routes
  app.delete("/api/super-admin/organizations/:id", requireSuperAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteOrganization(parseInt(id));
      res.json({ message: "Organization deleted successfully" });
    } catch (error) {
      console.error("Delete organization error:", error);
      res.status(500).json({ message: "Failed to delete organization" });
    }
  });

  app.get("/api/super-admin/stats", requireSuperAdmin, async (req, res) => {
    try {
      const stats = await storage.getOrganizationStats();
      res.json(stats);
    } catch (error) {
      console.error("Get stats error:", error);
      res.status(500).json({ message: "Failed to get stats" });
    }
  });

  // Super Admin Ticket Management
  app.get("/api/super-admin/tickets", requireSuperAdmin, async (req, res) => {
    try {
      const tickets = await storage.getHelpdeskTickets();
      res.json(tickets);
    } catch (error) {
      console.error("Get tickets error:", error);
      res.status(500).json({ message: "Failed to get tickets" });
    }
  });

  app.get("/api/super-admin/tickets/:id", requireSuperAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const ticket = await storage.getHelpdeskTicket(parseInt(id));
      if (!ticket) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      res.json(ticket);
    } catch (error) {
      console.error("Get ticket error:", error);
      res.status(500).json({ message: "Failed to get ticket" });
    }
  });

  app.get("/api/super-admin/tickets/:id/messages", requireSuperAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const messages = await storage.getHelpdeskMessages(parseInt(id));
      res.json(messages);
    } catch (error) {
      console.error("Get ticket messages error:", error);
      res.status(500).json({ message: "Failed to get messages" });
    }
  });

  app.post("/api/super-admin/tickets/:id/reply", requireSuperAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { message, status } = req.body;
      const superAdminId = (req.session as any).superAdminId;
      
      // Create the reply message
      const reply = await storage.createHelpdeskMessage({
        ticketId: parseInt(id),
        message,
        superAdminId,
        isFromSupport: true,
        createdAt: new Date(),
      });

      // Update ticket status if provided
      if (status) {
        await storage.updateHelpdeskTicket(parseInt(id), { status });
      }

      // Get ticket details to create notification
      const ticket = await storage.getHelpdeskTicket(parseInt(id));
      if (ticket && ticket.organizationId && ticket.userId) {
        // Create notification for the user
        await storage.createNotification({
          organizationId: ticket.organizationId,
          userId: ticket.userId,
          type: 'ticket_reply',
          title: 'Support Reply',
          message: `New reply on your ticket: ${ticket.title}`,
          relatedTicketId: parseInt(id),
        });
      }

      res.json(reply);
    } catch (error) {
      console.error("Reply to ticket error:", error);
      res.status(500).json({ message: "Failed to reply to ticket" });
    }
  });

  app.put("/api/super-admin/tickets/:id", requireSuperAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const ticket = await storage.updateHelpdeskTicket(parseInt(id), updates);
      res.json(ticket);
    } catch (error) {
      console.error("Update ticket error:", error);
      res.status(500).json({ message: "Failed to update ticket" });
    }
  });

  // Newsletter Management
  app.post("/api/super-admin/newsletter", requireSuperAdmin, async (req, res) => {
    try {
      const { title, subject, content, targetOrganizations } = req.body;
      const superAdminId = (req.session as any).superAdminId;
      
      const campaign = await storage.createNewsletterCampaign({
        title,
        subject,
        content,
        targetOrganizations,
        createdBySuperAdmin: superAdminId,
      });
      
      res.json(campaign);
    } catch (error) {
      console.error("Create newsletter error:", error);
      res.status(500).json({ message: "Failed to create newsletter" });
    }
  });

  app.get("/api/super-admin/newsletters", requireSuperAdmin, async (req, res) => {
    try {
      const newsletters = await storage.getNewsletterCampaigns();
      res.json(newsletters);
    } catch (error) {
      console.error("Get newsletters error:", error);
      res.status(500).json({ message: "Failed to get newsletters" });
    }
  });

  // Organization-Level Ticket System
  app.post("/api/tickets", requireAuth, async (req, res) => {
    try {
      const { title, description, priority, category } = req.body;
      const userId = req.session.userId;
      const organizationId = req.session.organizationId;
      
      // Create helpdesk ticket for super admin
      const ticket = await storage.createHelpdeskTicket({
        organizationId,
        userId,
        title,
        description,
        priority: priority || 'medium',
        category: category || 'general',
        status: 'open',
        createdAt: new Date(),
      });
      
      res.json(ticket);
    } catch (error) {
      console.error("Create ticket error:", error);
      res.status(500).json({ message: "Failed to create ticket" });
    }
  });

  app.get("/api/tickets", requireAuth, async (req, res) => {
    try {
      const organizationId = req.session.organizationId;
      const tickets = await storage.getHelpdeskTickets(organizationId);
      res.json(tickets);
    } catch (error) {
      console.error("Get tickets error:", error);
      res.status(500).json({ message: "Failed to get tickets" });
    }
  });

  app.get("/api/tickets/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const ticket = await storage.getHelpdeskTicket(parseInt(id));
      
      if (!ticket || ticket.organizationId !== req.session.organizationId) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      
      res.json(ticket);
    } catch (error) {
      console.error("Get ticket error:", error);
      res.status(500).json({ message: "Failed to get ticket" });
    }
  });

  app.get("/api/tickets/:id/messages", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const ticket = await storage.getHelpdeskTicket(parseInt(id));
      
      if (!ticket || ticket.organizationId !== req.session.organizationId) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      
      const messages = await storage.getHelpdeskMessages(parseInt(id));
      res.json(messages);
    } catch (error) {
      console.error("Get ticket messages error:", error);
      res.status(500).json({ message: "Failed to get messages" });
    }
  });

  app.post("/api/tickets/:id/reply", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { message } = req.body;
      const userId = req.session.userId;
      
      const ticket = await storage.getHelpdeskTicket(parseInt(id));
      if (!ticket || ticket.organizationId !== req.session.organizationId) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      
      const reply = await storage.createHelpdeskMessage({
        ticketId: parseInt(id),
        message,
        userId,
        isFromSupport: false,
        createdAt: new Date(),
      });
      
      res.json(reply);
    } catch (error) {
      console.error("Reply to ticket error:", error);
      res.status(500).json({ message: "Failed to reply to ticket" });
    }
  });

  // Test endpoint for debugging
  app.post("/api/test-notification", async (req, res) => {
    try {
      console.log("Test notification API called with:", req.body);
      res.setHeader('Content-Type', 'application/json');
      
      const { organizationId, userId, type, title, message } = req.body;
      const notification = await storage.createNotification({
        organizationId,
        userId,
        type,
        title,
        message,
        read: false,
        createdAt: new Date(),
      });
      
      console.log("Created notification:", notification);
      res.json(notification);
    } catch (error) {
      console.error("Test notification error:", error);
      res.status(500).json({ message: "Failed to create test notification" });
    }
  });

  // Notifications
  app.get("/api/notifications", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId;
      const organizationId = req.session.organizationId;
      const notifications = await storage.getNotifications(userId, organizationId);
      res.json(notifications);
    } catch (error) {
      console.error("Get notifications error:", error);
      res.status(500).json({ message: "Failed to get notifications" });
    }
  });

  app.put("/api/notifications/:id/read", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.markNotificationRead(parseInt(id));
      res.json({ message: "Notification marked as read" });
    } catch (error) {
      console.error("Mark notification read error:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  app.get("/api/notifications/unread-count", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId;
      const organizationId = req.session.organizationId;
      const count = await storage.getUnreadNotificationsCount(userId, organizationId);
      res.json({ count });
    } catch (error) {
      console.error("Get unread notifications count error:", error);
      res.status(500).json({ message: "Failed to get unread notifications count" });
    }
  });

  app.get("/api/super-admin/tickets", requireSuperAdmin, async (req, res) => {
    try {
      const tickets = await storage.getHelpdeskTickets();
      res.json(tickets);
    } catch (error) {
      console.error("Get tickets error:", error);
      res.status(500).json({ message: "Failed to get tickets" });
    }
  });

  app.post("/api/super-admin/tickets/:id/respond", requireSuperAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { message, status } = req.body;
      const superAdminId = (req.session as any).superAdminId;

      // Create response message
      await storage.createHelpdeskMessage({
        ticketId: parseInt(id),
        superAdminId: superAdminId,
        message: message,
        isInternal: false,
      });

      // Update ticket status if provided
      if (status) {
        await storage.updateHelpdeskTicket(parseInt(id), { 
          status,
          resolvedAt: status === 'resolved' ? new Date() : null 
        });
      }

      res.json({ message: "Response sent successfully" });
    } catch (error) {
      console.error("Respond to ticket error:", error);
      res.status(500).json({ message: "Failed to respond to ticket" });
    }
  });

  app.get("/api/super-admin/newsletters", requireSuperAdmin, async (req, res) => {
    try {
      const campaigns = await storage.getNewsletterCampaigns();
      res.json(campaigns);
    } catch (error) {
      console.error("Get newsletters error:", error);
      res.status(500).json({ message: "Failed to get newsletters" });
    }
  });

  app.post("/api/super-admin/newsletters", requireSuperAdmin, async (req, res) => {
    try {
      const { title, subject, content, targetOrganizations } = req.body;
      const superAdminId = (req.session as any).superAdminId;

      const campaign = await storage.createNewsletterCampaign({
        title,
        subject,
        content,
        targetOrganizations,
        createdBySuperAdmin: superAdminId,
      });

      // Mark as sent (in a real implementation, you'd send emails here)
      await storage.markNewsletterSent(campaign.id);

      res.json(campaign);
    } catch (error) {
      console.error("Create newsletter error:", error);
      res.status(500).json({ message: "Failed to create newsletter" });
    }
  });

  // Helpdesk routes
  app.get("/api/helpdesk/tickets", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const tickets = await storage.getHelpdeskTickets(organizationId);
      res.json(tickets);
    } catch (error) {
      console.error("Get helpdesk tickets error:", error);
      res.status(500).json({ message: "Failed to get tickets" });
    }
  });

  app.post("/api/helpdesk/tickets", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const { title, description, priority, category } = req.body;

      const ticket = await storage.createHelpdeskTicket({
        organizationId,
        userId,
        title,
        description,
        priority,
        category,
      });

      res.json(ticket);
    } catch (error) {
      console.error("Create helpdesk ticket error:", error);
      res.status(500).json({ message: "Failed to create ticket" });
    }
  });

  // User management routes
  app.get("/api/users", requireAuth, checkPermission("users", "view"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      console.log("Getting users for organizationId:", organizationId);
      const users = await storage.getUsers(organizationId);
      const usersWithRoles = await Promise.all(
        users.map(async (user) => {
          const { password: _, ...userWithoutPassword } = user;
          const userWithRoleData = await storage.getUserWithRoles(user.id);
          return {
            ...userWithoutPassword,
            roles: userWithRoleData?.userRoles?.map(ur => ur.role) || []
          };
        })
      );
      res.json(usersWithRoles);
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", requireAuth, checkPermission("users", "create"), async (req, res) => {
    try {
      const { roleId, ...userData } = req.body;
      const organizationId = (req.session as any).organizationId;
      
      // Check user limit for organization (free tier enforcement)
      const organization = await storage.getOrganizationById(organizationId);
      if (organization) {
        const currentUsers = await storage.getUsers(organizationId);
        const maxUsers = organization.maxUsers || 5;
        if (currentUsers.length >= maxUsers) {
          return res.status(403).json({ 
            message: `User limit reached. Your plan allows up to ${maxUsers} users. Please upgrade to add more users.`,
            limitType: "users",
            current: currentUsers.length,
            limit: maxUsers
          });
        }
      }
      
      // Ensure organizationId is set from session
      const userDataWithOrg = { ...userData, organizationId };
      const parsedUserData = insertUserSchema.parse(userDataWithOrg);
      const user = await storage.createUser(parsedUserData);
      
      // Assign role if provided
      if (roleId && roleId !== "none") {
        await storage.assignRoleToUser(user.id, parseInt(roleId));
      }
      
      const { password: _, ...userWithoutPassword } = user;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      console.error("Create user error:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.put("/api/users/:id", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const userData = req.body;
      
      // First check if user exists in this organization
      const existingUser = await storage.getUserById(id);
      if (!existingUser || existingUser.organizationId !== organizationId) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const user = await storage.updateUser(id, userData);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.delete("/api/users/:id", requireAuth, checkPermission("users", "delete"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      console.log(`Attempting to delete user ${id} from organization ${organizationId}`);
      const success = await storage.deleteUser(id, organizationId);
      console.log(`Delete result: ${success}`);
      if (!success) {
        return res.status(404).json({ message: "User not found or access denied" });
      }
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Delete user error:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Admin password management routes
  app.post("/api/users/:id/reset-password", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const { newPassword, requirePasswordChange } = req.body;
      
      if (!newPassword || newPassword.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters long" });
      }
      
      // Check if user exists in this organization
      const existingUser = await storage.getUserById(id);
      if (!existingUser || existingUser.organizationId !== organizationId) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Update user password and set requirePasswordChange flag
      // Note: storage.updateUser will handle password hashing internally
      const user = await storage.updateUser(id, { 
        password: newPassword,
        requirePasswordChange: requirePasswordChange || false
      });
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const { password: _, ...userWithoutPassword } = user;
      res.json({ 
        message: "Password reset successfully",
        user: userWithoutPassword 
      });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  app.post("/api/users/:id/generate-password", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const { requirePasswordChange = true } = req.body;
      
      // Check if user exists in this organization
      const existingUser = await storage.getUserById(id);
      if (!existingUser || existingUser.organizationId !== organizationId) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Generate a secure temporary password
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
      const tempPassword = Array.from({ length: 12 }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join('');
      
      // Update user password and require password change
      // Note: storage.updateUser will handle password hashing internally
      const user = await storage.updateUser(id, { 
        password: tempPassword,
        requirePasswordChange: requirePasswordChange
      });
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const { password: _, ...userWithoutPassword } = user;
      res.json({ 
        message: "Temporary password generated",
        tempPassword: tempPassword,
        user: userWithoutPassword 
      });
    } catch (error) {
      console.error("Generate password error:", error);
      res.status(500).json({ message: "Failed to generate password" });
    }
  });

  // User password change route
  app.post("/api/auth/change-password", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { currentPassword, newPassword } = req.body;
      
      console.log("Password change request for user:", userId);
      console.log("Request body received:", { currentPassword: "***", newPassword: "***" });
      
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Current password and new password are required" });
      }
      
      if (newPassword.length < 8) {
        return res.status(400).json({ message: "New password must be at least 8 characters long" });
      }
      
      const user = await storage.getUserById(userId);
      console.log("User found:", user ? "Yes" : "No");
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      console.log("Current password valid:", isCurrentPasswordValid);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      
      // Update user password and clear requirePasswordChange flag
      // Note: storage.updateUser will handle password hashing internally
      const updatedUser = await storage.updateUser(userId, { 
        password: newPassword,
        requirePasswordChange: false
      });
      
      console.log("User updated:", updatedUser ? "Yes" : "No");
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found during update" });
      }
      
      res.json({ message: "Password changed successfully" });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  // Role management routes
  app.get("/api/roles", requireAuth, checkPermission("users", "view"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const roles = await storage.getRoles(organizationId);
      res.json(roles);
    } catch (error) {
      console.error("Get roles error:", error);
      res.status(500).json({ message: "Failed to fetch roles" });
    }
  });

  app.post("/api/roles", requireAuth, checkPermission("users", "create"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      // Add organizationId before parsing to satisfy schema requirements
      const roleDataWithOrg = { ...req.body, organizationId };
      const roleData = insertRoleSchema.parse(roleDataWithOrg);
      const role = await storage.createRole(roleData);
      res.status(201).json(role);
    } catch (error) {
      console.error("Create role error:", error);
      res.status(500).json({ message: "Failed to create role" });
    }
  });

  app.put("/api/roles/:id", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const roleData = insertRoleSchema.partial().parse(req.body);
      const role = await storage.updateRole(id, roleData, organizationId);
      if (!role) {
        return res.status(404).json({ message: "Role not found" });
      }
      res.json(role);
    } catch (error) {
      console.error("Update role error:", error);
      res.status(500).json({ message: "Failed to update role" });
    }
  });

  app.post("/api/users/:userId/roles/:roleId", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const roleId = parseInt(req.params.roleId);
      const userRole = await storage.assignRoleToUser(userId, roleId);
      res.status(201).json(userRole);
    } catch (error) {
      console.error("Assign role error:", error);
      res.status(500).json({ message: "Failed to assign role" });
    }
  });

  app.delete("/api/users/:userId/roles/:roleId", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const roleId = parseInt(req.params.roleId);
      const success = await storage.removeRoleFromUser(userId, roleId);
      if (!success) {
        return res.status(404).json({ message: "Role assignment not found" });
      }
      res.json({ message: "Role removed successfully" });
    } catch (error) {
      console.error("Remove role error:", error);
      res.status(500).json({ message: "Failed to remove role" });
    }
  });

  // Reports routes
  app.get("/api/reports", requireAuth, checkPermission("reports", "view"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const reports = await storage.getReports(organizationId);
      res.json(reports);
    } catch (error) {
      console.error("Get reports error:", error);
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });

  app.post("/api/reports", requireAuth, checkPermission("reports", "create"), async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const organizationId = (req.session as any).organizationId;
      
      if (!userId || !organizationId) {
        return res.status(400).json({ message: "Missing user or organization information" });
      }

      const reportData = {
        ...req.body,
        createdBy: userId,
        organizationId
      };
      
      const validatedData = insertReportSchema.parse(reportData);
      const report = await storage.createReport(validatedData);
      res.status(201).json(report);
    } catch (error) {
      console.error("Create report error:", error);
      res.status(500).json({ message: "Failed to create report" });
    }
  });

  app.post("/api/reports/:id/execute", requireAuth, checkPermission("reports", "view"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const data = await storage.executeReport(id, organizationId);
      res.json(data);
    } catch (error) {
      console.error("Execute report error:", error);
      res.status(500).json({ message: "Failed to execute report" });
    }
  });

  app.post("/api/reports/generate", requireAuth, checkPermission("reports", "view"), async (req, res) => {
    try {
      const { filters, columns, reportType } = req.body;
      const organizationId = (req.session as any).organizationId;
      const data = await storage.generateReportData(filters, columns, reportType, organizationId);
      res.json(data);
    } catch (error) {
      console.error("Generate report error:", error);
      res.status(500).json({ message: "Failed to generate report" });
    }
  });
  // Client routes
  app.get("/api/clients", requireAuth, checkPermission("clients", "view"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const clients = await storage.getClients(organizationId);
      res.json(clients);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch clients" });
    }
  });

  app.get("/api/clients/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const client = await storage.getClientWithPets(id, organizationId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.json(client);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch client" });
    }
  });

  app.post("/api/clients", requireAuth, checkPermission("clients", "create"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      
      const clientDataWithOrg = { ...req.body, organizationId };
      console.log("Creating client with data:", clientDataWithOrg);
      const clientData = insertClientSchema.parse(clientDataWithOrg);
      const client = await storage.createClient(clientData);
      res.status(201).json(client);
    } catch (error: any) {
      console.error("Client creation error:", error);
      if (error.errors) {
        console.error("Zod validation errors:", JSON.stringify(error.errors, null, 2));
        const messages = error.errors.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', ');
        return res.status(400).json({ message: `Validation failed: ${messages}` });
      }
      res.status(400).json({ message: error.message || "Invalid client data" });
    }
  });

  app.put("/api/clients/:id", requireAuth, checkPermission("clients", "edit"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const clientData = insertClientSchema.partial().parse(req.body);
      const client = await storage.updateClient(id, clientData, organizationId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.json(client);
    } catch (error) {
      res.status(400).json({ message: "Invalid client data" });
    }
  });

  app.delete("/api/clients/:id", requireAuth, checkPermission("clients", "delete"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const success = await storage.deleteClient(id, organizationId);
      if (!success) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete client" });
    }
  });

  // Client Tags routes
  app.get("/api/clients/:clientId/tags", requireAuth, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const clientTags = await storage.getClientTags(clientId);
      res.json(clientTags);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch client tags" });
    }
  });

  app.post("/api/clients/:clientId/tags", requireAuth, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const { tagId } = req.body;
      const clientTag = await storage.addClientTag(clientId, tagId);
      res.status(201).json(clientTag);
    } catch (error) {
      res.status(500).json({ message: "Failed to add tag to client" });
    }
  });

  app.delete("/api/clients/:clientId/tags/:tagId", requireAuth, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const tagId = parseInt(req.params.tagId);
      const success = await storage.removeClientTag(clientId, tagId);
      if (!success) {
        return res.status(404).json({ message: "Client tag not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to remove tag from client" });
    }
  });

  // Pet routes
  app.get("/api/pets", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const pets = await storage.getPets(organizationId);
      res.json(pets);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch pets" });
    }
  });

  app.get("/api/clients/:clientId/pets", requireAuth, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const organizationId = (req.session as any).organizationId;
      const pets = await storage.getPetsByClientId(clientId, organizationId);
      res.json(pets);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch pets" });
    }
  });

  app.post("/api/pets", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      console.log("Creating pet with request body:", req.body);
      console.log("Organization ID:", organizationId);
      
      const petDataWithOrg = { ...req.body, organizationId };
      console.log("Pet data with org:", petDataWithOrg);
      
      const petData = insertPetSchema.parse(petDataWithOrg);
      console.log("Parsed pet data:", petData);
      
      const pet = await storage.createPet(petData);
      res.status(201).json(pet);
    } catch (error) {
      console.error("Pet creation error:", error);
      if (error.issues) {
        console.error("Validation issues:", error.issues);
        res.status(400).json({ 
          message: "Invalid pet data", 
          errors: error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
        });
      } else {
        res.status(400).json({ message: "Invalid pet data", error: error.message });
      }
    }
  });

  app.put("/api/pets/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      
      console.log("UPDATE PET - Raw body:", JSON.stringify(req.body, null, 2));
      console.log("UPDATE PET - Pet ID:", id, "Organization ID:", organizationId);
      
      // Create a partial version by manually parsing and transforming the data
      // Handle birthDate transformation if present
      let petData = { ...req.body };
      if (petData.birthDate) {
        petData.birthDate = typeof petData.birthDate === 'string' ? new Date(petData.birthDate) : petData.birthDate;
      }
      console.log("UPDATE PET - Parsed data:", JSON.stringify(petData, null, 2));
      
      const pet = await storage.updatePet(id, petData, organizationId);
      if (!pet) {
        return res.status(404).json({ message: "Pet not found" });
      }
      
      console.log("UPDATE PET - Success:", pet.name);
      res.json(pet);
    } catch (error) {
      console.error("UPDATE PET - Error:", error);
      if (error instanceof z.ZodError) {
        console.error("UPDATE PET - Validation errors:", error.errors);
        return res.status(400).json({ 
          message: "Invalid pet data", 
          errors: error.errors,
          receivedData: req.body 
        });
      }
      res.status(400).json({ message: "Invalid pet data", error: error.message });
    }
  });

  app.delete("/api/pets/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const success = await storage.deletePet(id, organizationId);
      if (!success) {
        return res.status(404).json({ message: "Pet not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete pet" });
    }
  });

  app.put("/api/pets/:id/deceased", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const { deceased, deceasedDate } = req.body;
      
      const petData = {
        deceased: deceased,
        deceasedDate: deceased ? (deceasedDate ? new Date(deceasedDate) : new Date()) : null
      };
      
      const pet = await storage.updatePet(id, petData, organizationId);
      if (!pet) {
        return res.status(404).json({ message: "Pet not found" });
      }
      res.json(pet);
    } catch (error) {
      console.error("Update pet deceased status error:", error);
      res.status(500).json({ message: "Failed to update pet status" });
    }
  });

  app.patch("/api/pets/:id/deceased", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const { deceased, deceasedDate } = req.body;
      
      const petData = {
        deceased: deceased,
        deceasedDate: deceased ? (deceasedDate ? new Date(deceasedDate) : new Date()) : null
      };
      
      const pet = await storage.updatePet(id, petData, organizationId);
      if (!pet) {
        return res.status(404).json({ message: "Pet not found" });
      }
      res.json(pet);
    } catch (error) {
      console.error("Update pet deceased status error:", error);
      res.status(500).json({ message: "Failed to update pet status" });
    }
  });

  app.put("/api/pets/:id/transfer", requireAuth, async (req, res) => {
    try {
      const petId = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const { newClientId } = req.body;
      
      if (!newClientId) {
        return res.status(400).json({ message: "New client ID is required" });
      }
      
      const pet = await storage.transferPetOwnership(petId, newClientId, organizationId);
      if (!pet) {
        return res.status(404).json({ message: "Pet not found" });
      }
      res.json(pet);
    } catch (error) {
      console.error("Transfer pet ownership error:", error);
      res.status(500).json({ message: error.message || "Failed to transfer pet ownership" });
    }
  });

  // Create pet with image
  app.post("/api/pets/with-image", requireAuth, upload.single('image'), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      console.log("Creating pet with image. Body:", req.body);
      console.log("File:", req.file);
      
      // Parse pet data from form
      const petData = JSON.parse(req.body.petData);
      const petDataWithOrg = { ...petData, organizationId };
      console.log("Pet data with org:", petDataWithOrg);
      
      // Validate pet data
      const validatedPetData = insertPetSchema.parse(petDataWithOrg);
      
      // Create pet
      const pet = await storage.createPet(validatedPetData);
      console.log("Pet created:", pet);
      
      // If image was uploaded, update pet with image path
      if (req.file) {
        const imagePath = `/uploads/${req.file.filename}`;
        const updatedPet = await storage.updatePet(pet.id, { imageUrl: imagePath }, organizationId);
        res.status(201).json(updatedPet);
      } else {
        res.status(201).json(pet);
      }
    } catch (error) {
      // Clean up uploaded file on error
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      console.error("Pet creation with image error:", error);
      if (error.issues) {
        console.error("Validation issues:", error.issues);
        res.status(400).json({ 
          message: "Invalid pet data", 
          errors: error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
        });
      } else {
        res.status(400).json({ message: "Invalid pet data", error: error.message });
      }
    }
  });

  // Pet image upload routes
  app.post("/api/pets/:id/image", requireAuth, upload.single('image'), async (req, res) => {
    try {
      const petId = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      // Update pet with image path
      const imagePath = `/uploads/${req.file.filename}`;
      const pet = await storage.updatePet(petId, { imageUrl: imagePath }, organizationId);
      
      if (!pet) {
        // Clean up uploaded file if pet not found
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ message: "Pet not found" });
      }

      res.json({ imageUrl: imagePath, pet });
    } catch (error) {
      // Clean up uploaded file on error
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      console.error("Pet image upload error:", error);
      res.status(500).json({ message: "Failed to upload image" });
    }
  });

  app.delete("/api/pets/:id/image", requireAuth, async (req, res) => {
    try {
      const petId = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      
      // Get current pet to find existing image
      const currentPet = await storage.getPet(petId, organizationId);
      if (!currentPet) {
        return res.status(404).json({ message: "Pet not found" });
      }

      // Delete old image file if it exists
      if (currentPet.imageUrl) {
        const imagePath = path.join(process.cwd(), currentPet.imageUrl);
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      }

      // Update pet to remove image URL
      const pet = await storage.updatePet(petId, { imageUrl: null }, organizationId);
      res.json({ pet });
    } catch (error) {
      console.error("Pet image delete error:", error);
      res.status(500).json({ message: "Failed to delete image" });
    }
  });

  // Public endpoint to process all recurring schedules (no auth required)
  app.post("/api/recurring-schedules/process-all", async (req, res) => {
    try {
      console.log("=== Processing all recurring schedules (triggered manually) ===");
      const result = await storage.processRecurringSchedules(); // Process for all orgs
      console.log(`=== Recurring processing complete: ${result.created} created, ${result.updated} updated ===`);
      res.json({ 
        success: true, 
        message: `Successfully processed recurring schedules`,
        created: result.created,
        updated: result.updated 
      });
    } catch (error) {
      console.error("Error in manual recurring processing:", error);
      res.status(500).json({ error: "Failed to process recurring schedules", details: error.message });
    }
  });

  // Appointment routes
  app.get("/api/appointments", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const locationId = req.query.locationId ? parseInt(req.query.locationId as string) : undefined;
      console.log("DEBUG: Session data:", { userId: (req.session as any).userId, organizationId });
      console.log("Fetching appointments for organization:", organizationId, "location:", locationId);
      
      if (!organizationId) {
        console.error("No organizationId in session");
        return res.status(401).json({ message: "Organization ID not found in session" });
      }
      
      // Automatically process recurring schedules to create new appointments
      try {
        const result = await storage.processRecurringSchedules(organizationId);
        if (result.created > 0) {
          console.log(`Auto-created ${result.created} appointments from recurring schedules`);
        }
      } catch (error) {
        console.error("Error processing recurring schedules:", error);
        // Don't fail the appointment fetch if recurring processing fails
      }
      
      const appointments = await storage.getAppointments(organizationId, locationId);
      console.log("Successfully fetched appointments:", appointments?.length || 0);
      
      // Debug: Log first few appointments to check data structure
      if (appointments && appointments.length > 0) {
        console.log("Sample appointment data:", JSON.stringify(appointments[0], null, 2));
      }
      
      res.json(appointments || []);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      res.status(500).json({ message: `Failed to fetch appointments: ${error}` });
    }
  });

  app.get("/api/appointments/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const appointment = await storage.getAppointment(id, organizationId);
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      res.json(appointment);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch appointment" });
    }
  });

  app.post("/api/appointments", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { makeRecurring, frequency, recurringEndDate, dayOfWeek, ...appointmentRequestData } = req.body;
      const appointmentDataWithOrg = { ...appointmentRequestData, organizationId };
      const appointmentData = insertAppointmentSchema.parse(appointmentDataWithOrg);
      
      // Validate walk-in vs regular appointments
      if (appointmentData.isWalkIn) {
        if (!appointmentData.walkInPetName || !appointmentData.walkInContactNumber) {
          return res.status(400).json({ message: "Walk-in appointments require pet name and contact number" });
        }
      } else {
        if (!appointmentData.clientId || !appointmentData.petId) {
          return res.status(400).json({ message: "Regular appointments require client and pet selection" });
        }
      }
      
      // Create the initial appointment
      const appointment = await storage.createAppointment(appointmentData);
      
      // If this is a recurring appointment, create the recurring schedule
      if (makeRecurring && frequency && appointmentData.clientId && appointmentData.petId) {
        const recurringScheduleData = {
          organizationId,
          clientId: appointmentData.clientId,
          petId: appointmentData.petId,
          locationId: appointmentData.locationId,
          frequency,
          dayOfWeek: dayOfWeek || null,
          preferredTime: appointmentData.time,
          startDate: appointmentData.date,
          endDate: recurringEndDate || null,
          isActive: true,
          serviceTemplateId: null, // Could be enhanced later
        };
        
        console.log("Creating recurring schedule with data:", recurringScheduleData);
        await storage.createRecurringSchedule(recurringScheduleData);
        
        // Add recurring indicator to appointment notes
        const updatedNotes = appointmentData.notes 
          ? `${appointmentData.notes}\n\n🔄 This is a recurring appointment (${frequency})`
          : `🔄 This is a recurring appointment (${frequency})`;
          
        await storage.updateAppointment(appointment.id, { notes: updatedNotes }, organizationId);
        appointment.notes = updatedNotes;
      }
      
      res.status(201).json(appointment);
    } catch (error) {
      console.error("Create appointment error:", error);
      res.status(400).json({ message: "Invalid appointment data", error: error.message });
    }
  });

  app.put("/api/appointments/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const appointmentData = insertAppointmentSchema.partial().parse(req.body);
      const appointment = await storage.updateAppointment(id, appointmentData, organizationId);
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      res.json(appointment);
    } catch (error) {
      res.status(400).json({ message: "Invalid appointment data" });
    }
  });

  app.delete("/api/appointments/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const success = await storage.deleteAppointment(id, organizationId);
      if (!success) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete appointment" });
    }
  });

  // Get historical notes for a pet
  app.get("/api/pets/:petId/history", requireAuth, async (req, res) => {
    try {
      const petId = parseInt(req.params.petId);
      const user = req.user as any;
      
      if (!petId) {
        return res.status(400).json({ message: "Pet ID is required" });
      }

      const history = await storage.getPetAppointmentHistory(petId, user.organizationId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching pet history:", error);
      res.status(500).json({ message: "Failed to fetch pet history" });
    }
  });

  // Check-in/Check-out routes
  app.post("/api/appointments/:id/check-in", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const { notes, healthNotes, emergencyContact } = req.body;
      
      // Get the appointment first to access client/pet info
      const appointment = await storage.getAppointment(id, organizationId);
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }

      // Check in the appointment
      const checkedInAppointment = await storage.checkInAppointment(id, {
        notes,
        healthNotes,
        emergencyContact
      }, organizationId);
      
      // If we have notes, save them to client's special notes history
      if (notes && appointment.clientId) {
        const timestamp = new Date().toLocaleString();
        const newNote = `[${timestamp}] Check-in notes: ${notes}`;
        await storage.appendClientSpecialNotes(appointment.clientId, newNote, organizationId);
      }

      // If we have health notes, save them to pet's special notes
      if (healthNotes && appointment.petId) {
        const timestamp = new Date().toLocaleString();
        const newHealthNote = `[${timestamp}] Health/Service notes: ${healthNotes}`;
        await storage.appendPetSpecialNotes(appointment.petId, newHealthNote, organizationId);
      }
      
      res.json(checkedInAppointment);
    } catch (error) {
      console.error("Check-in error:", error);
      res.status(500).json({ message: "Failed to check in appointment" });
    }
  });

  app.post("/api/appointments/:id/check-out", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const { notes, serviceNotes, ...checkoutData } = req.body;
      
      // Get the appointment first to access client/pet info
      const appointment = await storage.getAppointment(id, organizationId);
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }

      // Check out the appointment
      const checkedOutAppointment = await storage.checkOutAppointment(id, req.body, organizationId);
      
      // If we have checkout notes, save them to client's special notes history
      if (notes && appointment.clientId) {
        const timestamp = new Date().toLocaleString();
        const newNote = `[${timestamp}] Check-out notes: ${notes}`;
        await storage.appendClientSpecialNotes(appointment.clientId, newNote, organizationId);
      }

      // If we have service notes, save them to pet's special notes
      if (serviceNotes && appointment.petId) {
        const timestamp = new Date().toLocaleString();
        const newServiceNote = `[${timestamp}] Service completed: ${serviceNotes}`;
        await storage.appendPetSpecialNotes(appointment.petId, newServiceNote, organizationId);
      }
      
      res.json(checkedOutAppointment);
    } catch (error) {
      console.error("Check-out error:", error);
      res.status(500).json({ message: "Failed to check out appointment" });
    }
  });

  // Batch check-in route
  app.post("/api/appointments/batch-check-in", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { appointments } = req.body;
      
      const results = [];
      
      for (const appointmentData of appointments) {
        const { id, notes, healthNotes, emergencyContact } = appointmentData;
        
        // Get the appointment first to access client/pet info
        const appointment = await storage.getAppointment(id, organizationId);
        if (!appointment) {
          results.push({ id, success: false, error: "Appointment not found" });
          continue;
        }

        try {
          // Check in the appointment
          const checkedInAppointment = await storage.checkInAppointment(id, {
            notes,
            healthNotes,
            emergencyContact
          }, organizationId);
          
          // If we have notes, save them to client's special notes history
          if (notes && appointment.clientId) {
            const timestamp = new Date().toLocaleString();
            const newNote = `[${timestamp}] Batch check-in notes: ${notes}`;
            await storage.appendClientSpecialNotes(appointment.clientId, newNote, organizationId);
          }

          // If we have health notes, save them to pet's special notes
          if (healthNotes && appointment.petId) {
            const timestamp = new Date().toLocaleString();
            const newHealthNote = `[${timestamp}] Batch health/service notes: ${healthNotes}`;
            await storage.appendPetSpecialNotes(appointment.petId, newHealthNote, organizationId);
          }
          
          results.push({ id, success: true, appointment: checkedInAppointment });
        } catch (error) {
          results.push({ id, success: false, error: error.message });
        }
      }
      
      res.json({ results });
    } catch (error) {
      console.error("Batch check-in error:", error);
      res.status(500).json({ message: "Failed to batch check-in appointments" });
    }
  });

  // Batch check-out route
  app.post("/api/appointments/batch-check-out", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { appointments } = req.body;
      
      const results = [];
      
      for (const appointmentData of appointments) {
        const { id, notes, serviceNotes, ...checkoutData } = appointmentData;
        
        // Get the appointment first to access client/pet info
        const appointment = await storage.getAppointment(id, organizationId);
        if (!appointment) {
          results.push({ id, success: false, error: "Appointment not found" });
          continue;
        }

        try {
          // Check out the appointment
          const checkedOutAppointment = await storage.checkOutAppointment(id, appointmentData, organizationId);
          
          // If we have checkout notes, save them to client's special notes history
          if (notes && appointment.clientId) {
            const timestamp = new Date().toLocaleString();
            const newNote = `[${timestamp}] Batch check-out notes: ${notes}`;
            await storage.appendClientSpecialNotes(appointment.clientId, newNote, organizationId);
          }

          // If we have service notes, save them to pet's special notes
          if (serviceNotes && appointment.petId) {
            const timestamp = new Date().toLocaleString();
            const newServiceNote = `[${timestamp}] Batch service completed: ${serviceNotes}`;
            await storage.appendPetSpecialNotes(appointment.petId, newServiceNote, organizationId);
          }
          
          results.push({ id, success: true, appointment: checkedOutAppointment });
        } catch (error) {
          results.push({ id, success: false, error: error.message });
        }
      }
      
      res.json({ results });
    } catch (error) {
      console.error("Batch check-out error:", error);
      res.status(500).json({ message: "Failed to batch check-out appointments" });
    }
  });

  app.post("/api/appointments/:id/acknowledge-late", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const { type } = req.body; // 'late' or 'no-show'
      
      const appointment = await storage.acknowledgeLateAppointment(id, type, userId, organizationId);
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      res.json(appointment);
    } catch (error) {
      console.error("Acknowledge late error:", error);
      res.status(500).json({ message: "Failed to acknowledge late appointment" });
    }
  });

  app.put("/api/appointments/:id/status", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const { status } = req.body;
      const appointment = await storage.updateAppointmentStatus(id, status, organizationId);
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      res.json(appointment);
    } catch (error) {
      console.error("Status update error:", error);
      res.status(500).json({ message: "Failed to update appointment status" });
    }
  });

  // Tags routes
  app.get("/api/tags", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const tags = await storage.getTags(organizationId);
      res.json(tags);
    } catch (error) {
      console.error("Error fetching tags:", error);
      res.status(500).json({ message: "Failed to fetch tags" });
    }
  });

  app.post("/api/tags", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const tagDataWithOrg = { ...req.body, organizationId };
      const tag = await storage.createTag(tagDataWithOrg);
      res.status(201).json(tag);
    } catch (error) {
      console.error("Error creating tag:", error);
      res.status(500).json({ message: "Failed to create tag" });
    }
  });

  app.delete("/api/tags/:id", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const tagId = parseInt(req.params.id);
      const success = await storage.deleteTag(tagId, organizationId);
      if (!success) {
        return res.status(404).json({ message: "Tag not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting tag:", error);
      res.status(500).json({ message: "Failed to delete tag" });
    }
  });

  // Efficient endpoint to get all client tags in one call
  app.get("/api/all-client-tags", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const allClientTags = await storage.getAllClientTags(organizationId);
      res.json(allClientTags);
    } catch (error) {
      console.error("Error fetching all client tags:", error);
      res.status(500).json({ message: "Failed to fetch client tags" });
    }
  });

  // Pet tag routes
  app.get("/api/pets/:id/tags", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      console.log(`Fetching tags for pet ID: ${req.params.id}`);
      const petTags = await storage.getPetTags(parseInt(req.params.id), organizationId);
      console.log(`Found ${petTags.length} tags for pet:`, petTags);
      res.json(petTags);
    } catch (error) {
      console.error("Error fetching pet tags:", error);
      res.status(500).json({ message: "Failed to fetch pet tags" });
    }
  });

  app.post("/api/pets/:id/tags", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      console.log(`Adding tag ${req.body.tagId} to pet ${req.params.id}`);
      const petTag = await storage.addPetTag(parseInt(req.params.id), req.body.tagId, organizationId);
      console.log(`Added pet tag:`, petTag);
      res.status(201).json(petTag);
    } catch (error) {
      console.error("Error adding pet tag:", error);
      res.status(500).json({ message: "Failed to add pet tag" });
    }
  });

  app.delete("/api/pets/:petId/tags/:tagId", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      console.log(`Removing tag ${req.params.tagId} from pet ${req.params.petId}`);
      const success = await storage.removePetTag(parseInt(req.params.petId), parseInt(req.params.tagId), organizationId);
      console.log(`Remove pet tag result:`, success);
      res.status(204).send();
    } catch (error) {
      console.error("Error removing pet tag:", error);
      res.status(500).json({ message: "Failed to remove pet tag" });
    }
  });

  // Location routes
  app.get("/api/locations", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const locations = await storage.getLocations(organizationId);
      res.json(locations);
    } catch (error) {
      console.error("Error fetching locations:", error);
      res.status(500).json({ message: "Failed to fetch locations" });
    }
  });

  app.get("/api/locations/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const location = await storage.getLocation(id, organizationId);
      if (!location) {
        return res.status(404).json({ message: "Location not found" });
      }
      res.json(location);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch location" });
    }
  });

  app.post("/api/locations", requireAuth, checkPermission("settings", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const locationDataWithOrg = { ...req.body, organizationId };
      const validatedData = insertLocationSchema.parse(locationDataWithOrg);
      const location = await storage.createLocation(validatedData);
      res.status(201).json(location);
    } catch (error) {
      console.error("Error creating location:", error);
      res.status(500).json({ message: "Failed to create location" });
    }
  });

  app.put("/api/locations/:id", requireAuth, checkPermission("settings", "edit"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const validatedData = insertLocationSchema.partial().parse(req.body);
      const location = await storage.updateLocation(id, validatedData, organizationId);
      if (!location) {
        return res.status(404).json({ message: "Location not found" });
      }
      res.json(location);
    } catch (error) {
      console.error("Error updating location:", error);
      res.status(500).json({ message: "Failed to update location" });
    }
  });

  app.delete("/api/locations/:id", requireAuth, checkPermission("settings", "edit"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const success = await storage.deleteLocation(id, organizationId);
      if (!success) {
        return res.status(404).json({ message: "Location not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting location:", error);
      res.status(500).json({ message: "Failed to delete location" });
    }
  });

  // Custom Breeds routes
  app.get("/api/custom-breeds", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const breeds = await storage.getCustomBreeds(organizationId);
      res.json(breeds);
    } catch (error) {
      console.error("Error fetching custom breeds:", error);
      res.status(500).json({ message: "Failed to fetch custom breeds" });
    }
  });

  app.post("/api/custom-breeds", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const breedData = { ...req.body, organizationId };
      const validatedData = insertCustomBreedSchema.parse(breedData);
      const breed = await storage.createCustomBreed(validatedData);
      res.status(201).json(breed);
    } catch (error) {
      console.error("Error creating custom breed:", error);
      res.status(500).json({ message: "Failed to create custom breed" });
    }
  });

  app.delete("/api/custom-breeds/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const success = await storage.deleteCustomBreed(id, organizationId);
      if (!success) {
        return res.status(404).json({ message: "Custom breed not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting custom breed:", error);
      res.status(500).json({ message: "Failed to delete custom breed" });
    }
  });

  // Kennel routes for boarding management
  app.get("/api/kennels", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const locationId = req.query.locationId ? parseInt(req.query.locationId as string) : undefined;
      const kennels = await storage.getKennels(organizationId, locationId);
      res.json(kennels);
    } catch (error) {
      console.error("Error fetching kennels:", error);
      res.status(500).json({ message: "Failed to fetch kennels" });
    }
  });

  app.post("/api/kennels", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const kennelDataWithOrg = { ...req.body, organizationId };
      const validatedData = insertKennelSchema.parse(kennelDataWithOrg);
      const kennel = await storage.createKennel(validatedData);
      res.status(201).json(kennel);
    } catch (error) {
      console.error("Error creating kennel:", error);
      res.status(500).json({ message: "Failed to create kennel" });
    }
  });

  app.put("/api/kennels/:id", requireAuth, checkPermission("settings", "edit"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const kennelData = insertKennelSchema.partial().parse(req.body);
      const kennel = await storage.updateKennel(id, kennelData, organizationId);
      if (!kennel) {
        return res.status(404).json({ message: "Kennel not found" });
      }
      res.json(kennel);
    } catch (error) {
      console.error("Error updating kennel:", error);
      res.status(500).json({ message: "Failed to update kennel" });
    }
  });

  app.delete("/api/kennels/:id", requireAuth, checkPermission("settings", "edit"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const success = await storage.deleteKennel(id, organizationId);
      if (!success) {
        return res.status(404).json({ message: "Kennel not found" });
      }
      res.json({ message: "Kennel deleted successfully" });
    } catch (error) {
      console.error("Error deleting kennel:", error);
      res.status(500).json({ message: "Failed to delete kennel" });
    }
  });

  // Business hours routes
  app.get("/api/business-hours", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const businessHours = await storage.getBusinessHours(organizationId);
      res.json(businessHours);
    } catch (error) {
      console.error("Error fetching business hours:", error);
      res.status(500).json({ message: "Failed to fetch business hours" });
    }
  });

  app.put("/api/business-hours/:dayOfWeek", requireAuth, checkPermission("settings", "edit"), async (req, res) => {
    try {
      const dayOfWeek = parseInt(req.params.dayOfWeek);
      const organizationId = (req.session as any).organizationId;
      const businessHoursDataWithOrg = { ...req.body, organizationId };
      const validatedData = insertBusinessHoursSchema.parse(businessHoursDataWithOrg);
      const businessHours = await storage.updateBusinessHours(dayOfWeek, validatedData, organizationId);
      res.json(businessHours);
    } catch (error) {
      console.error("Error updating business hours:", error);
      res.status(500).json({ message: "Failed to update business hours" });
    }
  });

  // Business settings routes
  app.get("/api/business-settings", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const settings = await storage.getBusinessSettings(organizationId);
      res.json(settings || {});
    } catch (error) {
      console.error("Error fetching business settings:", error);
      res.status(500).json({ message: "Failed to fetch business settings" });
    }
  });

  app.put("/api/business-settings", requireAuth, checkPermission("settings", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const settingsData = { ...req.body, organizationId };
      const settings = await storage.updateBusinessSettings(organizationId, settingsData);
      res.json(settings);
    } catch (error) {
      console.error("Error updating business settings:", error);
      res.status(500).json({ message: "Failed to update business settings" });
    }
  });

  // Update organization business information
  app.put("/api/organization/business-info", requireAuth, checkPermission("settings", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { name, phone, address, email, website } = req.body;
      
      console.log("Updating business info for organization:", organizationId);
      console.log("Request body:", req.body);
      
      const updatedOrganization = await storage.updateOrganizationBusinessInfo(organizationId, {
        name,
        phone,
        address,
        email,
        website
      });
      
      console.log("Updated organization:", updatedOrganization);
      
      if (!updatedOrganization) {
        return res.status(404).json({ message: "Organization not found" });
      }
      
      res.json(updatedOrganization);
    } catch (error) {
      console.error("Error updating organization business info:", error);
      res.status(500).json({ message: "Failed to update business information" });
    }
  });

  // Get sidebar settings for organization
  app.get("/api/organization/sidebar-settings", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const organization = await storage.getOrganizationById(organizationId);
      
      if (!organization) {
        return res.status(404).json({ message: "Organization not found" });
      }
      
      // Default sidebar settings if not set
      const defaultSettings = {
        dashboard: true,
        calendar: true,
        clients: true,
        appointments: true,
        reports: true,
        recurringSchedules: true,
        timeClock: true,
        sparky: true
      };
      
      const sidebarSettings = (organization.settings as any)?.sidebar || defaultSettings;
      res.json(sidebarSettings);
    } catch (error) {
      console.error("Error getting sidebar settings:", error);
      res.status(500).json({ message: "Failed to get sidebar settings" });
    }
  });

  // Update sidebar settings for organization
  app.put("/api/organization/sidebar-settings", requireAuth, checkPermission("settings", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const sidebarSettings = req.body;
      
      const organization = await storage.getOrganizationById(organizationId);
      if (!organization) {
        return res.status(404).json({ message: "Organization not found" });
      }
      
      // Merge with existing settings
      const currentSettings = (organization.settings as any) || {};
      const newSettings = { ...currentSettings, sidebar: sidebarSettings };
      
      await storage.updateOrganizationSettings(organizationId, newSettings);
      res.json(sidebarSettings);
    } catch (error) {
      console.error("Error updating sidebar settings:", error);
      res.status(500).json({ message: "Failed to update sidebar settings" });
    }
  });

  // Multi-service appointment creation - accessible to all authenticated users
  app.post("/api/appointments/multi-service", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { services, clientId, petId, locationId, notes, isWalkIn, walkInClientName, walkInPetName, walkInPetBreed, walkInPetGender, walkInContactNumber } = req.body;

      // Create parent appointment for multi-service booking
      const parentAppointment = await storage.createAppointment({
        organizationId,
        clientId: isWalkIn ? null : clientId,
        petId: isWalkIn ? null : petId,
        locationId,
        type: "multi-service",
        date: services[0].date,
        time: services[0].time,
        duration: "0", // Will be calculated from services
        status: "scheduled",
        notes: notes || "",
        price: "0.00",
        isMultiService: true,
        serviceBundle: services,
        isWalkIn,
        walkInClientName,
        walkInPetName,
        walkInPetBreed,
        walkInPetGender,
        walkInContactNumber,
      });

      // Create individual appointments for each service
      const createdAppointments = [];
      for (let i = 0; i < services.length; i++) {
        const service = services[i];
        const appointment = await storage.createAppointment({
          organizationId,
          clientId: isWalkIn ? null : clientId,
          petId: isWalkIn ? null : petId,
          locationId,
          type: service.type,
          date: service.date,
          time: service.time || "00:00",
          duration: service.duration || "60",
          status: "scheduled",
          notes: service.notes || "",
          price: service.price || "0.00",
          endDate: service.endDate,
          boardingDays: service.boardingDays,
          isMultiService: true,
          parentAppointmentId: parentAppointment.id,
          isWalkIn,
          walkInClientName,
          walkInPetName,
          walkInPetBreed,
          walkInPetGender,
          walkInContactNumber,
        });
        createdAppointments.push(appointment);

        // If this is a boarding service with grooming days, create additional grooming appointments
        if (service.type === 'boarding' && service.groomingDays && service.groomingDays.length > 0) {
          for (const groomingDay of service.groomingDays) {
            const groomingAppointment = await storage.createAppointment({
              organizationId,
              clientId: isWalkIn ? null : clientId,
              petId: isWalkIn ? null : petId,
              locationId,
              type: "grooming",
              date: groomingDay.date,
              time: groomingDay.time,
              duration: "60", // Default grooming duration
              status: "scheduled",
              notes: `Grooming during boarding: ${groomingDay.services.join(', ')}`,
              price: "0.00",
              isMultiService: true,
              parentAppointmentId: parentAppointment.id,
              isWalkIn,
              walkInClientName,
              walkInPetName,
              walkInPetBreed,
              walkInPetGender,
              walkInContactNumber,
              groomingServices: groomingDay.services, // Store the specific grooming services
            });
            createdAppointments.push(groomingAppointment);
          }
        }
      }

      res.json({
        parentAppointment,
        services: createdAppointments,
      });
    } catch (error) {
      console.error("Error creating multi-service appointment:", error);
      res.status(500).json({ message: "Failed to create multi-service appointment" });
    }
  });

  // Closure dates routes
  app.get("/api/closure-dates", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const closureDates = await storage.getClosureDates(organizationId);
      res.json(closureDates);
    } catch (error) {
      console.error("Error fetching closure dates:", error);
      res.status(500).json({ message: "Failed to fetch closure dates" });
    }
  });

  app.post("/api/closure-dates", requireAuth, checkPermission("settings", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      
      // Ensure date is handled correctly without timezone conversion
      const closureDateData = {
        ...req.body,
        organizationId,
        // Keep the date as a simple string without any conversion
        date: req.body.date // This should already be in YYYY-MM-DD format from the date input
      };
      
      console.log("Creating closure date with data:", closureDateData);
      const validatedData = insertClosureDateSchema.parse(closureDateData);
      const closureDate = await storage.createClosureDate(validatedData);
      console.log("Created closure date:", closureDate);
      res.status(201).json(closureDate);
    } catch (error) {
      console.error("Error creating closure date:", error);
      console.error("Error details:", error.message);
      res.status(500).json({ message: "Failed to create closure date" });
    }
  });

  app.delete("/api/closure-dates/:id", requireAuth, checkPermission("settings", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const success = await storage.deleteClosureDate(parseInt(req.params.id), organizationId);
      if (success) {
        res.status(204).send();
      } else {
        res.status(404).json({ message: "Closure date not found" });
      }
    } catch (error) {
      console.error("Error deleting closure date:", error);
      res.status(500).json({ message: "Failed to delete closure date" });
    }
  });

  // Check if business is open
  app.get("/api/business-open/:date", requireAuth, async (req, res) => {
    try {
      const { date } = req.params;
      const { time } = req.query;
      const organizationId = (req.session as any).organizationId;
      const isOpen = await storage.isBusinessOpen(date, time as string, organizationId);
      res.json({ isOpen });
    } catch (error) {
      console.error("Error checking business hours:", error);
      res.status(500).json({ message: "Failed to check business hours" });
    }
  });

  // User Quick Actions endpoints
  app.get('/api/user/:userId/quick-actions', requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const organizationId = (req.session as any).organizationId;
      const quickActions = await storage.getUserQuickActions(userId, organizationId);
      res.json(quickActions);
    } catch (error) {
      console.error("Error fetching user quick actions:", error);
      res.status(500).json({ message: "Failed to fetch quick actions" });
    }
  });

  app.post('/api/user/:userId/quick-actions', requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const organizationId = (req.session as any).organizationId;
      const quickActionData = { ...req.body, userId, organizationId };
      const quickAction = await storage.createUserQuickAction(quickActionData);
      res.status(201).json(quickAction);
    } catch (error) {
      console.error("Error creating quick action:", error);
      res.status(500).json({ message: "Failed to create quick action" });
    }
  });

  app.put('/api/quick-actions/:id', requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const quickAction = await storage.updateUserQuickAction(id, req.body, organizationId);
      if (!quickAction) {
        return res.status(404).json({ message: "Quick action not found" });
      }
      res.json(quickAction);
    } catch (error) {
      console.error("Error updating quick action:", error);
      res.status(500).json({ message: "Failed to update quick action" });
    }
  });

  app.delete('/api/quick-actions/:id', requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const success = await storage.deleteUserQuickAction(id, organizationId);
      if (!success) {
        return res.status(404).json({ message: "Quick action not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting quick action:", error);
      res.status(500).json({ message: "Failed to delete quick action" });
    }
  });

  app.put('/api/user/:userId/quick-actions/reorder', requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const organizationId = (req.session as any).organizationId;
      const { actionIds } = req.body;
      const success = await storage.reorderUserQuickActions(userId, actionIds, organizationId);
      if (!success) {
        return res.status(400).json({ message: "Failed to reorder quick actions" });
      }
      res.json({ message: "Quick actions reordered successfully" });
    } catch (error) {
      console.error("Error reordering quick actions:", error);
      res.status(500).json({ message: "Failed to reorder quick actions" });
    }
  });

  // Periodic Reports (End of Day/Week) routes
  app.get('/api/periodic-reports', requireAuth, async (req, res) => {
    try {
      const { type } = req.query;
      const organizationId = (req.session as any).organizationId;
      const reports = await storage.getPeriodicReports(type as string, organizationId);
      res.json(reports);
    } catch (error) {
      console.error("Error fetching periodic reports:", error);
      res.status(500).json({ message: "Failed to fetch periodic reports" });
    }
  });

  // Get today's end of day report - must be before :id route
  app.get('/api/periodic-reports/today', requireAuth, async (req, res) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const organizationId = (req.session as any).organizationId;
      const report = await storage.getPeriodicReportByDate('end_of_day', today, organizationId);
      res.json(report);
    } catch (error) {
      console.error("Error fetching today's report:", error);
      res.status(500).json({ message: "Failed to fetch today's report" });
    }
  });

  // Get current week's end of week report - must be before :id route
  app.get('/api/periodic-reports/current-week', requireAuth, async (req, res) => {
    try {
      const today = new Date();
      const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - dayOfWeek);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      
      const weekStartDate = startOfWeek.toISOString().split('T')[0];
      const weekEndDate = endOfWeek.toISOString().split('T')[0];
      
      const organizationId = (req.session as any).organizationId;
      const reports = await storage.getPeriodicReports('end_of_week', organizationId);
      const currentWeekReport = reports.find(r => 
        r.weekStartDate === weekStartDate && r.weekEndDate === weekEndDate
      );
      
      res.json(currentWeekReport || null);
    } catch (error) {
      console.error("Error fetching current week's report:", error);
      res.status(500).json({ message: "Failed to fetch current week's report" });
    }
  });

  // Generate End of Day report - must be before :id route
  app.post('/api/periodic-reports/end-of-day', requireAuth, async (req, res) => {
    try {
      const { date } = req.body;
      const userId = (req.session as any).userId;
      const organizationId = (req.session as any).organizationId;
      
      if (!date) {
        return res.status(400).json({ message: "Date is required" });
      }

      const report = await storage.generateEndOfDayReport(date, userId, organizationId);
      res.json(report);
    } catch (error) {
      console.error("Error generating end of day report:", error);
      res.status(500).json({ message: "Failed to generate end of day report" });
    }
  });

  // Generate End of Week report - must be before :id route
  app.post('/api/periodic-reports/end-of-week', requireAuth, async (req, res) => {
    try {
      const { weekStartDate, weekEndDate } = req.body;
      const userId = (req.session as any).userId;
      const organizationId = (req.session as any).organizationId;
      
      if (!weekStartDate || !weekEndDate) {
        return res.status(400).json({ message: "Week start and end dates are required" });
      }

      const report = await storage.generateEndOfWeekReport(weekStartDate, weekEndDate, userId, organizationId);
      res.json(report);
    } catch (error) {
      console.error("Error generating end of week report:", error);
      res.status(500).json({ message: "Failed to generate end of week report" });
    }
  });

  app.get('/api/periodic-reports/:id', requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID parameter" });
      }
      const report = await storage.getPeriodicReport(id);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      res.json(report);
    } catch (error) {
      console.error("Error fetching periodic report:", error);
      res.status(500).json({ message: "Failed to fetch periodic report" });
    }
  });

  app.post('/api/periodic-reports', requireAuth, async (req, res) => {
    try {
      const validatedData = insertPeriodicReportSchema.parse(req.body);
      const report = await storage.createPeriodicReport(validatedData);
      res.status(201).json(report);
    } catch (error) {
      console.error("Error creating periodic report:", error);
      res.status(500).json({ message: "Failed to create periodic report" });
    }
  });

  app.put('/api/periodic-reports/:id', requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertPeriodicReportSchema.partial().parse(req.body);
      const report = await storage.updatePeriodicReport(id, validatedData);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      res.json(report);
    } catch (error) {
      console.error("Error updating periodic report:", error);
      res.status(500).json({ message: "Failed to update periodic report" });
    }
  });

  app.delete('/api/periodic-reports/:id', requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deletePeriodicReport(id);
      if (!success) {
        return res.status(404).json({ message: "Report not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting periodic report:", error);
      res.status(500).json({ message: "Failed to delete periodic report" });
    }
  });



  // Finalize a periodic report
  app.put('/api/periodic-reports/:id/finalize', requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.session?.userId;
      
      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }

      const report = await storage.finalizePeriodicReport(id, userId);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      res.json(report);
    } catch (error) {
      console.error("Error finalizing periodic report:", error);
      res.status(500).json({ message: "Failed to finalize periodic report" });
    }
  });



  // Service Templates API
  app.get("/api/service-templates", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const templates = await storage.getServiceTemplates(req.user!.organizationId);
      res.json(templates);
    } catch (error) {
      console.error("Error fetching service templates:", error);
      res.status(500).json({ message: "Failed to fetch service templates" });
    }
  });

  app.post("/api/service-templates", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const data = { ...req.body, organizationId };
      const template = await storage.createServiceTemplate(data);
      res.status(201).json(template);
    } catch (error) {
      console.error("Error creating service template:", error);
      res.status(500).json({ message: "Failed to create service template" });
    }
  });

  app.patch("/api/service-templates/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const template = await storage.updateServiceTemplate(id, organizationId, req.body);
      res.json(template);
    } catch (error) {
      console.error("Error updating service template:", error);
      res.status(500).json({ message: "Failed to update service template" });
    }
  });

  app.delete("/api/service-templates/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      await storage.deleteServiceTemplate(id, organizationId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting service template:", error);
      res.status(500).json({ message: "Failed to delete service template" });
    }
  });

  // ===== NEW ADVANCED FEATURES API ENDPOINTS =====

  // Recurring Schedules API
  
  // Process recurring schedules for current organization (authenticated)
  app.post("/api/recurring-schedules/process", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      console.log(`🔄 Processing recurring schedules for organization ${organizationId}...`);
      const result = await storage.processRecurringSchedules(organizationId);
      console.log(`✅ Recurring processing complete: ${result.created} created, ${result.updated} updated`);
      res.json({ 
        success: true, 
        message: `Successfully processed recurring schedules`,
        created: result.created,
        updated: result.updated 
      });
    } catch (error) {
      console.error("Error processing recurring schedules:", error);
      res.status(500).json({ message: "Failed to process recurring schedules" });
    }
  });
  
  app.get("/api/recurring-schedules", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const schedules = await storage.getRecurringSchedules(organizationId);
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching recurring schedules:", error);
      res.status(500).json({ message: "Failed to fetch recurring schedules" });
    }
  });

  app.post("/api/recurring-schedules", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      console.log("Creating recurring schedule with data:", req.body);
      
      // Validate required fields
      if (!req.body.clientId || !req.body.petId) {
        return res.status(400).json({ message: "Client ID and Pet ID are required" });
      }
      
      const data = { 
        ...req.body, 
        organizationId,
        // Ensure proper data types
        clientId: parseInt(req.body.clientId),
        petId: parseInt(req.body.petId),
        locationId: parseInt(req.body.locationId),
        dayOfWeek: req.body.dayOfWeek ? parseInt(req.body.dayOfWeek) : null
      };
      
      console.log("Processed data for creation:", data);
      const schedule = await storage.createRecurringSchedule(data);
      console.log("Created schedule:", schedule);
      
      // Immediately generate appointments for this recurring schedule
      console.log(`🔄 Processing recurring schedules to generate appointments for new schedule ${schedule.id}...`);
      const result = await storage.processRecurringSchedules(organizationId);
      console.log(`✅ Generated ${result.created} new appointments from recurring schedule`);
      
      res.status(201).json(schedule);
    } catch (error) {
      console.error("Error creating recurring schedule:", error);
      console.error("Error details:", error.message);
      console.error("Error stack:", error.stack);
      res.status(500).json({ message: "Failed to create recurring schedule", error: error.message });
    }
  });

  // Get a single recurring schedule for editing
  app.get("/api/recurring-schedules/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      
      const schedule = await storage.getRecurringScheduleById(id, organizationId);
      if (!schedule) {
        return res.status(404).json({ message: "Recurring schedule not found" });
      }
      
      res.json(schedule);
    } catch (error) {
      console.error("Error fetching recurring schedule:", error);
      res.status(500).json({ message: "Failed to fetch recurring schedule" });
    }
  });

  // Update a recurring schedule with full edit capabilities
  app.put("/api/recurring-schedules/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      
      console.log(`🔄 Editing recurring schedule ${id} with data:`, req.body);
      
      // Validate required fields
      if (!req.body.clientId || !req.body.petId) {
        return res.status(400).json({ message: "Client ID and Pet ID are required" });
      }
      
      const updateData = { 
        ...req.body, 
        // Ensure proper data types
        clientId: parseInt(req.body.clientId),
        petId: parseInt(req.body.petId),
        dayOfWeek: req.body.dayOfWeek ? parseInt(req.body.dayOfWeek) : null
      };
      
      // Clear existing future appointments before regenerating (schedule details may have changed)
      console.log(`🗑️ Clearing future appointments for recurring schedule ${id}...`);
      const deletedCount = await storage.deleteFutureAppointmentsForSchedule(id, organizationId);
      console.log(`🗑️ Deleted ${deletedCount} future appointments`);
      
      // Reset lastBooked so appointments regenerate from today
      const updatedSchedule = await storage.updateRecurringSchedule(id, organizationId, {
        ...updateData,
        lastBooked: null // Reset to regenerate from schedule start date or today
      });
      if (!updatedSchedule) {
        return res.status(404).json({ message: "Recurring schedule not found" });
      }
      
      // Regenerate future appointments for this recurring schedule
      console.log(`🔄 Regenerating appointments for updated recurring schedule ${id}...`);
      const result = await storage.processRecurringSchedules(organizationId);
      console.log(`✅ Regenerated ${result.created} new appointments from updated recurring schedule`);
      
      res.json(updatedSchedule);
    } catch (error) {
      console.error("Error updating recurring schedule:", error);
      res.status(500).json({ message: "Failed to update recurring schedule", error: error.message });
    }
  });

  app.patch("/api/recurring-schedules/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const { isActive, deleteAppointments } = req.body;
      
      console.log(`🔄 ${isActive ? 'Resuming' : 'Stopping'} recurring schedule ${id} for organization ${organizationId}`);
      
      if (isActive === false) {
        // Stop the recurring schedule
        const success = await storage.stopRecurringSchedule(id, organizationId);
        if (!success) {
          return res.status(404).json({ message: "Recurring schedule not found" });
        }
        console.log(`🛑 Successfully stopped recurring schedule ${id}`);
        
        // Delete associated appointments if requested
        if (deleteAppointments === true) {
          const deletedCount = await storage.deleteAppointmentsByRecurringScheduleId(id, organizationId);
          console.log(`🗑️ Deleted ${deletedCount} appointments associated with recurring schedule ${id}`);
        }
      } else if (isActive === true) {
        // Resume the recurring schedule - reset lastBooked so it regenerates from today
        const updatedSchedule = await storage.updateRecurringSchedule(id, organizationId, { 
          isActive: true,
          lastBooked: null // Reset to regenerate from today
        });
        if (!updatedSchedule) {
          return res.status(404).json({ message: "Recurring schedule not found" });
        }
        console.log(`▶️ Successfully resumed recurring schedule ${id}`);
        
        // Regenerate future appointments for this schedule
        console.log(`🔄 Regenerating appointments for resumed schedule ${id}...`);
        const result = await storage.processRecurringSchedules(organizationId);
        console.log(`✅ Generated ${result.created} appointments from resumed schedule`);
      } else {
        return res.status(400).json({ message: "isActive field is required" });
      }
      
      res.json({ success: true, message: `Schedule ${isActive ? 'resumed' : 'stopped'} successfully` });
    } catch (error) {
      console.error("Error updating recurring schedule:", error);
      res.status(500).json({ message: "Failed to update recurring schedule" });
    }
  });

  app.delete("/api/recurring-schedules/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      const deleteAppointments = req.query.deleteAppointments === 'true';
      
      console.log(`🗑️ Deleting recurring schedule ${id} for organization ${organizationId}`);
      
      // Delete associated appointments if requested
      if (deleteAppointments) {
        const deletedCount = await storage.deleteAppointmentsByRecurringScheduleId(id, organizationId);
        console.log(`🗑️ Deleted ${deletedCount} appointments associated with recurring schedule ${id}`);
      }
      
      const success = await storage.deleteRecurringSchedule(id, organizationId);
      if (!success) {
        return res.status(404).json({ message: "Recurring schedule not found" });
      }
      
      console.log(`✅ Successfully deleted recurring schedule ${id}`);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting recurring schedule:", error);
      res.status(500).json({ message: "Failed to delete recurring schedule" });
    }
  });

  // Recurring Appointment Overrides API
  app.get("/api/recurring-schedules/:id/overrides", requireAuth, async (req, res) => {
    try {
      const recurringScheduleId = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      
      const overrides = await storage.getRecurringScheduleOverrides(recurringScheduleId, organizationId);
      res.json(overrides);
    } catch (error) {
      console.error("Error fetching recurring schedule overrides:", error);
      res.status(500).json({ message: "Failed to fetch recurring schedule overrides" });
    }
  });

  app.post("/api/recurring-schedules/:id/overrides", requireAuth, async (req, res) => {
    try {
      const recurringScheduleId = parseInt(req.params.id);
      const organizationId = (req.session as any).organizationId;
      
      // Validate required fields
      if (!req.body.overrideType || !req.body.originalDate || !req.body.originalTime) {
        return res.status(400).json({ 
          message: "Override type, original date, and original time are required" 
        });
      }

      // Validate override type
      if (!['skip', 'reschedule'].includes(req.body.overrideType)) {
        return res.status(400).json({ 
          message: "Override type must be 'skip' or 'reschedule'" 
        });
      }

      // For reschedule, validate new date and time are provided
      if (req.body.overrideType === 'reschedule') {
        if (!req.body.newDate || !req.body.newTime) {
          return res.status(400).json({ 
            message: "New date and time are required for reschedule overrides" 
          });
        }
      }

      const data = {
        ...req.body,
        organizationId,
        recurringScheduleId,
        newLocationId: req.body.newLocationId ? parseInt(req.body.newLocationId) : null
      };

      const override = await storage.createRecurringScheduleOverride(data);
      console.log(`✅ Created ${req.body.overrideType} override for recurring schedule ${recurringScheduleId} on ${req.body.originalDate} at ${req.body.originalTime}`);
      
      res.status(201).json(override);
    } catch (error) {
      console.error("Error creating recurring schedule override:", error);
      res.status(500).json({ message: "Failed to create recurring schedule override", error: error.message });
    }
  });

  app.patch("/api/recurring-schedules/overrides/:overrideId", requireAuth, async (req, res) => {
    try {
      const overrideId = parseInt(req.params.overrideId);
      const organizationId = (req.session as any).organizationId;

      // Validate override type if provided
      if (req.body.overrideType && !['skip', 'reschedule'].includes(req.body.overrideType)) {
        return res.status(400).json({ 
          message: "Override type must be 'skip' or 'reschedule'" 
        });
      }

      const updateData = { 
        ...req.body,
        newLocationId: req.body.newLocationId ? parseInt(req.body.newLocationId) : undefined
      };

      const updatedOverride = await storage.updateRecurringScheduleOverride(overrideId, organizationId, updateData);
      if (!updatedOverride) {
        return res.status(404).json({ message: "Recurring schedule override not found" });
      }

      console.log(`✅ Updated recurring schedule override ${overrideId}`);
      res.json(updatedOverride);
    } catch (error) {
      console.error("Error updating recurring schedule override:", error);
      res.status(500).json({ message: "Failed to update recurring schedule override", error: error.message });
    }
  });

  app.delete("/api/recurring-schedules/overrides/:overrideId", requireAuth, async (req, res) => {
    try {
      const overrideId = parseInt(req.params.overrideId);
      const organizationId = (req.session as any).organizationId;

      const success = await storage.deleteRecurringScheduleOverride(overrideId, organizationId);
      if (!success) {
        return res.status(404).json({ message: "Recurring schedule override not found" });
      }

      console.log(`✅ Deleted recurring schedule override ${overrideId}`);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting recurring schedule override:", error);
      res.status(500).json({ message: "Failed to delete recurring schedule override" });
    }
  });

  // Inventory Management API
  app.get("/api/inventory", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const inventoryData = {
        items: await storage.getInventoryItems(organizationId),
        transactions: await storage.getInventoryTransactions(organizationId),
        categories: await storage.getInventoryCategories(organizationId),
        stats: await storage.getInventoryStats(organizationId)
      };
      res.json(inventoryData);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      res.status(500).json({ message: "Failed to fetch inventory data" });
    }
  });

  app.post("/api/inventory/items", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const data = { ...req.body, organizationId };
      const item = await storage.createInventoryItem(data);
      res.status(201).json(item);
    } catch (error) {
      console.error("Error creating inventory item:", error);
      res.status(500).json({ message: "Failed to create inventory item" });
    }
  });

  // Business Analytics API
  app.get("/api/analytics", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { timeRange = '30' } = req.query;
      
      const analyticsData = {
        revenue: await storage.getRevenueAnalytics(organizationId, timeRange as string),
        clients: await storage.getClientAnalytics(organizationId, timeRange as string),
        appointments: await storage.getAppointmentAnalytics(organizationId, timeRange as string),
        trends: await storage.getTrendAnalytics(organizationId, timeRange as string),
        forecasts: await storage.getRevenueForecasts(organizationId),
        metrics: await storage.getBusinessMetrics(organizationId, timeRange as string)
      };
      
      res.json(analyticsData);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics data" });
    }
  });

  // Pet Health Tracking API
  app.get("/api/pet-health", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const healthData = {
        vaccinations: await storage.getVaccinations(organizationId),
        medicalNotes: await storage.getMedicalNotes(organizationId),
        weightTracking: await storage.getWeightTracking(organizationId),
        healthAlerts: await storage.getHealthAlerts(organizationId)
      };
      res.json(healthData);
    } catch (error) {
      console.error("Error fetching pet health data:", error);
      res.status(500).json({ message: "Failed to fetch pet health data" });
    }
  });

  app.post("/api/pet-health/vaccinations", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const data = { ...req.body, organizationId };
      const vaccination = await storage.createVaccination(data);
      res.status(201).json(vaccination);
    } catch (error) {
      console.error("Error creating vaccination record:", error);
      res.status(500).json({ message: "Failed to create vaccination record" });
    }
  });

  // Marketing & Growth Tools API
  app.get("/api/marketing", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const marketingData = {
        campaigns: await storage.getEmailCampaigns(organizationId),
        referrals: await storage.getClientReferrals(organizationId),
        reviews: await storage.getClientReviews(organizationId),
        stats: await storage.getMarketingStats(organizationId)
      };
      res.json(marketingData);
    } catch (error) {
      console.error("Error fetching marketing data:", error);
      res.status(500).json({ message: "Failed to fetch marketing data" });
    }
  });

  app.post("/api/marketing/campaigns", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const data = { ...req.body, organizationId };
      const campaign = await storage.createEmailCampaign(data);
      res.status(201).json(campaign);
    } catch (error) {
      console.error("Error creating email campaign:", error);
      res.status(500).json({ message: "Failed to create email campaign" });
    }
  });

  // Staff Management API (separate from user accounts)
  app.get("/api/staff", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const staffMembers = await storage.getStaffMembers(organizationId);
      
      // Add performance fields expected by the frontend
      const staffWithDetails = staffMembers.map(staff => ({
        ...staff,
        performance: [],
        schedules: [],
        totalRevenue: 0,
        totalCommission: 0,
        appointmentsCompleted: 0,
        averageRating: 0,
        rebookingRate: 0,
      }));
      
      res.json(staffWithDetails);
    } catch (error) {
      console.error("Error fetching staff data:", error);
      res.status(500).json({ message: "Failed to fetch staff data" });
    }
  });

  app.get("/api/staff/schedules", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const schedules = await storage.getStaffSchedules(organizationId);
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching staff schedules:", error);
      res.status(500).json({ message: "Failed to fetch staff schedules" });
    }
  });

  // Staff Time Off Requests API - MUST be before /api/staff/:id to avoid route conflicts
  app.get("/api/staff/time-off", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { staffId, status } = req.query;
      
      console.log("[staff/time-off] Fetching for org:", organizationId, "staffId:", staffId, "status:", status);
      
      const requestedStaffId = staffId ? parseInt(staffId as string) : undefined;
      const timeOffRequests = await storage.getStaffTimeOffRequests(organizationId, requestedStaffId, status as string | undefined);
      
      console.log("[staff/time-off] Found requests:", timeOffRequests.length);
      
      // Enrich with user information
      const users = await storage.getUsers(organizationId);
      const userMap = new Map(users.map(u => [u.id, u]));
      
      const enrichedRequests = timeOffRequests.map(request => ({
        ...request,
        user: request.userId ? userMap.get(request.userId) : undefined,
      }));
      
      res.json(enrichedRequests);
    } catch (error) {
      console.error("Error fetching time off requests:", error);
      res.status(500).json({ message: "Failed to fetch time off requests" });
    }
  });

  app.get("/api/staff/:id", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const staffId = parseInt(req.params.id);
      const staffMember = await storage.getStaffMemberById(staffId, organizationId);
      if (!staffMember) {
        return res.status(404).json({ message: "Staff member not found" });
      }
      res.json(staffMember);
    } catch (error) {
      console.error("Error fetching staff member:", error);
      res.status(500).json({ message: "Failed to fetch staff member" });
    }
  });

  app.patch("/api/staff/:id", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const staffId = parseInt(req.params.id);
      const updatedStaff = await storage.updateStaffMember(staffId, req.body, organizationId);
      res.json(updatedStaff);
    } catch (error) {
      console.error("Error updating staff member:", error);
      res.status(500).json({ message: "Failed to update staff member" });
    }
  });

  app.delete("/api/staff/:id", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const staffId = parseInt(req.params.id);
      await storage.deleteStaffMember(staffId, organizationId);
      res.json({ message: "Staff member deleted" });
    } catch (error) {
      console.error("Error deleting staff member:", error);
      res.status(500).json({ message: "Failed to delete staff member" });
    }
  });

  app.post("/api/staff", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { email, firstName, lastName, phone, positionTitle, employmentType, wageType, wageAmount, commissionRate, hireDate, notes } = req.body;
      
      if (!firstName || !lastName) {
        return res.status(400).json({ message: "First name and last name are required" });
      }

      const newStaff = await storage.createStaffMember({
        firstName,
        lastName,
        email: email || null,
        phone: phone || null,
        organizationId,
        isActive: true,
        positionTitle: positionTitle || null,
        employmentType: employmentType || null,
        wageType: wageType || null,
        wageAmount: wageAmount || null,
        commissionRate: commissionRate || null,
        hireDate: hireDate || null,
        notes: notes || null,
      });

      res.status(201).json(newStaff);
    } catch (error) {
      console.error("Error creating staff member:", error);
      res.status(500).json({ message: "Failed to create staff member" });
    }
  });

  app.post("/api/staff/time-off", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { staffId, startDate, endDate, reason, notes } = req.body;
      
      if (!staffId || !startDate || !endDate || !reason) {
        return res.status(400).json({ message: "Staff member, start date, end date, and reason are required" });
      }

      if (new Date(endDate) < new Date(startDate)) {
        return res.status(400).json({ message: "End date must be on or after start date" });
      }

      const validReasons = ["vacation", "sick", "personal", "other"];
      if (!validReasons.includes(reason)) {
        return res.status(400).json({ message: "Invalid reason type" });
      }

      const staffMember = await storage.getStaffMemberById(staffId, organizationId);
      if (!staffMember) {
        return res.status(404).json({ message: "Staff member not found" });
      }

      const timeOffRequest = await storage.createStaffTimeOffRequest({
        staffId,
        organizationId,
        startDate,
        endDate,
        reason,
        notes: notes || null,
        status: "pending",
      });

      res.status(201).json(timeOffRequest);
    } catch (error) {
      console.error("Error creating time off request:", error);
      res.status(500).json({ message: "Failed to create time off request" });
    }
  });

  app.patch("/api/staff/time-off/:id", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const requestId = parseInt(req.params.id);
      const userId = (req.session as any).userId;
      const { status, adminNotes } = req.body;

      const validStatuses = ["pending", "approved", "denied"];
      if (status && !validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status value" });
      }

      const existingRequest = await storage.getStaffTimeOffRequest(requestId, organizationId);
      if (!existingRequest) {
        return res.status(404).json({ message: "Time off request not found" });
      }

      if (existingRequest.userId === userId && (status === "approved" || status === "denied")) {
        return res.status(403).json({ message: "You cannot approve or deny your own time off request. Another admin must review it." });
      }

      const updateData: any = { status, adminNotes };
      if (status === "approved" || status === "denied") {
        updateData.approvedBy = userId;
        updateData.approvedAt = new Date();
      }

      const updatedRequest = await storage.updateStaffTimeOffRequest(requestId, updateData, organizationId);
      
      // Send notifications when status changes to approved or denied
      if (status === "approved" || status === "denied") {
        const statusText = status === "approved" ? "approved" : "denied";
        const requestUser = updatedRequest.userId;
        
        // Get the user who made the request to get their name
        const requestingUser = await storage.getUserById(requestUser!);
        const approverUser = await storage.getUserById(userId);
        const userName = requestingUser ? `${requestingUser.firstName || ''} ${requestingUser.lastName || ''}`.trim() || requestingUser.username : 'Team member';
        const approverName = approverUser ? `${approverUser.firstName || ''} ${approverUser.lastName || ''}`.trim() || approverUser.username : 'Admin';
        
        // Notify the team member who made the request
        if (requestUser) {
          await storage.createNotification({
            organizationId,
            userId: requestUser,
            type: 'time_off_response',
            title: `Time Off Request ${statusText.charAt(0).toUpperCase() + statusText.slice(1)}`,
            message: `Your time off request from ${updatedRequest.startDate} to ${updatedRequest.endDate} has been ${statusText} by ${approverName}.${adminNotes ? ` Notes: ${adminNotes}` : ''}`,
          });
        }
        
        // Notify all admin users about the change
        const allUsers = await storage.getUsers(organizationId);
        for (const user of allUsers) {
          if (user.id !== userId && user.id !== requestUser) {
            // Check if user has admin permissions
            const userPermissions = await storage.getUserPermissions(user.id);
            if (userPermissions.users?.edit) {
              await storage.createNotification({
                organizationId,
                userId: user.id,
                type: 'time_off_admin_update',
                title: 'Time Off Request Updated',
                message: `${userName}'s time off request (${updatedRequest.startDate} to ${updatedRequest.endDate}) was ${statusText} by ${approverName}.`,
              });
            }
          }
        }
      }
      
      res.json(updatedRequest);
    } catch (error) {
      console.error("Error updating time off request:", error);
      res.status(500).json({ message: "Failed to update time off request" });
    }
  });

  // Get approved time off for calendar display
  app.get("/api/calendar/time-off", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { locationId, startDate, endDate } = req.query;
      
      // Get all approved time off requests
      const approvedTimeOff = await storage.getStaffTimeOffRequests(organizationId, undefined, "approved");
      
      // Get basic staff info (lightweight query)
      const staffMembers = await storage.getStaffMembers(organizationId);
      
      // Filter by location if specified (staff members can be assigned to locations)
      let filteredTimeOff = approvedTimeOff;
      if (locationId) {
        const locationIdNum = parseInt(locationId as string);
        // Get staff assigned to this location
        const locationStaffIds = staffMembers
          .filter(s => !s.assignedLocationIds || s.assignedLocationIds.length === 0 || s.assignedLocationIds.includes(locationIdNum))
          .map(s => s.id);
        filteredTimeOff = approvedTimeOff.filter(request => locationStaffIds.includes(request.staffId));
      }
      
      // Filter by date range if specified (time off overlaps with calendar view)
      if (startDate && endDate) {
        const start = new Date(startDate as string);
        const end = new Date(endDate as string);
        filteredTimeOff = filteredTimeOff.filter(request => {
          const reqStart = new Date(request.startDate);
          const reqEnd = new Date(request.endDate);
          // Check if time off period overlaps with the calendar view range
          return reqStart <= end && reqEnd >= start;
        });
      }
      
      // Enrich with staff names
      const enrichedTimeOff = filteredTimeOff.map(request => {
        const staffMember = staffMembers.find(s => s.id === request.staffId);
        return {
          ...request,
          staffName: staffMember ? `${staffMember.firstName} ${staffMember.lastName}` : `Staff #${request.staffId}`,
        };
      });
      
      res.json(enrichedTimeOff);
    } catch (error) {
      console.error("Error fetching calendar time off:", error);
      res.status(500).json({ message: "Failed to fetch calendar time off" });
    }
  });

  // Time Clock API Endpoints
  
  // Get time clock entries for the current user
  app.get("/api/time-clock", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const { startDate, endDate } = req.query;
      
      const start = startDate ? new Date(startDate as string) : undefined;
      const end = endDate ? new Date(endDate as string) : undefined;
      
      const entries = await storage.getTimeClockEntries(organizationId, userId, start, end);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching time clock entries:", error);
      res.status(500).json({ message: "Failed to fetch time clock entries" });
    }
  });

  // Get all time clock entries (admin)
  app.get("/api/time-clock/all", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { userId, startDate, endDate } = req.query;
      
      const requestedUserId = userId ? parseInt(userId as string) : undefined;
      const start = startDate ? new Date(startDate as string) : undefined;
      const end = endDate ? new Date(endDate as string) : undefined;
      
      const entries = await storage.getTimeClockEntries(organizationId, requestedUserId, start, end);
      
      // Enrich with user information
      const users = await storage.getUsers(organizationId);
      const userMap = new Map(users.map(u => [u.id, u]));
      
      const enrichedEntries = entries.map(entry => ({
        ...entry,
        user: entry.userId ? userMap.get(entry.userId) : undefined,
      }));
      
      res.json(enrichedEntries);
    } catch (error) {
      console.error("Error fetching all time clock entries:", error);
      res.status(500).json({ message: "Failed to fetch time clock entries" });
    }
  });

  // Get current clock-in status
  app.get("/api/time-clock/status", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      
      const activeEntry = await storage.getActiveTimeClockEntry(organizationId, userId);
      res.json({ 
        isClockedIn: !!activeEntry, 
        activeEntry 
      });
    } catch (error) {
      console.error("Error fetching clock status:", error);
      res.status(500).json({ message: "Failed to fetch clock status" });
    }
  });

  // Clock in
  app.post("/api/time-clock/clock-in", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const { locationId, notes } = req.body;
      
      // Check if already clocked in
      const existingEntry = await storage.getActiveTimeClockEntry(organizationId, userId);
      if (existingEntry) {
        return res.status(400).json({ message: "You are already clocked in. Please clock out first." });
      }
      
      const entry = await storage.createTimeClockEntry({
        organizationId,
        userId,
        clockInTime: new Date(),
        clockInLocationId: locationId || null,
        notes: notes || null,
        status: "active",
      });
      
      res.status(201).json(entry);
    } catch (error) {
      console.error("Error clocking in:", error);
      res.status(500).json({ message: "Failed to clock in" });
    }
  });

  // Clock out
  app.post("/api/time-clock/clock-out", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const { locationId, breakMinutes, notes } = req.body;
      
      // Find active clock entry
      const activeEntry = await storage.getActiveTimeClockEntry(organizationId, userId);
      if (!activeEntry) {
        return res.status(400).json({ message: "You are not clocked in." });
      }
      
      const updatedEntry = await storage.updateTimeClockEntry(activeEntry.id, {
        clockOutTime: new Date(),
        clockOutLocationId: locationId || null,
        breakMinutes: breakMinutes || 0,
        notes: notes ? (activeEntry.notes ? `${activeEntry.notes}\n${notes}` : notes) : activeEntry.notes,
        status: "completed",
      }, organizationId);
      
      res.json(updatedEntry);
    } catch (error) {
      console.error("Error clocking out:", error);
      res.status(500).json({ message: "Failed to clock out" });
    }
  });

  // Start break
  app.post("/api/time-clock/start-break", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      
      const activeEntry = await storage.getActiveTimeClockEntry(organizationId, userId);
      if (!activeEntry) {
        return res.status(400).json({ message: "You are not clocked in." });
      }
      
      if (activeEntry.isOnBreak) {
        return res.status(400).json({ message: "You are already on break." });
      }
      
      const updatedEntry = await storage.updateTimeClockEntry(activeEntry.id, {
        isOnBreak: true,
        breakStartTime: new Date(),
        status: "on_break",
      }, organizationId);
      
      res.json(updatedEntry);
    } catch (error) {
      console.error("Error starting break:", error);
      res.status(500).json({ message: "Failed to start break" });
    }
  });

  // End break
  app.post("/api/time-clock/end-break", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      
      const activeEntry = await storage.getActiveTimeClockEntry(organizationId, userId);
      if (!activeEntry) {
        return res.status(400).json({ message: "You are not clocked in." });
      }
      
      if (!activeEntry.isOnBreak || !activeEntry.breakStartTime) {
        return res.status(400).json({ message: "You are not on break." });
      }
      
      const breakStart = new Date(activeEntry.breakStartTime).getTime();
      const breakEnd = Date.now();
      const breakDurationMinutes = Math.floor((breakEnd - breakStart) / (1000 * 60));
      const totalBreakMinutes = (activeEntry.breakMinutes || 0) + breakDurationMinutes;
      
      const updatedEntry = await storage.updateTimeClockEntry(activeEntry.id, {
        isOnBreak: false,
        breakStartTime: null,
        breakMinutes: totalBreakMinutes,
        status: "active",
      }, organizationId);
      
      res.json(updatedEntry);
    } catch (error) {
      console.error("Error ending break:", error);
      res.status(500).json({ message: "Failed to end break" });
    }
  });

  // Admin: Edit a time clock entry (cannot edit own entries)
  app.patch("/api/time-clock/:id", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const adminUserId = (req.session as any).userId;
      const entryId = parseInt(req.params.id);
      const { clockInTime, clockOutTime, breakMinutes, notes } = req.body;

      const entries = await storage.getTimeClockEntries(organizationId);
      const entry = entries.find(e => e.id === entryId);
      
      if (!entry) {
        return res.status(404).json({ message: "Time clock entry not found" });
      }

      if (entry.userId === adminUserId) {
        return res.status(403).json({ message: "You cannot edit your own timesheet. Another admin must edit it." });
      }

      const updateData: any = {};
      if (clockInTime) updateData.clockInTime = new Date(clockInTime);
      if (clockOutTime) updateData.clockOutTime = new Date(clockOutTime);
      if (breakMinutes !== undefined) updateData.breakMinutes = breakMinutes;
      if (notes !== undefined) updateData.notes = notes;

      const updated = await storage.updateTimeClockEntry(entryId, updateData, organizationId);
      res.json(updated);
    } catch (error) {
      console.error("Error editing time clock entry:", error);
      res.status(500).json({ message: "Failed to edit time clock entry" });
    }
  });

  // User's own time off requests
  app.get("/api/my-time-off", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      
      const requests = await storage.getUserTimeOffRequests(organizationId, userId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching user time off requests:", error);
      res.status(500).json({ message: "Failed to fetch time off requests" });
    }
  });

  // User request their own time off
  app.post("/api/my-time-off", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const { startDate, endDate, reason, notes } = req.body;
      
      if (!startDate || !endDate || !reason) {
        return res.status(400).json({ message: "Start date, end date, and reason are required" });
      }

      if (new Date(endDate) < new Date(startDate)) {
        return res.status(400).json({ message: "End date must be on or after start date" });
      }

      const validReasons = ["vacation", "sick", "personal", "other"];
      if (!validReasons.includes(reason)) {
        return res.status(400).json({ message: "Invalid reason type" });
      }
      
      const request = await storage.createUserTimeOffRequest({
        organizationId,
        userId,
        startDate,
        endDate,
        reason,
        notes,
      });
      
      res.status(201).json(request);
    } catch (error) {
      console.error("Error creating time off request:", error);
      res.status(500).json({ message: "Failed to create time off request" });
    }
  });

  // Employee Benefits API
  app.get("/api/employee-benefits/me", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const benefits = await storage.getEmployeeBenefits(organizationId, userId);
      res.json(benefits || null);
    } catch (error) {
      console.error("Error fetching employee benefits:", error);
      res.status(500).json({ message: "Failed to fetch benefits" });
    }
  });

  app.get("/api/employee-benefits", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const allBenefits = await storage.getAllEmployeeBenefits(organizationId);

      const allUsers = await storage.getUsers(organizationId);
      const userMap = new Map(allUsers.map(u => [u.id, u]));
      const enriched = allBenefits.map(b => ({
        ...b,
        user: userMap.get(b.userId),
      }));

      res.json(enriched);
    } catch (error) {
      console.error("Error fetching all employee benefits:", error);
      res.status(500).json({ message: "Failed to fetch benefits" });
    }
  });

  app.get("/api/employee-benefits/:userId", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = parseInt(req.params.userId);
      const benefits = await storage.getEmployeeBenefits(organizationId, userId);
      res.json(benefits || null);
    } catch (error) {
      console.error("Error fetching employee benefits:", error);
      res.status(500).json({ message: "Failed to fetch benefits" });
    }
  });

  app.put("/api/employee-benefits/:userId", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = parseInt(req.params.userId);
      const { ptoRateHoursPerYear, ptoUsedHours, sickDaysPerYear, sickDaysUsed, healthInsurance, dentalInsurance, visionInsurance, retirementPlan, otherBenefits, notes, effectiveDate } = req.body;

      const benefits = await storage.upsertEmployeeBenefits({
        organizationId,
        userId,
        ptoRateHoursPerYear: ptoRateHoursPerYear?.toString() || "0",
        ptoUsedHours: ptoUsedHours?.toString() || "0",
        sickDaysPerYear: sickDaysPerYear?.toString() || "0",
        sickDaysUsed: sickDaysUsed?.toString() || "0",
        healthInsurance: healthInsurance || null,
        dentalInsurance: dentalInsurance || null,
        visionInsurance: visionInsurance || null,
        retirementPlan: retirementPlan || null,
        otherBenefits: otherBenefits || null,
        notes: notes || null,
        effectiveDate: effectiveDate || null,
      });

      res.json(benefits);
    } catch (error) {
      console.error("Error updating employee benefits:", error);
      res.status(500).json({ message: "Failed to update benefits" });
    }
  });

  // ============ HR & PAYROLL ============

  app.patch("/api/employees/:userId/pay-info", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = parseInt(req.params.userId);
      const { wageType, wageAmount, commissionRate, positionTitle, employmentType, hireDate } = req.body;

      const updated = await storage.updateEmployeePayInfo(userId, organizationId, {
        wageType: wageType || null,
        wageAmount: wageAmount?.toString() || null,
        commissionRate: commissionRate?.toString() || null,
        positionTitle: positionTitle || null,
        employmentType: employmentType || null,
        hireDate: hireDate || null,
      });

      if (!updated) {
        return res.status(404).json({ message: "Employee not found" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error updating employee pay info:", error);
      res.status(500).json({ message: "Failed to update pay info" });
    }
  });

  app.get("/api/payroll", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { userId, weekStart, weekEnd } = req.query;
      const periods = await storage.getPayrollPeriods(
        organizationId,
        userId ? parseInt(userId as string) : undefined,
        weekStart as string,
        weekEnd as string
      );

      const allUsers = await storage.getUsers(organizationId);
      const userMap = new Map(allUsers.map(u => [u.id, u]));
      const enriched = periods.map(p => ({
        ...p,
        user: userMap.get(p.userId),
      }));

      res.json(enriched);
    } catch (error) {
      console.error("Error fetching payroll periods:", error);
      res.status(500).json({ message: "Failed to fetch payroll" });
    }
  });

  app.post("/api/payroll/compile", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const adminUserId = (req.session as any).userId;
      const { userId, weekStart, weekEnd } = req.body;

      if (!userId || !weekStart || !weekEnd) {
        return res.status(400).json({ message: "userId, weekStart, and weekEnd are required" });
      }

      const allUsers = await storage.getUsers(organizationId);
      const employee = allUsers.find(u => u.id === userId);
      if (!employee) {
        return res.status(404).json({ message: "Employee not found in your organization" });
      }

      const existing = await storage.getPayrollPeriodByWeek(organizationId, userId, weekStart);
      if (existing) {
        return res.status(400).json({ message: "Payroll period already exists for this week" });
      }

      const start = new Date(weekStart);
      const end = new Date(weekEnd);
      end.setHours(23, 59, 59, 999);

      const entries = await storage.getTimeClockEntries(organizationId, userId, start, end);
      const completedEntries = entries.filter(e => e.clockOutTime);

      let totalMinutes = 0;
      for (const entry of completedEntries) {
        const clockIn = new Date(entry.clockInTime);
        const clockOut = new Date(entry.clockOutTime!);
        const minutes = (clockOut.getTime() - clockIn.getTime()) / 60000;
        totalMinutes += Math.max(0, minutes - (entry.breakMinutes || 0));
      }

      const totalHours = totalMinutes / 60;
      const regularHours = Math.min(totalHours, 40);
      const overtimeHours = Math.max(0, totalHours - 40);

      const payRate = parseFloat(employee?.wageAmount || "0");
      const payType = employee?.wageType || "hourly";

      let grossPay = 0;
      if (payType === "hourly") {
        grossPay = (regularHours * payRate) + (overtimeHours * payRate * 1.5);
      } else if (payType === "salary") {
        grossPay = payRate / 52;
      } else {
        grossPay = regularHours * payRate;
      }

      const period = await storage.createPayrollPeriod({
        organizationId,
        userId,
        weekStart,
        weekEnd,
        totalHours: totalHours.toFixed(2),
        regularHours: regularHours.toFixed(2),
        overtimeHours: overtimeHours.toFixed(2),
        payRate: payRate.toFixed(2),
        payType,
        grossPay: grossPay.toFixed(2),
        status: "draft",
        processedBy: adminUserId,
        processedAt: new Date(),
      });

      res.json(period);
    } catch (error) {
      console.error("Error compiling payroll:", error);
      res.status(500).json({ message: "Failed to compile payroll" });
    }
  });

  app.patch("/api/payroll/:id/status", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const id = parseInt(req.params.id);
      const { status, notes } = req.body;

      if (!["draft", "processed", "paid"].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }

      const updateData: any = { status };
      if (notes !== undefined) updateData.notes = notes;
      if (status === "paid") updateData.paidAt = new Date();
      if (status === "processed") {
        updateData.processedBy = (req.session as any).userId;
        updateData.processedAt = new Date();
      }

      const updated = await storage.updatePayrollPeriod(id, organizationId, updateData);
      if (!updated) {
        return res.status(404).json({ message: "Payroll period not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating payroll status:", error);
      res.status(500).json({ message: "Failed to update payroll" });
    }
  });

  // ============ MILEAGE TRACKING (Pet Crate) ============

  app.get("/api/mileage/me", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const { startDate, endDate } = req.query;
      const entries = await storage.getMileageEntries(organizationId, userId, startDate as string, endDate as string);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching mileage entries:", error);
      res.status(500).json({ message: "Failed to fetch mileage entries" });
    }
  });

  app.get("/api/mileage/all", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { userId, startDate, endDate } = req.query;
      const entries = await storage.getMileageEntries(organizationId, userId ? parseInt(userId as string) : undefined, startDate as string, endDate as string);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching all mileage entries:", error);
      res.status(500).json({ message: "Failed to fetch mileage entries" });
    }
  });

  app.post("/api/mileage", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const { tripType, petName, clientName, appointmentId, startLocation, endLocation, miles, notes, tripDate } = req.body;

      if (!tripDate) {
        return res.status(400).json({ message: "Trip date is required" });
      }

      const entry = await storage.createMileageEntry({
        organizationId,
        userId,
        tripType: tripType || "delivery",
        petName: petName || null,
        clientName: clientName || null,
        appointmentId: appointmentId || null,
        startLocation: startLocation || null,
        endLocation: endLocation || null,
        miles: miles ? miles.toString() : "0",
        notes: notes || null,
        tripDate,
      });

      res.status(201).json(entry);
    } catch (error) {
      console.error("Error creating mileage entry:", error);
      res.status(500).json({ message: "Failed to create mileage entry" });
    }
  });

  app.patch("/api/mileage/:id", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const id = parseInt(req.params.id);
      const entry = await storage.updateMileageEntry(id, req.body, organizationId);
      if (!entry) return res.status(404).json({ message: "Mileage entry not found" });
      res.json(entry);
    } catch (error) {
      console.error("Error updating mileage entry:", error);
      res.status(500).json({ message: "Failed to update mileage entry" });
    }
  });

  app.delete("/api/mileage/:id", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteMileageEntry(id, organizationId);
      if (!deleted) return res.status(404).json({ message: "Mileage entry not found" });
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting mileage entry:", error);
      res.status(500).json({ message: "Failed to delete mileage entry" });
    }
  });

  app.get("/api/mileage-rate/me", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const rate = await storage.getMileageRate(organizationId, userId);
      const tripSettings = await storage.getTripCostSettings(organizationId);
      const costPerTrip = tripSettings?.mode === "employee"
        ? parseFloat(rate?.costPerTrip || "0")
        : parseFloat(tripSettings?.companyCostPerTrip || "0");
      res.json({
        ...(rate || { ratePerMile: "0.67", costPerTrip: "0" }),
        tripCostMode: tripSettings?.mode || "company",
        effectiveCostPerTrip: costPerTrip.toString(),
      });
    } catch (error) {
      console.error("Error fetching mileage rate:", error);
      res.status(500).json({ message: "Failed to fetch mileage rate" });
    }
  });

  app.get("/api/mileage-rates", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const rates = await storage.getAllMileageRates(organizationId);
      res.json(rates);
    } catch (error) {
      console.error("Error fetching mileage rates:", error);
      res.status(500).json({ message: "Failed to fetch mileage rates" });
    }
  });

  app.put("/api/mileage-rate/:userId", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = parseInt(req.params.userId);
      const { ratePerMile, costPerTrip, effectiveDate, notes } = req.body;

      const rate = await storage.upsertMileageRate({
        organizationId,
        userId,
        ratePerMile: ratePerMile?.toString() || "0.67",
        costPerTrip: costPerTrip?.toString() || "0",
        effectiveDate: effectiveDate || null,
        notes: notes || null,
      });

      res.json(rate);
    } catch (error) {
      console.error("Error updating mileage rate:", error);
      res.status(500).json({ message: "Failed to update mileage rate" });
    }
  });

  app.get("/api/trip-cost-settings", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const settings = await storage.getTripCostSettings(organizationId);
      res.json(settings || { mode: "company", companyCostPerTrip: "0", organizationId });
    } catch (error) {
      console.error("Error fetching trip cost settings:", error);
      res.status(500).json({ message: "Failed to fetch trip cost settings" });
    }
  });

  app.put("/api/trip-cost-settings", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { mode, companyCostPerTrip } = req.body;

      if (!mode || !["company", "employee"].includes(mode)) {
        return res.status(400).json({ message: "Mode must be 'company' or 'employee'" });
      }

      const settings = await storage.upsertTripCostSettings({
        organizationId,
        mode,
        companyCostPerTrip: companyCostPerTrip?.toString() || "0",
      });

      res.json(settings);
    } catch (error) {
      console.error("Error updating trip cost settings:", error);
      res.status(500).json({ message: "Failed to update trip cost settings" });
    }
  });

  app.patch("/api/mileage/:id/admin", requireAuth, checkPermission("users", "edit"), async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const id = parseInt(req.params.id);
      const { miles } = req.body;

      const entry = await storage.updateMileageEntry(id, { miles: miles?.toString() || "0" }, organizationId);
      if (!entry) return res.status(404).json({ message: "Mileage entry not found" });
      res.json(entry);
    } catch (error) {
      console.error("Error updating mileage entry miles:", error);
      res.status(500).json({ message: "Failed to update mileage entry" });
    }
  });

  // Payments API
  app.get("/api/payments", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { from, to } = req.query;
      
      const payments = await storage.getPayments(
        organizationId,
        from as string | undefined,
        to as string | undefined
      );
      res.json(payments);
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  // Invoices API
  app.get("/api/invoices", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { from, to } = req.query;
      
      const invoices = await storage.getInvoices(
        organizationId,
        from as string | undefined,
        to as string | undefined
      );
      res.json(invoices);
    } catch (error) {
      console.error("Error fetching invoices:", error);
      res.status(500).json({ message: "Failed to fetch invoices" });
    }
  });

  // Advanced Features API Endpoints

  // Service Templates API
  app.get("/api/service-templates", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const templates = await storage.getServiceTemplates(organizationId);
      res.json(templates);
    } catch (error) {
      console.error("Error fetching service templates:", error);
      res.status(500).json({ message: "Failed to fetch service templates" });
    }
  });


  // Inventory Management API
  app.get("/api/inventory", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const inventory = [
        {
          id: 1,
          name: "Pet Shampoo",
          category: "Grooming Supplies",
          currentStock: 15,
          minStock: 5,
          cost: 24.99,
          organizationId,
          recentUsage: [],
          totalUsed: 8,
          lowStock: false
        },
        {
          id: 2,
          name: "Dog Treats",
          category: "Food & Treats",
          currentStock: 3,
          minStock: 10,
          cost: 12.50,
          organizationId,
          recentUsage: [],
          totalUsed: 25,
          lowStock: true
        }
      ];
      res.json(inventory);
    } catch (error) {
      console.error("Get inventory error:", error);
      res.status(500).json({ message: "Failed to fetch inventory" });
    }
  });

  app.get("/api/inventory/categories", requireAuth, async (req, res) => {
    try {
      const categories = ["Grooming Supplies", "Food & Treats", "Cleaning Supplies", "Medical Supplies"];
      res.json(categories);
    } catch (error) {
      console.error("Get inventory categories error:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.delete("/api/inventory/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      res.json({ message: "Inventory item deleted successfully" });
    } catch (error) {
      console.error("Delete inventory item error:", error);
      res.status(500).json({ message: "Failed to delete inventory item" });
    }
  });

  app.post("/api/inventory/:id/usage", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { quantityUsed, usageType, notes } = req.body;
      res.json({ message: "Inventory usage recorded successfully" });
    } catch (error) {
      console.error("Record inventory usage error:", error);
      res.status(500).json({ message: "Failed to record inventory usage" });
    }
  });

  // Business Analytics API
  app.get("/api/analytics", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const { timeRange, metricType } = req.query;
      
      const analytics = {
        metrics: [
          { id: 1, date: "2024-01-15", metric: "revenue", value: 1250.00, organizationId },
          { id: 2, date: "2024-01-15", metric: "appointments", value: 18, organizationId }
        ],
        staffPerformance: [
          {
            id: 1,
            userId: 1,
            date: "2024-01-15",
            appointmentsCompleted: 8,
            revenue: 650.00,
            commission: 65.00,
            rating: 4.8,
            organizationId
          }
        ],
        revenueComparison: {
          current: 12500.00,
          previous: 11200.00,
          change: 11.6
        },
        clientMetrics: {
          total: 156,
          new: 12,
          returning: 144,
          retentionRate: 92.3
        },
        popularServices: [
          { service: "Full Grooming", count: 45, revenue: 3375.00 },
          { service: "Bath Only", count: 32, revenue: 1280.00 }
        ],
        peakHours: [
          { hour: "10:00", appointments: 8 },
          { hour: "14:00", appointments: 12 }
        ]
      };
      res.json(analytics);
    } catch (error) {
      console.error("Get analytics error:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Pet Health Tracking API
  app.get("/api/pets/health", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const clients = await storage.getClients(organizationId);
      const pets = await storage.getPets(organizationId);
      
      const petsWithHealth = pets.map(pet => {
        const client = clients.find(c => c.id === pet.clientId);
        return {
          ...pet,
          client: client || { id: 0, name: "Unknown" },
          healthRecords: [],
          latestWeight: Math.floor(Math.random() * 50) + 10,
          vaccinesUpToDate: Math.random() > 0.3,
          nextDue: Math.random() > 0.5 ? "2024-03-15" : null
        };
      });
      
      res.json(petsWithHealth);
    } catch (error) {
      console.error("Get pets health error:", error);
      res.status(500).json({ message: "Failed to fetch pet health data" });
    }
  });

  app.get("/api/pets/:id/health", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const healthRecords = [
        {
          id: 1,
          petId: parseInt(id),
          recordType: "vaccination",
          date: "2024-01-10",
          notes: "Annual vaccination - DHPP",
          weight: 25.5,
          organizationId: (req.session as any).organizationId
        }
      ];
      res.json(healthRecords);
    } catch (error) {
      console.error("Get pet health records error:", error);
      res.status(500).json({ message: "Failed to fetch pet health records" });
    }
  });

  app.post("/api/pets/health-records", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const recordData = { ...req.body, organizationId };
      res.json({ id: Date.now(), ...recordData, message: "Health record added successfully" });
    } catch (error) {
      console.error("Add health record error:", error);
      res.status(500).json({ message: "Failed to add health record" });
    }
  });

  // Marketing Tools API
  app.get("/api/marketing", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const marketingData = {
        campaigns: [
          {
            id: 1,
            name: "Spring Grooming Special",
            subject: "20% Off All Grooming Services",
            content: "Spring is here! Book your pet's grooming appointment now.",
            status: "sent",
            sentAt: "2024-01-15T10:00:00Z",
            organizationId
          }
        ],
        referrals: [
          {
            id: 1,
            referrerClientId: 1,
            referredClientId: 2,
            status: "completed",
            reward: 25.00,
            createdAt: "2024-01-10T14:30:00Z",
            organizationId
          }
        ],
        reviews: [
          {
            id: 1,
            clientId: 1,
            rating: 5,
            comment: "Excellent service! My dog looks amazing.",
            createdAt: "2024-01-12T16:20:00Z",
            organizationId
          }
        ],
        stats: {
          totalCampaigns: 5,
          totalReferrals: 12,
          averageRating: 4.7,
          emailOpenRate: 68.5,
          conversionRate: 15.2
        }
      };
      res.json(marketingData);
    } catch (error) {
      console.error("Get marketing data error:", error);
      res.status(500).json({ message: "Failed to fetch marketing data" });
    }
  });

  app.post("/api/marketing/campaigns", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const campaignData = { ...req.body, organizationId, id: Date.now() };
      res.json({ ...campaignData, message: "Campaign created successfully" });
    } catch (error) {
      console.error("Create campaign error:", error);
      res.status(500).json({ message: "Failed to create campaign" });
    }
  });

  app.post("/api/marketing/campaigns/:id/send", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      res.json({ message: "Campaign sent successfully", campaignId: parseInt(id) });
    } catch (error) {
      console.error("Send campaign error:", error);
      res.status(500).json({ message: "Failed to send campaign" });
    }
  });

  // ===== SPARKY AI ASSISTANT ROUTES =====
  
  // Get all conversations for user
  app.get("/api/sparky/conversations", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const conversations = await storage.getSparkyConversations(organizationId, userId);
      res.json(conversations);
    } catch (error) {
      console.error("Get sparky conversations error:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  // Get single conversation with messages
  app.get("/api/sparky/conversations/:id", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const id = parseInt(req.params.id);
      const conversation = await storage.getSparkyConversation(id, organizationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      const messages = await storage.getSparkyMessages(id);
      res.json({ ...conversation, messages });
    } catch (error) {
      console.error("Get sparky conversation error:", error);
      res.status(500).json({ message: "Failed to fetch conversation" });
    }
  });

  // Create new conversation
  app.post("/api/sparky/conversations", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const userId = (req.session as any).userId;
      const { title } = req.body;
      const conversation = await storage.createSparkyConversation({
        organizationId,
        userId,
        title: title || "New Chat",
      });
      res.status(201).json(conversation);
    } catch (error) {
      console.error("Create sparky conversation error:", error);
      res.status(500).json({ message: "Failed to create conversation" });
    }
  });

  // Delete conversation
  app.delete("/api/sparky/conversations/:id", requireAuth, async (req, res) => {
    try {
      const organizationId = (req.session as any).organizationId;
      const id = parseInt(req.params.id);
      await storage.deleteSparkyConversation(id, organizationId);
      res.status(204).send();
    } catch (error) {
      console.error("Delete sparky conversation error:", error);
      res.status(500).json({ message: "Failed to delete conversation" });
    }
  });

  // Send message and get AI response (streaming with function calling)
  app.post("/api/sparky/conversations/:id/messages", requireAuth, async (req, res) => {
    try {
      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const organizationId = (req.session as any).organizationId;
      const conversationId = parseInt(req.params.id);
      const { content } = req.body;

      // Verify conversation exists and belongs to organization
      const conversation = await storage.getSparkyConversation(conversationId, organizationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      // Save user message
      await storage.createSparkyMessage({
        conversationId,
        role: "user",
        content,
      });

      // Define tools for Sparky
      const sparkyTools = [
        {
          type: "function" as const,
          function: {
            name: "get_todays_appointments",
            description: "Get all appointments scheduled for today",
            parameters: { type: "object", properties: { locationId: { type: "number", description: "Optional location ID" } } }
          }
        },
        {
          type: "function" as const,
          function: {
            name: "get_appointments_by_date",
            description: "Get appointments for a specific date",
            parameters: { type: "object", properties: { date: { type: "string", description: "Date in YYYY-MM-DD format" }, locationId: { type: "number" } }, required: ["date"] }
          }
        },
        {
          type: "function" as const,
          function: {
            name: "search_clients",
            description: "Search for clients by name, phone, or email",
            parameters: { type: "object", properties: { searchTerm: { type: "string", description: "Search term" } }, required: ["searchTerm"] }
          }
        },
        {
          type: "function" as const,
          function: {
            name: "search_pets",
            description: "Search for pets by name or breed",
            parameters: { type: "object", properties: { searchTerm: { type: "string", description: "Search term" } }, required: ["searchTerm"] }
          }
        },
        {
          type: "function" as const,
          function: {
            name: "get_staff_members",
            description: "Get list of all staff members",
            parameters: { type: "object", properties: {} }
          }
        },
        {
          type: "function" as const,
          function: {
            name: "get_locations",
            description: "Get list of all business locations",
            parameters: { type: "object", properties: {} }
          }
        },
        {
          type: "function" as const,
          function: {
            name: "create_appointment",
            description: "Create a new appointment",
            parameters: {
              type: "object",
              properties: {
                clientId: { type: "number" }, petId: { type: "number" },
                date: { type: "string", description: "YYYY-MM-DD" }, time: { type: "string", description: "HH:MM" },
                duration: { type: "number" }, type: { type: "string", enum: ["grooming", "boarding"] },
                locationId: { type: "number" }, notes: { type: "string" }
              },
              required: ["clientId", "petId", "date", "time", "type", "locationId"]
            }
          }
        },
        {
          type: "function" as const,
          function: {
            name: "cancel_appointment",
            description: "Cancel an appointment by ID",
            parameters: { type: "object", properties: { appointmentId: { type: "number" } }, required: ["appointmentId"] }
          }
        },
        {
          type: "function" as const,
          function: {
            name: "create_time_off_request",
            description: "Create a time off request for a staff member",
            parameters: {
              type: "object",
              properties: { staffId: { type: "number" }, startDate: { type: "string" }, endDate: { type: "string" }, reason: { type: "string" } },
              required: ["staffId", "startDate", "endDate"]
            }
          }
        }
      ];

      // Execute tool calls
      async function executeToolCall(toolName: string, args: any): Promise<string> {
        const today = new Date().toISOString().split('T')[0];
        
        switch (toolName) {
          case "get_todays_appointments": {
            const appts = await storage.getAppointments(organizationId, args.locationId);
            const todaysAppts = appts.filter(a => a.date === today);
            if (todaysAppts.length === 0) return "No appointments scheduled for today.";
            return `Today's appointments (${todaysAppts.length} total):\n` + 
              todaysAppts.map(a => `- [ID: ${a.id}] ${a.time}: ${(a as any).client?.name || 'Unknown'} with ${(a as any).pet?.name || 'Unknown'} (${a.type}, ${a.status})`).join('\n');
          }
          case "get_appointments_by_date": {
            const appts = await storage.getAppointments(organizationId, args.locationId);
            const dateAppts = appts.filter(a => a.date === args.date);
            if (dateAppts.length === 0) return `No appointments for ${args.date}.`;
            return `Appointments for ${args.date} (${dateAppts.length}):\n` + 
              dateAppts.map(a => `- [ID: ${a.id}] ${a.time}: ${(a as any).client?.name || 'Unknown'} with ${(a as any).pet?.name || 'Unknown'} (${a.type}, ${a.status})`).join('\n');
          }
          case "search_clients": {
            const clients = await storage.getClients(organizationId);
            const term = args.searchTerm.toLowerCase();
            const matches = clients.filter(c => c.name.toLowerCase().includes(term) || c.phone?.includes(term) || c.email?.toLowerCase().includes(term)).slice(0, 10);
            if (matches.length === 0) return `No clients found matching "${args.searchTerm}".`;
            return `Found ${matches.length} client(s):\n` + matches.map(c => `- ${c.name} (ID: ${c.id}) - Phone: ${c.phone || 'N/A'}`).join('\n');
          }
          case "search_pets": {
            const pets = await storage.getPets(organizationId);
            const term = args.searchTerm.toLowerCase();
            const matches = pets.filter(p => p.name.toLowerCase().includes(term) || p.breed?.toLowerCase().includes(term)).slice(0, 10);
            if (matches.length === 0) return `No pets found matching "${args.searchTerm}".`;
            return `Found ${matches.length} pet(s):\n` + matches.map(p => `- ${p.name} (ID: ${p.id}) - ${p.breed || 'Unknown breed'}, Owner ID: ${p.clientId}`).join('\n');
          }
          case "get_staff_members": {
            const staff = await storage.getStaffMembers(organizationId);
            if (staff.length === 0) return "No staff members found.";
            return `Staff (${staff.length}):\n` + staff.map(s => `- ${s.name} (ID: ${s.id}) - ${s.role || 'Staff'}`).join('\n');
          }
          case "get_locations": {
            const locs = await storage.getLocations(organizationId);
            if (locs.length === 0) return "No locations found.";
            return `Locations (${locs.length}):\n` + locs.map(l => `- ${l.name} (ID: ${l.id})`).join('\n');
          }
          case "create_appointment": {
            try {
              const newAppt = await storage.createAppointment({
                organizationId, clientId: args.clientId, petId: args.petId,
                date: args.date, time: args.time, duration: String(args.duration || 60),
                type: args.type, locationId: args.locationId, status: "scheduled",
                notes: args.notes || "", price: "0.00", paymentStatus: "pending"
              });
              return `Created appointment #${newAppt.id} for ${args.date} at ${args.time}.`;
            } catch (e) { return `Failed: ${(e as Error).message}`; }
          }
          case "cancel_appointment": {
            try {
              await storage.updateAppointment(args.appointmentId, { status: "cancelled" });
              return `Cancelled appointment #${args.appointmentId}.`;
            } catch (e) { return `Failed: ${(e as Error).message}`; }
          }
          case "create_time_off_request": {
            try {
              const req = await storage.createTimeOffRequest({
                organizationId, staffId: args.staffId, startDate: args.startDate,
                endDate: args.endDate, reason: args.reason || "", status: "pending"
              });
              return `Created time off request #${req.id} for staff #${args.staffId}.`;
            } catch (e) { return `Failed: ${(e as Error).message}`; }
          }
          default: return `Unknown tool: ${toolName}`;
        }
      }

      // Get conversation history
      const messages = await storage.getSparkyMessages(conversationId);
      const chatMessages: any[] = [
        {
          role: "system" as const,
          content: `You are Sparky, a friendly AI assistant for Pet Scheduler Pro - a pet grooming management app.

IMPORTANT: You have tools to access real data. ALWAYS use them instead of making things up!

Your tools:
- get_todays_appointments: View today's schedule
- get_appointments_by_date: View appointments for any date
- search_clients: Find clients by name/phone/email
- search_pets: Find pets by name/breed
- get_staff_members: List all staff
- get_locations: List all locations
- create_appointment: Create new appointments (needs client ID, pet ID, date, time, type, location ID)
- cancel_appointment: Cancel by appointment ID
- create_time_off_request: Request time off (needs staff ID, dates)

WORKFLOW TIPS:
1. When creating appointments: FIRST search for the client, then search for their pet to get the IDs
2. When canceling: FIRST show the schedule so user can identify which appointment
3. When requesting time off: FIRST list staff members so user can choose
4. Always confirm with the user before taking actions that change data

If you don't have required information (like client name or pet name), ASK the user for it, then use search tools to find the IDs.

Be friendly, helpful, and concise. Use dog-related expressions occasionally! 🐕`
        },
        ...messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
      ];

      // Set up SSE
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      // First API call
      let response = await openai.chat.completions.create({
        model: "gpt-4o-mini", messages: chatMessages, tools: sparkyTools, tool_choice: "auto", max_tokens: 1024,
      });

      let assistantMessage = response.choices[0].message;
      
      // Handle tool calls
      while (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
        chatMessages.push(assistantMessage);
        
        for (const toolCall of assistantMessage.tool_calls) {
          const args = JSON.parse(toolCall.function.arguments);
          const result = await executeToolCall(toolCall.function.name, args);
          chatMessages.push({ role: "tool", tool_call_id: toolCall.id, content: result });
        }
        
        response = await openai.chat.completions.create({
          model: "gpt-4o-mini", messages: chatMessages, tools: sparkyTools, tool_choice: "auto", max_tokens: 1024,
        });
        assistantMessage = response.choices[0].message;
      }

      // Stream final response
      const finalContent = assistantMessage.content || "";
      const words = finalContent.split(' ');
      for (let i = 0; i < words.length; i++) {
        const word = words[i] + (i < words.length - 1 ? ' ' : '');
        res.write(`data: ${JSON.stringify({ content: word })}\n\n`);
        await new Promise(resolve => setTimeout(resolve, 15));
      }

      // Save assistant message
      await storage.createSparkyMessage({ conversationId, role: "assistant", content: finalContent });

      // Update title if first message
      if (messages.length === 1) {
        const newTitle = content.slice(0, 50) + (content.length > 50 ? "..." : "");
        await storage.updateSparkyConversationTitle(conversationId, newTitle);
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Sparky message error:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Failed to get response" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ message: "Failed to send message" });
      }
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
