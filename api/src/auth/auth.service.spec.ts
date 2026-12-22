import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

jest.mock('argon2', () => ({
  hash: jest.fn(),
  verify: jest.fn(),
}));

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
};

const mockJwtService = {
  signAsync: jest.fn(),
};

describe('AuthService', () => {
  let service: AuthService;

  const storedUser = {
    id: 1,
    email: 'sokha.chan@itc.edu.kh',
    name: 'Sokha Chan',
    role: Role.STUDENT,
    password: '$argon2id$hashedpassword',
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    it('returns accessToken and public user (without password) for valid credentials', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(storedUser);
      (argon2.verify as jest.Mock).mockResolvedValue(true);
      mockJwtService.signAsync.mockResolvedValue('signed.jwt.token');

      const result = await service.login({
        email: '  SOKHA.CHAN@itc.edu.kh ',
        password: 'Password123',
      });

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'sokha.chan@itc.edu.kh' },
      });
      expect(argon2.verify).toHaveBeenCalledWith(storedUser.password, 'Password123');
      expect(mockJwtService.signAsync).toHaveBeenCalledWith({
        sub: storedUser.id,
        email: storedUser.email,
        role: storedUser.role,
      });
      expect(result).toEqual({
        accessToken: 'signed.jwt.token',
        user: {
          id: storedUser.id,
          email: storedUser.email,
          name: storedUser.name,
          role: storedUser.role,
        },
      });
      expect('password' in result.user).toBe(false);
    });

    it('throws UnauthorizedException when user does not exist', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: 'missing@itc.edu.kh', password: 'Password123' }),
      ).rejects.toThrow(UnauthorizedException);
      expect(argon2.verify).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedException when password verification fails', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(storedUser);
      (argon2.verify as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({ email: storedUser.email, password: 'WrongPassword1' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('changePassword', () => {
    it('throws BadRequestException when currentPassword is incorrect', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(storedUser);
      (argon2.verify as jest.Mock).mockResolvedValue(false);

      await expect(
        service.changePassword(storedUser.id, {
          currentPassword: 'WrongPassword1',
          newPassword: 'NewPassword123',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.user.update).not.toHaveBeenCalled();
    });

    it('hashes and updates newPassword when currentPassword is correct', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(storedUser);
      (argon2.verify as jest.Mock).mockResolvedValue(true);
      (argon2.hash as jest.Mock).mockResolvedValue('$argon2id$newhash');
      mockPrisma.user.update.mockResolvedValue({ ...storedUser, password: '$argon2id$newhash' });

      const result = await service.changePassword(storedUser.id, {
        currentPassword: 'OldPassword1',
        newPassword: 'NewPassword123',
      });

      expect(argon2.hash).toHaveBeenCalledWith('NewPassword123');
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: storedUser.id },
        data: { password: '$argon2id$newhash' },
      });
      expect(result).toEqual({ message: 'Password updated successfully' });
    });
  });
});
