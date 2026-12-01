import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { Logger } from 'nestjs-pino';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });
  app.setGlobalPrefix('api');
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  app.useLogger(app.get(Logger));
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

	
  if (process.env.NODE_ENV !== 'production') {
	  const config = new DocumentBuilder()
	  .setTitle('ft_transcendence API')
	  .setDescription('Backend REST API')
	  .setVersion('1.0')
	  .addCookieAuth('better-auth.session_token')
	  .build();

	  const document = SwaggerModule.createDocument(app, config);
	  SwaggerModule.setup('api/docs', app, document);
  }
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0'); // 0.0.0.0 matters in Docker
}
await bootstrap();
