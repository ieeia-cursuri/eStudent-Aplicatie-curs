import { Module } from '@nestjs/common';
import { StatusController } from './status.controller.js';

// Modulul "stare": grupeaza tot ce tine de verificarea serverului.
@Module({
  controllers: [StatusController],
})
export class StatusModule {}
