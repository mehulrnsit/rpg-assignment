import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Enable CORS for HTTP requests
  app.enableCors({
    origin: '*',
  });
  
  // Enable validation
  app.useGlobalPipes(new ValidationPipe());
  
  // Set up Socket.IO adapter
  app.useWebSocketAdapter(new IoAdapter(app));
  
  console.log('Starting server...');
  
  await app.listen(3200, '0.0.0.0');
  console.log('Application is running on: http://localhost:3200');
  console.log('GraphQL Playground: http://localhost:3200/graphql');
  console.log('WebSocket server: ws://localhost:3200');
  console.log('Socket.IO endpoint: http://localhost:3200/socket.io');
}
bootstrap().catch((err) => {
  console.error('❌ Failed to start application:', err);
  process.exit(1);
});
