import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { lerAmbiente } from './comum/ambiente';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // O navegador só envia o cookie da sessão se a origem for exata; '*' não serve.
  app.enableCors({ origin: lerAmbiente('FRONT_ORIGEM'), credentials: true });

  const config = new DocumentBuilder()
    .setTitle('Cardápio Diário API')
    .setDescription('API para gerenciar pedidos de refeições')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document); // http://localhost:3077/api

  await app.listen(3077);
}
void bootstrap();
