import { Module } from '@nestjs/common';
import { StatusModule } from './status/status.module.js';

// Modulul radacina: aici se aduna toate modulele aplicatiei.
@Module({
  imports: [StatusModule],
})
export class AppModule {}
