import bcrypt from 'bcryptjs';
import { prisma } from '../config/database';
import { signToken } from '../utils/jwt';
import { AuthUser } from '../types';

export interface RegisterInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export class AuthService {
  async register(input: RegisterInput) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw { code: 'EMAIL_EXISTS', message: 'Email already registered', status: 409 };
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const userRole = await prisma.role.findUnique({ where: { name: 'USER' } });
    if (!userRole) throw new Error('USER role not found');

    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        roles: { create: { roleId: userRole.id } },
      },
      include: { roles: { include: { role: true } } },
    });

    // Create supporting records
    await Promise.all([
      prisma.cart.create({ data: { userId: user.id } }),
      prisma.wishlist.create({ data: { userId: user.id } }),
      prisma.giftPointAccount.create({ data: { userId: user.id, balance: 500 } }), // 500 welcome points
    ]);

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles: user.roles.map((r: any) => r.role.name),
    };

    return { user: authUser, token: signToken(authUser) };
  }

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: { roles: { include: { role: true } } } as any,
    });

    if (!user) {
      throw { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password', status: 401 };
    }

    if (user.status !== 'ACTIVE') {
      throw { code: 'ACCOUNT_SUSPENDED', message: 'Account is suspended', status: 403 };
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password', status: 401 };
    }

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles: user.roles.map((r: any) => r.role.name),
    };

    return { user: authUser, token: signToken(authUser) };
  }

  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { roles: { include: { role: true } } } as any,
    });
    if (!user) throw { code: 'USER_NOT_FOUND', message: 'User not found', status: 404 };

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      status: user.status,
      roles: (user as any).roles.map((r: any) => r.role.name),
      createdAt: user.createdAt,
    };
  }
}
