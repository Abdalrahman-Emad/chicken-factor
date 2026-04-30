import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor(private configService: ConfigService) {
    // In development, use Ethereal or Mailtrap for testing
    // In production, use SendGrid, AWS SES, or Resend
    
   if (process.env.NODE_ENV === 'development') {
  this.transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    auth: {
      user: 'ruben.predovic71@ethereal.email',
      pass: '4H9UAjDtTx5rcTGux1',
    },
    tls: {
      rejectUnauthorized: false, // <--- مهم جدًا لتجاوز self-signed certificate
    },
  });
} else {
  this.transporter = nodemailer.createTransport({
    host: this.configService.get('SMTP_HOST'),
    port: Number(this.configService.get('SMTP_PORT')),
    secure: false,
    auth: {
      user: this.configService.get('SMTP_USER'),
      pass: this.configService.get('SMTP_PASSWORD'),
    },
  });
}

  }

  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      const info = await this.transporter.sendMail({
        from: this.configService.get('SMTP_FROM') || '"Restaurant" <noreply@restaurant.com>',
        to: options.to,
        subject: options.subject,
        html: options.html,
      });

      if (process.env.NODE_ENV === 'development') {
        console.log('📧 Email sent:', nodemailer.getTestMessageUrl(info));
      }
    } catch (error) {
      console.error('❌ Email sending failed:', error);
      // In production, you might want to queue this for retry
      throw error;
    }
  }

  // Email verification
  async sendVerificationEmail(email: string, token: string, name: string): Promise<void> {
    const verificationUrl = `${this.configService.get('FRONTEND_URL')}/verify-email?token=${token}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .button { 
              display: inline-block; 
              padding: 12px 24px; 
              background-color: #4CAF50; 
              color: white; 
              text-decoration: none; 
              border-radius: 5px; 
              margin: 20px 0;
            }
            .footer { margin-top: 30px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Welcome to Our Restaurant, ${name}! 🍗</h2>
            <p>Thank you for registering. Please verify your email address to complete your registration.</p>
            <p>Click the button below to verify your email:</p>
            <a href="${verificationUrl}" class="button">Verify Email Address</a>
            <p>Or copy and paste this link into your browser:</p>
            <p>${verificationUrl}</p>
            <p>This link will expire in 24 hours.</p>
            <div class="footer">
              <p>If you didn't create an account, please ignore this email.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Verify Your Email Address',
      html,
    });
  }

  // Password reset email
  async sendPasswordResetEmail(email: string, token: string, name: string): Promise<void> {
    const resetUrl = `${this.configService.get('FRONTEND_URL')}/reset-password?token=${token}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .button { 
              display: inline-block; 
              padding: 12px 24px; 
              background-color: #FF6B6B; 
              color: white; 
              text-decoration: none; 
              border-radius: 5px; 
              margin: 20px 0;
            }
            .footer { margin-top: 30px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Password Reset Request</h2>
            <p>Hi ${name},</p>
            <p>We received a request to reset your password. Click the button below to create a new password:</p>
            <a href="${resetUrl}" class="button">Reset Password</a>
            <p>Or copy and paste this link into your browser:</p>
            <p>${resetUrl}</p>
            <p><strong>This link will expire in 1 hour.</strong></p>
            <div class="footer">
              <p>If you didn't request a password reset, please ignore this email. Your password will remain unchanged.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Reset Your Password',
      html,
    });
  }

  // Order confirmation (we'll use this later)
  async sendOrderConfirmationEmail(
    email: string,
    orderNumber: string,
    customerName: string,
    total: number,
  ): Promise<void> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .order-box { background-color: #f4f4f4; padding: 15px; border-radius: 5px; margin: 20px 0; }
            .total { font-size: 24px; font-weight: bold; color: #4CAF50; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Order Confirmation 🎉</h2>
            <p>Hi ${customerName},</p>
            <p>Thank you for your order! We're preparing your delicious food.</p>
            <div class="order-box">
              <p><strong>Order Number:</strong> ${orderNumber}</p>
              <p class="total">Total: EGP ${total.toFixed(2)}</p>
            </div>
            <p>We'll notify you when your order is ready!</p>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: `Order Confirmation - ${orderNumber}`,
      html,
    });
  }
}