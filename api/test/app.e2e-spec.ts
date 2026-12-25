import 'dotenv/config';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { AllExceptionsFilter } from './../src/prisma/all-exceptions.filter';
import { PrismaExceptionFilter } from './../src/prisma/prisma-exception.filter';
import { PrismaService } from './../src/prisma/prisma.service';

describe('Internship Portal API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const runId = Date.now();
  const createdUserIds: number[] = [];
  const createdCompanyIds: number[] = [];
  const createdAppIds: number[] = [];
  const createdStageIds: number[] = [];

  let adminToken = '';
  let studentAId = 0;
  let studentAEmail = '';
  let studentAToken = '';
  let studentBEmail = '';
  let studentBToken = '';

  let approvedCompanyId = 0;
  let pendingCompanyId = 0;
  let requestedCompanyId = 0;
  let studentAAppId = 0;
  let studentAStageId = 0;

  beforeAll(async () => {
    jest.spyOn(ThrottlerGuard.prototype, 'canActivate').mockResolvedValue(true);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter(), new PrismaExceptionFilter());
    await app.init();

    prisma = app.get(PrismaService);

    // Log in as seeded admin
    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'coordinator@itc.edu.kh', password: 'itc123456' })
      .expect(200);
    adminToken = adminLogin.body.accessToken;

    // Create two isolated E2E-only student accounts
    studentAEmail = `e2e.student.a.${runId}@itc.edu.kh`;
    studentBEmail = `e2e.student.b.${runId}@itc.edu.kh`;

    const resA = await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'E2E Student A', email: studentAEmail, password: 'Student123' })
      .expect(201);
    studentAId = resA.body.id;
    createdUserIds.push(resA.body.id);

    const resB = await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'E2E Student B', email: studentBEmail, password: 'Student123' })
      .expect(201);
    createdUserIds.push(resB.body.id);

    const loginA = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: studentAEmail, password: 'Student123' })
      .expect(200);
    studentAToken = loginA.body.accessToken;

    const loginB = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: studentBEmail, password: 'Student123' })
      .expect(200);
    studentBToken = loginB.body.accessToken;
  });

  afterAll(async () => {
    try {
      if (createdStageIds.length > 0) {
        await prisma.interviewStage.deleteMany({ where: { id: { in: createdStageIds } } });
      }
      if (createdAppIds.length > 0) {
        await prisma.application.deleteMany({ where: { id: { in: createdAppIds } } });
      }
      if (createdCompanyIds.length > 0) {
        await prisma.company.deleteMany({ where: { id: { in: createdCompanyIds } } });
      }
      if (createdUserIds.length > 0) {
        await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
    } finally {
      await app.close();
      jest.restoreAllMocks();
    }
  });

  describe('1. Auth & Guards', () => {
    it('blocks unauthenticated requests to /applications and /auth/me with 401', async () => {
      await request(app.getHttpServer()).get('/applications').expect(401);
      await request(app.getHttpServer()).get('/auth/me').expect(401);
    });

    it('returns 404 on disabled public registration POST /auth/register', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'Nope', email: `nope.${runId}@itc.edu.kh`, password: 'Password123' })
        .expect(404);
    });

    it('returns 401 on login with wrong password', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: studentAEmail, password: 'WrongPassword1' })
        .expect(401);
    });

    it('logs in with valid credentials and omits password', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: studentAEmail, password: 'Student123' })
        .expect(200);

      expect(typeof res.body.accessToken).toBe('string');
      expect(res.body.user.email).toBe(studentAEmail);
      expect('password' in res.body.user).toBe(false);
    });

    it('returns current student profile on GET /auth/me', async () => {
      const res = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${studentAToken}`)
        .expect(200);

      expect(res.body.id).toBe(studentAId);
      expect(res.body.role).toBe('STUDENT');
      expect('password' in res.body).toBe(false);
    });

    it('enforces currentPassword check (400) and allows changing password (200)', async () => {
      await request(app.getHttpServer())
        .patch('/auth/change-password')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ currentPassword: 'WrongPassword1', newPassword: 'Changed456' })
        .expect(400);

      await request(app.getHttpServer())
        .patch('/auth/change-password')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ currentPassword: 'Student123', newPassword: 'Changed456' })
        .expect(200);

      const relogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: studentAEmail, password: 'Changed456' })
        .expect(200);
      studentAToken = relogin.body.accessToken;
    });
  });

  describe('2. Users (Admin-Only)', () => {
    it('blocks STUDENT from POST /users and GET /users with 403', async () => {
      await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ name: 'Bad', email: `bad.${runId}@itc.edu.kh`, password: 'Password123' })
        .expect(403);

      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${studentAToken}`)
        .expect(403);
    });

    it('allows ADMIN to create a user (no password) and rejects duplicate email with 409', async () => {
      const email = `e2e.extra.${runId}@itc.edu.kh`;
      const created = await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'E2E Extra', email, password: 'Password123' })
        .expect(201);
      createdUserIds.push(created.body.id);
      expect('password' in created.body).toBe(false);

      await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'E2E Extra Dup', email, password: 'Password123' })
        .expect(409);
    });

    it('blocks STUDENT from resetting passwords (403) and allows ADMIN (200)', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${studentAId}/reset-password`)
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ newPassword: 'Reset789' })
        .expect(403);

      const res = await request(app.getHttpServer())
        .patch(`/users/${studentAId}/reset-password`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ newPassword: 'Reset789' })
        .expect(200);
      expect('password' in res.body).toBe(false);

      const relogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: studentAEmail, password: 'Reset789' })
        .expect(200);
      studentAToken = relogin.body.accessToken;
    });
  });

  describe('3. Companies & Student Request Flow', () => {
    it('blocks STUDENT from direct POST /companies (403)', async () => {
      await request(app.getHttpServer())
        .post('/companies')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ companyName: `Blocked ${runId}`, industry: 'Tech' })
        .expect(403);
    });

    it('handles request -> duplicate 409 -> hidden -> my-requests -> admin approve -> visible', async () => {
      const name = `E2E Request Co ${runId}`;
      const reqRes = await request(app.getHttpServer())
        .post('/companies/request')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ companyName: name, industry: 'Cloud' })
        .expect(201);
      requestedCompanyId = reqRes.body.id;
      createdCompanyIds.push(requestedCompanyId);
      expect(reqRes.body.status).toBe('PENDING');

      // Case-insensitive duplicate rejected with 409
      await request(app.getHttpServer())
        .post('/companies/request')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ companyName: name.toLowerCase(), industry: 'Cloud' })
        .expect(409);

      // Hidden from student directory, visible in my-requests
      const dirBefore = await request(app.getHttpServer())
        .get('/companies')
        .set('Authorization', `Bearer ${studentAToken}`)
        .expect(200);
      expect(dirBefore.body.some((c: { id: number }) => c.id === requestedCompanyId)).toBe(false);

      const myReqs = await request(app.getHttpServer())
        .get('/companies/my-requests')
        .set('Authorization', `Bearer ${studentAToken}`)
        .expect(200);
      expect(myReqs.body.some((c: { id: number }) => c.id === requestedCompanyId)).toBe(true);

      // Student cannot approve
      await request(app.getHttpServer())
        .patch(`/companies/${requestedCompanyId}/approve`)
        .set('Authorization', `Bearer ${studentAToken}`)
        .expect(403);

      // Admin approves -> now visible to students
      await request(app.getHttpServer())
        .patch(`/companies/${requestedCompanyId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      approvedCompanyId = requestedCompanyId;

      const dirAfter = await request(app.getHttpServer())
        .get('/companies')
        .set('Authorization', `Bearer ${studentAToken}`)
        .expect(200);
      expect(dirAfter.body.some((c: { id: number }) => c.id === approvedCompanyId)).toBe(true);

      // Create a separate PENDING company for testing application rejection
      const pendRes = await request(app.getHttpServer())
        .post('/companies/request')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ companyName: `E2E Pending Co ${runId}`, industry: 'QA' })
        .expect(201);
      pendingCompanyId = pendRes.body.id;
      createdCompanyIds.push(pendingCompanyId);
    });
  });

  describe('4. Applications (Validation, Ownership & RBAC)', () => {
    it('creates an application for Student A against an APPROVED company', async () => {
      const res = await request(app.getHttpServer())
        .post('/applications')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ position: 'E2E Backend Intern', companyId: approvedCompanyId })
        .expect(201);

      studentAAppId = res.body.id;
      createdAppIds.push(studentAAppId);
      expect(res.body.userId).toBe(studentAId);
    });

    it('rejects userId spoofing (400) and PENDING company references (400)', async () => {
      await request(app.getHttpServer())
        .post('/applications')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ position: 'Spoof Intern', companyId: approvedCompanyId, userId: studentAId })
        .expect(400);

      await request(app.getHttpServer())
        .post('/applications')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ position: 'Pending Co Intern', companyId: pendingCompanyId })
        .expect(400);
    });

    it('blocks Student B from reading/modifying Student A app and hides it from list', async () => {
      await request(app.getHttpServer())
        .get(`/applications/${studentAAppId}`)
        .set('Authorization', `Bearer ${studentBToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .patch(`/applications/${studentAAppId}`)
        .set('Authorization', `Bearer ${studentBToken}`)
        .send({ status: 'INTERVIEWING' })
        .expect(403);

      const listB = await request(app.getHttpServer())
        .get('/applications')
        .set('Authorization', `Bearer ${studentBToken}`)
        .expect(200);
      expect(listB.body.some((a: { id: number }) => a.id === studentAAppId)).toBe(false);
    });

    it('blocks Student A from setting creditStatus (403) and allows ADMIN (200)', async () => {
      await request(app.getHttpServer())
        .patch(`/applications/${studentAAppId}`)
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ creditStatus: 'APPROVED' })
        .expect(403);

      const adminList = await request(app.getHttpServer())
        .get('/applications')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(adminList.body.some((a: { id: number }) => a.id === studentAAppId)).toBe(true);

      const approved = await request(app.getHttpServer())
        .patch(`/applications/${studentAAppId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ creditStatus: 'APPROVED' })
        .expect(200);
      expect(approved.body.creditStatus).toBe('APPROVED');
    });

    it('blocks deleting APPROVED applications (400) and allows deleting PENDING ones (200)', async () => {
      await request(app.getHttpServer())
        .delete(`/applications/${studentAAppId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);

      const tempApp = await request(app.getHttpServer())
        .post('/applications')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ position: 'Spam Pending Intern', companyId: approvedCompanyId })
        .expect(201);
      createdAppIds.push(tempApp.body.id);

      await request(app.getHttpServer())
        .delete(`/applications/${tempApp.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  describe('5. Interview Stages (Student Privacy)', () => {
    it('allows Student A to create and update their own stage', async () => {
      const created = await request(app.getHttpServer())
        .post('/interview-stages')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          stageName: 'E2E Coding Test',
          scheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
          applicationId: studentAAppId,
        })
        .expect(201);
      studentAStageId = created.body.id;
      createdStageIds.push(studentAStageId);

      const updated = await request(app.getHttpServer())
        .patch(`/interview-stages/${studentAStageId}`)
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ stageName: 'E2E Technical Interview' })
        .expect(200);
      expect(updated.body.stageName).toBe('E2E Technical Interview');
    });

    it('blocks Student B from updating Student A stage (403)', async () => {
      await request(app.getHttpServer())
        .patch(`/interview-stages/${studentAStageId}`)
        .set('Authorization', `Bearer ${studentBToken}`)
        .send({ stageName: 'Hijacked' })
        .expect(403);
    });

    it('allows ADMIN GET /interview-stages (200, private empty scope) and blocks PATCH/DELETE (403)', async () => {
      const adminList = await request(app.getHttpServer())
        .get('/interview-stages')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(adminList.body.some((s: { id: number }) => s.id === studentAStageId)).toBe(false);

      await request(app.getHttpServer())
        .patch(`/interview-stages/${studentAStageId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stageName: 'Admin Edit' })
        .expect(403);

      await request(app.getHttpServer())
        .delete(`/interview-stages/${studentAStageId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);
    });
  });

  describe('6. Reminders (Stretch Feature)', () => {
    it('blocks STUDENT (403) and allows ADMIN (200) on POST /reminders/run', async () => {
      await request(app.getHttpServer())
        .post('/reminders/run')
        .set('Authorization', `Bearer ${studentAToken}`)
        .expect(403);

      const res = await request(app.getHttpServer())
        .post('/reminders/run')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(typeof res.body.checkedAt).toBe('string');
      expect(typeof res.body.remindersFound).toBe('number');
    });
  });
});
