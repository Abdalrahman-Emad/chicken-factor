import { ConfigService } from '@nestjs/config';
export interface EmailOptions {
    to: string;
    subject: string;
    html: string;
}
export declare class EmailService {
    private configService;
    private transporter;
    constructor(configService: ConfigService);
    sendEmail(options: EmailOptions): Promise<void>;
    sendVerificationEmail(email: string, token: string, name: string): Promise<void>;
    sendPasswordResetEmail(email: string, token: string, name: string): Promise<void>;
    sendOrderConfirmationEmail(email: string, orderNumber: string, customerName: string, total: number): Promise<void>;
}
