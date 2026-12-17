import { Module } from '@nestjs/common';
import { StatusModule } from './status/status.module.js';

@Module({
  imports: [StatusModule],

})
export class AppModule {}
