import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import * as express from 'express';
import * as path from 'path';
import cookieParser from 'cookie-parser';

// Set timezone
process.env.TZ = 'Asia/Ho_Chi_Minh';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    cors: {
      // SỬA: Cho phép nhiều origins
      origin: process.env.FRONTEND_URL?.split(',') || [
        'http://localhost:3000',
        'https://your-frontend.vercel.app', // Thêm domain frontend 
      ],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    },
  });
  
  const configService = app.get(ConfigService);

  app.use(cookieParser());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
      forbidUnknownValues: false,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  // HỈ ENABLE SWAGGER Ở DEVELOPMENT
  if (process.env.NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('E-Store API')
      .setDescription('Electronic devices e-commerce API documentation')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  //Railway tự động assign PORT, bind 0.0.0.0
  const port = process.env.PORT || configService.get<number>('port') || 5000;
  await app.listen(port, '0.0.0.0');
  
  Logger.log(`Application is running on port: ${port}`);
  Logger.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  
  if (process.env.NODE_ENV !== 'production') {
    Logger.log(`📘 Swagger: http://localhost:${port}/docs`);
  }
}

bootstrap();