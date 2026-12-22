import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

jest.mock('argon2', () => ({
  hash: jest.fn(),
  verify: jest.fn(),
}));

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  describe('create', () => {
    it('normalizes email, hashes password with argon2, and omits password via select', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      (argon2.hash as jest.Mock).mockResolvedValue('$argon2id$hashed');
      const publicUser = {
        id: 1,
        email: 'dara@itc.edu.kh',
        name: 'Dara',
        role: Role.STUDENT,
      };
      mockPrisma.user.create.mockResolvedValue(publicUser);

      const result = await service.create({
        email: 'DARA@itc.edu.kh',
        password: 'Password123',
        name: 'Dara',
      });

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'dara@itc.edu.kh' },
      });
      expect(argon2.hash).toHaveBeenCalledWith('Password123');
      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: {
          email: 'dara@itc.edu.kh',
          password: '$argon2id$hashed',
          name: 'Dara',
        },
        select: { id: true, email: true, name: true, role: true },
      });
      expect('password' in result).toBe(false);
    });

    it('throws ConflictException on duplicate email', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 1, email: 'dara@itc.edu.kh' });

      await expect(
        service.create({ email: 'dara@itc.edu.kh', password: 'Password123', name: 'Dara' }),
      ).rejects.toThrow(ConflictException);
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });
  });
});
