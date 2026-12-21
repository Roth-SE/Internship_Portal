import 'dotenv/config';
import * as argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  // 1. Seed Users with Argon2id hashes (update password too so existing plain-text/scrypt rows are upgraded)
  const studentPasswordHash = await argon2.hash('itc123');
  const coordinatorPasswordHash = await argon2.hash('itc123456');

  const student = await prisma.user.upsert({
    where: { email: 'sokha.chan@itc.edu.kh' },
    update: { password: studentPasswordHash },
    create: {
      email: 'sokha.chan@itc.edu.kh',
      password: studentPasswordHash,
      name: 'Sokha Chan',
      role: 'STUDENT',
    },
  });

  await prisma.user.upsert({
    where: { email: 'coordinator@itc.edu.kh' },
    update: { password: coordinatorPasswordHash },
    create: {
      email: 'coordinator@itc.edu.kh',
      password: coordinatorPasswordHash,
      name: 'Dr. Dara Coordinator',
      role: 'ADMIN',
    },
  });

  // 2. Ensure all 4 partner companies exist
  const seedCompanies = [
    {
      companyName: 'ABA Bank',
      industry: 'Banking & Financial Technology',
      websiteUrl: 'https://www.ababank.com',
    },
    {
      companyName: 'Smart Axiata',
      industry: 'Telecommunications & Digital Services',
      websiteUrl: 'https://www.smart.com.kh',
    },
    {
      companyName: 'Wing Bank',
      industry: 'Digital Banking & Payments',
      websiteUrl: 'https://www.wingmoney.com',
    },
    {
      companyName: 'Chip Mong Group',
      industry: 'Conglomerate & Retail Tech',
      websiteUrl: 'https://www.chipmong.com',
    },
  ];

  for (const company of seedCompanies) {
    const exists = await prisma.company.findFirst({
      where: { companyName: company.companyName },
    });
    if (!exists) {
      await prisma.company.create({ data: company });
    }
  }

  const companies = await prisma.company.findMany({ orderBy: { id: 'asc' } });

  // 3. Seed demo applications if fewer than 2 exist
  const existingApps = await prisma.application.findMany({ orderBy: { id: 'asc' } });
  if (existingApps.length < 2 && companies.length >= 4) {
    const seedApps = [
      {
        position: 'Mobile App Developer Intern',
        status: 'INTERVIEWING' as const,
        creditStatus: 'APPROVED' as const,
        academicTerm: 'Semester 1 (2026–2027)',
        userId: student.id,
        companyId: companies[0].id,
      },
      {
        position: 'Network Operations Intern',
        status: 'APPLIED' as const,
        creditStatus: 'PENDING' as const,
        academicTerm: 'Semester 1 (2026–2027)',
        userId: student.id,
        companyId: companies[1].id,
      },
      {
        position: 'Fintech Data Analyst Intern',
        status: 'OFFER_EXTENDED' as const,
        creditStatus: 'APPROVED' as const,
        academicTerm: 'Semester 1 (2026–2027)',
        userId: student.id,
        companyId: companies[2].id,
      },
      {
        position: 'Junior Web Developer Intern',
        status: 'APPLIED' as const,
        creditStatus: 'PENDING' as const,
        academicTerm: 'Semester 2 (2026–2027)',
        userId: student.id,
        companyId: companies[3].id,
      },
    ];

    for (const app of seedApps) {
      const exists = await prisma.application.findFirst({
        where: { position: app.position, companyId: app.companyId },
      });
      if (!exists) {
        await prisma.application.create({ data: app });
      }
    }
  }

  // Migrate any legacy term labels on existing rows
  await prisma.application.updateMany({
    where: { academicTerm: 'Fall 2026' },
    data: { academicTerm: 'Semester 1 (2026–2027)' },
  });
  await prisma.application.updateMany({
    where: { academicTerm: 'Spring 2027' },
    data: { academicTerm: 'Semester 2 (2026–2027)' },
  });

  // 4. Ensure at least 2 interview stages exist on the first application
  const stageCount = await prisma.interviewStage.count();
  if (stageCount === 0) {
    const firstApp = await prisma.application.findFirst({ orderBy: { id: 'asc' } });
    if (firstApp) {
      await prisma.interviewStage.createMany({
        data: [
          {
            stageName: 'Coding Assessment',
            scheduledDate: new Date('2026-12-08'),
            applicationId: firstApp.id,
          },
          {
            stageName: 'Technical Interview',
            scheduledDate: new Date('2026-12-15'),
            applicationId: firstApp.id,
          },
        ],
      });
    }
  }

  const counts = {
    users: await prisma.user.count(),
    companies: await prisma.company.count(),
    applications: await prisma.application.count(),
    interviewStages: await prisma.interviewStage.count(),
  };
  console.log('Seed complete:', counts);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
