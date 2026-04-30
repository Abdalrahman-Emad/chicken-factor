import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS for Next.js frontend
app.enableCors({
  origin: true, // Allow all origins (for development). In production, specify allowed origins like:
  // [
  //   'http://localhost:3000', 
  //   'http://localhost:3002'
  // ],
  credentials: true,
});
  // Enable validation pipes globally
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip properties that don't have decorators
   // forbidNonWhitelisted: true, // Throw error if non-whitelisted properties exist
      forbidNonWhitelisted: false, // keep false — frontend sends sortBy/sortOrder
      transform: true, // Auto-transform payloads to DTO instances
    }),
  );

  // Global prefix for all routes
  app.setGlobalPrefix('api');

  const port = process.env.PORT || 3001;
  await app.listen(port);

  

  console.log(`🚀 Server running on http://localhost:${port}/api`);
}

bootstrap();