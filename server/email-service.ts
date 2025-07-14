import nodemailer from 'nodemailer';

// Email service for sending 2FA codes and other notifications
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // For development, use a test account or configure with real SMTP
    this.transporter = nodemailer.createTransporter({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER || 'your-email@gmail.com',
        pass: process.env.SMTP_PASSWORD || 'your-app-password'
      }
    });
  }

  async send2FACode(email: string, code: string, organizationName: string): Promise<boolean> {
    try {
      const mailOptions = {
        from: process.env.SMTP_FROM || 'Pet Scheduler Pro <noreply@petscheduler.com>',
        to: email,
        subject: `${organizationName} - Your 2FA Verification Code`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
              <h1 style="margin: 0; font-size: 24px;">Pet Scheduler Pro</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">${organizationName}</p>
            </div>
            
            <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              <h2 style="color: #333; margin-top: 0;">Your 2FA Verification Code</h2>
              
              <p style="color: #555; font-size: 16px; line-height: 1.6;">
                You requested a Two-Factor Authentication code for your account. Please use the code below to complete your login:
              </p>
              
              <div style="background: #f8f9fa; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
                <div style="font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                  ${code}
                </div>
              </div>
              
              <p style="color: #888; font-size: 14px; margin-top: 20px;">
                This code will expire in 10 minutes. If you didn't request this code, please ignore this email.
              </p>
              
              <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px; text-align: center;">
                <p style="color: #999; font-size: 12px; margin: 0;">
                  Powered by Pet Scheduler Pro | The Good Computer Co.
                </p>
              </div>
            </div>
          </div>
        `
      };

      await this.transporter.sendMail(mailOptions);
      return true;
    } catch (error) {
      console.error('Failed to send 2FA email:', error);
      return false;
    }
  }

  async sendWelcomeEmail(email: string, organizationName: string, username: string): Promise<boolean> {
    try {
      const mailOptions = {
        from: process.env.SMTP_FROM || 'Pet Scheduler Pro <noreply@petscheduler.com>',
        to: email,
        subject: `Welcome to ${organizationName} - Account Created`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
              <h1 style="margin: 0; font-size: 24px;">Welcome to Pet Scheduler Pro</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">${organizationName}</p>
            </div>
            
            <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              <h2 style="color: #333; margin-top: 0;">Your Account is Ready!</h2>
              
              <p style="color: #555; font-size: 16px; line-height: 1.6;">
                Hello <strong>${username}</strong>,
              </p>
              
              <p style="color: #555; font-size: 16px; line-height: 1.6;">
                Your account has been successfully created for ${organizationName}. You can now log in and start managing your pet care business with our comprehensive scheduling platform.
              </p>
              
              <div style="background: #f8f9fa; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">Getting Started:</h3>
                <ul style="color: #555; line-height: 1.6;">
                  <li>Set up your business hours and locations</li>
                  <li>Add your first clients and pets</li>
                  <li>Configure your appointment types and services</li>
                  <li>Enable Two-Factor Authentication for security</li>
                </ul>
              </div>
              
              <p style="color: #555; font-size: 16px; line-height: 1.6;">
                If you have any questions or need help getting started, please don't hesitate to contact our support team.
              </p>
              
              <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px; text-align: center;">
                <p style="color: #999; font-size: 12px; margin: 0;">
                  Powered by Pet Scheduler Pro | The Good Computer Co.
                </p>
              </div>
            </div>
          </div>
        `
      };

      await this.transporter.sendMail(mailOptions);
      return true;
    } catch (error) {
      console.error('Failed to send welcome email:', error);
      return false;
    }
  }

  // Test email configuration
  async testConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      console.error('Email service connection test failed:', error);
      return false;
    }
  }
}

export const emailService = new EmailService();