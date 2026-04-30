"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const prisma_service_1 = require("../database/prisma.service");
const email_service_1 = require("../email/email.service");
const bcrypt = __importStar(require("bcrypt"));
const crypto_1 = require("crypto");
const client_1 = require("@prisma/client");
let AuthService = class AuthService {
    prisma;
    jwtService;
    configService;
    emailService;
    constructor(prisma, jwtService, configService, emailService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
        this.configService = configService;
        this.emailService = emailService;
    }
    async registerCustomer(dto) {
        const existingUser = await this.prisma.user.findUnique({
            where: { email: dto.email.toLowerCase() },
        });
        if (existingUser) {
            throw new common_1.ConflictException('Email already registered');
        }
        const hashedPassword = await bcrypt.hash(dto.password, 10);
        const user = await this.prisma.user.create({
            data: {
                email: dto.email.toLowerCase(),
                password: hashedPassword,
                firstName: dto.firstName,
                lastName: dto.lastName,
                phone: dto.phone,
                emailVerified: false,
            },
        });
        const verificationToken = (0, crypto_1.randomBytes)(32).toString('hex');
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);
        await this.prisma.token.create({
            data: {
                userId: user.id,
                token: verificationToken,
                type: client_1.TokenType.EMAIL_VERIFICATION,
                expiresAt,
            },
        });
        await this.emailService.sendVerificationEmail(user.email, verificationToken, user.firstName);
        return {
            message: 'Registration successful! Please check your email to verify your account.',
        };
    }
    async verifyEmail(dto) {
        const tokenRecord = await this.prisma.token.findUnique({
            where: { token: dto.token },
            include: { user: true },
        });
        if (!tokenRecord || tokenRecord.type !== client_1.TokenType.EMAIL_VERIFICATION) {
            throw new common_1.BadRequestException('Invalid verification token');
        }
        if (tokenRecord.isUsed) {
            throw new common_1.BadRequestException('Verification token already used');
        }
        if (tokenRecord.expiresAt < new Date()) {
            throw new common_1.BadRequestException('Verification token expired. Please request a new one.');
        }
        if (!tokenRecord.user) {
            throw new common_1.NotFoundException('User not found');
        }
        if (!tokenRecord.userId) {
            throw new Error("Token record has no associated userId");
        }
        const user = await this.prisma.user.update({
            where: { id: tokenRecord.userId },
            data: { emailVerified: true },
        });
        await this.revokeAllUserTokens(tokenRecord.userId);
        await this.prisma.token.update({
            where: { id: tokenRecord.id },
            data: { isUsed: true },
        });
        const { accessToken, refreshToken } = await this.generateTokens(user.id, 'customer');
        return {
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                phone: user.phone,
                emailVerified: user.emailVerified,
            },
        };
    }
    async resendVerificationEmail(dto) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email.toLowerCase() },
        });
        if (!user) {
            return { message: 'If the email exists, a verification link has been sent.' };
        }
        if (user.emailVerified) {
            throw new common_1.BadRequestException('Email already verified');
        }
        await this.prisma.token.updateMany({
            where: {
                userId: user.id,
                type: client_1.TokenType.EMAIL_VERIFICATION,
                isUsed: false,
            },
            data: { isUsed: true },
        });
        const verificationToken = (0, crypto_1.randomBytes)(32).toString('hex');
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);
        await this.prisma.token.create({
            data: {
                userId: user.id,
                token: verificationToken,
                type: client_1.TokenType.EMAIL_VERIFICATION,
                expiresAt,
            },
        });
        await this.emailService.sendVerificationEmail(user.email, verificationToken, user.firstName);
        return { message: 'Verification email sent. Please check your inbox.' };
    }
    async loginCustomer(dto) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email.toLowerCase() },
        });
        if (!user) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (!user.isActive) {
            throw new common_1.UnauthorizedException('Account is deactivated. Please contact support.');
        }
        const isPasswordValid = await bcrypt.compare(dto.password, user.password);
        if (!isPasswordValid) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (!user.emailVerified) {
            throw new common_1.UnauthorizedException('Please verify your email address. Check your inbox or request a new verification link.');
        }
        const { accessToken, refreshToken } = await this.generateTokens(user.id, 'customer');
        return {
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                phone: user.phone,
                emailVerified: user.emailVerified,
            },
        };
    }
    async loginAdmin(dto) {
        const admin = await this.prisma.admin.findUnique({
            where: { email: dto.email.toLowerCase() },
        });
        if (!admin) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (!admin.isActive) {
            throw new common_1.UnauthorizedException('Account is deactivated. Please contact support.');
        }
        const isPasswordValid = await bcrypt.compare(dto.password, admin.password);
        if (!isPasswordValid) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        const { accessToken, refreshToken } = await this.generateTokens(admin.id, 'admin', admin.restaurantId, admin.role);
        return {
            accessToken,
            refreshToken,
            admin: {
                id: admin.id,
                email: admin.email,
                firstName: admin.firstName,
                lastName: admin.lastName,
                role: admin.role,
                restaurantId: admin.restaurantId,
            },
        };
    }
    async refreshToken(dto) {
        const tokenRecord = await this.prisma.token.findUnique({
            where: { token: dto.refreshToken },
            include: { user: true, admin: true },
        });
        if (!tokenRecord || tokenRecord.type !== client_1.TokenType.REFRESH_TOKEN) {
            throw new common_1.UnauthorizedException('Invalid refresh token');
        }
        if (tokenRecord.isUsed) {
            if (tokenRecord.userId) {
                await this.revokeAllUserTokens(tokenRecord.userId);
            }
            else if (tokenRecord.adminId) {
                await this.revokeAllAdminTokens(tokenRecord.adminId);
            }
            throw new common_1.UnauthorizedException('Refresh token already used. All sessions have been revoked.');
        }
        if (tokenRecord.expiresAt < new Date()) {
            throw new common_1.UnauthorizedException('Refresh token expired. Please login again.');
        }
        await this.prisma.token.update({
            where: { id: tokenRecord.id },
            data: { isUsed: true },
        });
        let newTokens;
        let responseData;
        if (tokenRecord.user) {
            newTokens = await this.generateTokens(tokenRecord.user.id, 'customer');
            responseData = {
                ...newTokens,
                user: {
                    id: tokenRecord.user.id,
                    email: tokenRecord.user.email,
                    firstName: tokenRecord.user.firstName,
                    lastName: tokenRecord.user.lastName,
                    phone: tokenRecord.user.phone,
                    emailVerified: tokenRecord.user.emailVerified,
                },
            };
        }
        else if (tokenRecord.admin) {
            newTokens = await this.generateTokens(tokenRecord.admin.id, 'admin', tokenRecord.admin.restaurantId, tokenRecord.admin.role);
            responseData = {
                ...newTokens,
                admin: {
                    id: tokenRecord.admin.id,
                    email: tokenRecord.admin.email,
                    firstName: tokenRecord.admin.firstName,
                    lastName: tokenRecord.admin.lastName,
                    role: tokenRecord.admin.role,
                    restaurantId: tokenRecord.admin.restaurantId,
                },
            };
        }
        else {
            throw new common_1.UnauthorizedException('Invalid token');
        }
        return responseData;
    }
    async requestPasswordReset(dto) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email.toLowerCase() },
        });
        if (!user) {
            return { message: 'If the email exists, a password reset link has been sent.' };
        }
        await this.prisma.token.updateMany({
            where: {
                userId: user.id,
                type: client_1.TokenType.PASSWORD_RESET,
                isUsed: false,
            },
            data: { isUsed: true },
        });
        const resetToken = (0, crypto_1.randomBytes)(32).toString('hex');
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1);
        await this.prisma.token.create({
            data: {
                userId: user.id,
                token: resetToken,
                type: client_1.TokenType.PASSWORD_RESET,
                expiresAt,
            },
        });
        await this.emailService.sendPasswordResetEmail(user.email, resetToken, user.firstName);
        return { message: 'Password reset link sent to your email.' };
    }
    async resetPassword(dto) {
        const tokenRecord = await this.prisma.token.findUnique({
            where: { token: dto.token },
            include: { user: true },
        });
        if (!tokenRecord || tokenRecord.type !== client_1.TokenType.PASSWORD_RESET) {
            throw new common_1.BadRequestException('Invalid reset token');
        }
        if (tokenRecord.isUsed) {
            throw new common_1.BadRequestException('Reset token already used');
        }
        if (tokenRecord.expiresAt < new Date()) {
            throw new common_1.BadRequestException('Reset token expired. Please request a new one.');
        }
        if (!tokenRecord.user) {
            throw new common_1.NotFoundException('User not found');
        }
        const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
        if (!tokenRecord.userId) {
            throw new common_1.BadRequestException('Token has no associated user');
        }
        await this.prisma.user.update({
            where: { id: tokenRecord.userId },
            data: { password: hashedPassword },
        });
        await this.prisma.token.update({
            where: { id: tokenRecord.id },
            data: { isUsed: true },
        });
        await this.revokeAllUserTokens(tokenRecord.userId);
        return { message: 'Password reset successful. Please login with your new password.' };
    }
    async logout(refreshToken) {
        const tokenRecord = await this.prisma.token.findUnique({
            where: { token: refreshToken },
        });
        if (tokenRecord && !tokenRecord.isUsed) {
            await this.prisma.token.update({
                where: { id: tokenRecord.id },
                data: { isUsed: true },
            });
        }
        return { message: 'Logged out successfully' };
    }
    async generateTokens(userId, type, restaurantId, role) {
        const accessPayload = {
            sub: userId,
            type,
        };
        if (type === 'admin') {
            accessPayload.role = role;
            accessPayload.restaurantId = restaurantId;
        }
        const accessToken = this.jwtService.sign(accessPayload, {
            expiresIn: '15m',
        });
        const refreshTokenString = (0, crypto_1.randomBytes)(64).toString('hex');
        const refreshExpiresAt = new Date();
        if (type === 'customer') {
            refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 7);
        }
        else {
            refreshExpiresAt.setHours(refreshExpiresAt.getHours() + 24);
        }
        await this.prisma.token.create({
            data: {
                userId: type === 'customer' ? userId : null,
                adminId: type === 'admin' ? userId : null,
                token: refreshTokenString,
                type: client_1.TokenType.REFRESH_TOKEN,
                expiresAt: refreshExpiresAt,
            },
        });
        return {
            accessToken,
            refreshToken: refreshTokenString,
        };
    }
    async revokeAllUserTokens(userId) {
        await this.prisma.token.updateMany({
            where: {
                userId,
                type: client_1.TokenType.REFRESH_TOKEN,
                isUsed: false,
            },
            data: { isUsed: true },
        });
    }
    async revokeAllAdminTokens(adminId) {
        await this.prisma.token.updateMany({
            where: {
                adminId,
                type: client_1.TokenType.REFRESH_TOKEN,
                isUsed: false,
            },
            data: { isUsed: true },
        });
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService,
        config_1.ConfigService,
        email_service_1.EmailService])
], AuthService);
//# sourceMappingURL=auth.service.js.map