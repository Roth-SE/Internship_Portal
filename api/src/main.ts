import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './prisma/all-exceptions.filter';
import { PrismaExceptionFilter } from './prisma/prisma-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Set secure HTTP headers (allow Swagger UI inline assets & data images)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
        },
      },
    }),
  );

  // Allow requests only from the Vue frontend origin(s)
  const allowedOrigins = (process.env.FRONTEND_URL ?? 'http://localhost:5173,http://localhost:5174')
    .split(',')
    .map((url) => url.trim());

  app.enableCors({
    origin: allowedOrigins,
  });

  // Strip and reject unknown DTO properties
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Global filters: catch-all first, then more specific Prisma filter (NestJS runs in reverse order)
  app.useGlobalFilters(new AllExceptionsFilter(), new PrismaExceptionFilter());

  // OpenAPI / Swagger documentation at /api/docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Department Internship Portal API')
    .setDescription(
      'REST API for managing student internship applications, partner companies, interview stages, and daily reminders.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
